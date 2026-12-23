import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import ts from "typescript";
import React from "react";
import * as jsxRuntime from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";

async function load(path, imports) {
  const source = await readFile(new URL(path, import.meta.url), "utf8");
  const code = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
    },
  }).outputText;
  const context = { exports: {}, require: (key) => imports[key] };
  vm.runInNewContext(code, context);
  return context.exports;
}

function find(node, predicate) {
  if (!node || typeof node !== "object") return undefined;
  if (predicate(node)) return node;
  return React.Children.toArray(node.props?.children)
    .map((child) => find(child, predicate))
    .find(Boolean);
}

async function fixture(transport = async (settings) => settings) {
  let index = 0;
  const states = [];
  const calls = [];
  const cacheEvents = [];
  const user = {
    data: { userId: "notification_test" },
    isPending: false,
    isError: false,
    isSuccess: true,
  };
  const query = {
    data: { reviewLikeEnabled: true, reviewBookmarkEnabled: true },
    isPending: false,
    isError: false,
    isFetching: false,
    reads: 0,
    refetch: () => {
      query.reads++;
      query.isFetching = true;
      return Promise.resolve();
    },
  };
  let queryOptions;
  let mutationOptions;
  const mutation = {
    isPending: false,
    isError: false,
    error: null,
    reset: () => {
      mutation.isError = false;
      mutation.error = null;
    },
    mutateAsync: async (dto) => {
      calls.push(dto);
      mutation.isPending = true;
      try {
        const result = await transport(dto);
        await mutationOptions.onSuccess(result);
        return result;
      } catch (error) {
        mutation.isError = true;
        mutation.error = error;
        throw error;
      } finally {
        mutation.isPending = false;
      }
    },
  };
  const client = {
    cancelQueries: async ({ queryKey }) => {
      cacheEvents.push(["cancel", [...queryKey]]);
    },
    setQueryData: (queryKey, data) => {
      cacheEvents.push(["set", [...queryKey]]);
      query.data = data;
    },
  };
  const { default: Page } = await load(
    "../src/pages/settings/NotificationSettingsPage.tsx",
    {
      react: {
        useState: (initial) => {
          const key = index++;
          if (!(key in states)) states[key] = initial;
          return [
            states[key],
            (value) => {
              states[key] = value;
            },
          ];
        },
        useRef: (initial) => {
          const key = index++;
          return (states[key] ??= { current: initial });
        },
      },
      "react/jsx-runtime": jsxRuntime,
      "react-router-dom": {
        Link: ({ to, ...props }) =>
          React.createElement("a", { href: to, ...props }),
        Navigate: () => null,
      },
      "@tanstack/react-query": {
        useQuery: (options) => {
          queryOptions = options;
          return query;
        },
        useMutation: (options) => {
          mutationOptions = options;
          return mutation;
        },
        useQueryClient: () => client,
      },
      "@components/ui/Button.tsx": {
        Button: ({ variant: _variant, ...props }) =>
          React.createElement("button", props),
      },
      "@features/user/hooks/useUser.ts": { useCurrentUser: () => user },
      "@features/moment/api/momentApi.ts": {
        getErrorStatus: (error) => error?.status,
      },
      "@features/user/api/notificationSettingsApi.ts": {},
    },
  );
  const view = () => {
    index = 0;
    return Page();
  };
  const toggle = (key) =>
    find(
      view(),
      (node) =>
        node.props?.role === "switch" &&
        node.props["aria-labelledby"] === `${key}-label`,
    );
  return {
    view,
    query,
    user,
    mutation,
    calls,
    cacheEvents,
    toggle,
    options: () => queryOptions,
    html: () => renderToStaticMarkup(view()),
  };
}

test("shows labelled switches from server values and scopes the cache to the current member", async () => {
  const f = await fixture();
  f.query.data.reviewBookmarkEnabled = false;
  const html = f.html();
  assert.equal((html.match(/role="switch"/g) ?? []).length, 2);
  assert.match(html, /리뷰 좋아요/);
  assert.match(html, /리뷰 북마크/);
  assert.match(html, /이미 받은 알림은 유지됩니다/);
  assert.equal(f.toggle("reviewLikeEnabled").props["aria-checked"], true);
  assert.equal(f.toggle("reviewBookmarkEnabled").props["aria-checked"], false);
  assert.deepEqual(
    [...f.options().queryKey],
    ["notification-settings", "notification_test"],
  );
});

test("loading and failed reads never expose stale or invented settings", async () => {
  const f = await fixture();
  f.query.isPending = true;
  assert.match(f.html(), /불러오는 중/);
  assert.doesNotMatch(f.html(), /role="switch"/);
  f.query.isPending = false;
  f.query.isError = true;
  assert.match(f.html(), /불러오지 못했습니다/);
  assert.doesNotMatch(f.html(), /role="switch"/);
  find(
    f.view(),
    (node) => node.props?.children === "다시 확인",
  ).props.onClick();
  assert.equal(f.query.reads, 1);
  assert.equal(f.calls.length, 0);
});

test("a successful toggle sends both flags and updates only its member cache after cancelling stale reads", async () => {
  const f = await fixture();
  await f.toggle("reviewLikeEnabled").props.onClick();
  // onClick intentionally discards its promise; wait for the request and onSuccess microtasks.
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(
    JSON.stringify(f.calls),
    JSON.stringify([{ reviewLikeEnabled: false, reviewBookmarkEnabled: true }]),
  );
  assert.equal(f.toggle("reviewLikeEnabled").props["aria-checked"], false);
  assert.match(f.html(), /알림 설정이 저장되었습니다/);
  assert.deepEqual(f.cacheEvents, [
    ["cancel", ["notification-settings", "notification_test"]],
    ["set", ["notification-settings", "notification_test"]],
  ]);
});

test("pending saves retain confirmed values and block both controls and duplicate clicks", async () => {
  let finish;
  const f = await fixture(
    (dto) =>
      new Promise((resolve) => {
        finish = () => resolve(dto);
      }),
  );
  const click = f.toggle("reviewLikeEnabled").props.onClick;
  click();
  click();
  assert.equal(f.calls.length, 1);
  assert.equal(f.toggle("reviewLikeEnabled").props["aria-checked"], true);
  assert.equal(f.toggle("reviewLikeEnabled").props.disabled, true);
  assert.equal(f.toggle("reviewBookmarkEnabled").props.disabled, true);
  assert.match(f.html(), /저장하고 있습니다/);
  finish();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(f.toggle("reviewLikeEnabled").props["aria-checked"], false);
});

test("lost save responses require a fresh read before another write and never claim success", async () => {
  const f = await fixture(async () => {
    throw new Error("offline");
  });
  f.toggle("reviewLikeEnabled").props.onClick();
  await new Promise((resolve) => setImmediate(resolve));
  assert.match(f.html(), /저장 결과를 확인하지 못했습니다/);
  assert.doesNotMatch(f.html(), /알림 설정이 저장되었습니다/);
  f.toggle("reviewBookmarkEnabled").props.onClick();
  assert.equal(f.calls.length, 1);
  find(
    f.view(),
    (node) => node.props?.children === "설정 다시 확인",
  ).props.onClick();
  assert.equal(f.query.reads, 1);
  assert.equal(f.calls.length, 1);
  assert.equal(f.toggle("reviewLikeEnabled").props.disabled, true);
});

test("expired authentication redirects back to the notification settings login target", async () => {
  const f = await fixture();
  f.query.error = { status: 401 };
  assert.equal(
    f.view().props.to,
    "/login?redirect=%2Fsettings%2Fnotifications",
  );
});

test("API only reads and writes the authenticated member settings without a user ID", async () => {
  const calls = [];
  const api = await load(
    "../src/features/user/api/notificationSettingsApi.ts",
    {
      "@shared/request.ts": {
        request: async (config) => {
          calls.push(config);
          return { reviewLikeEnabled: true, reviewBookmarkEnabled: false };
        },
      },
    },
  );
  await api.getNotificationSettings();
  await api.saveNotificationSettings({
    reviewLikeEnabled: true,
    reviewBookmarkEnabled: false,
  });
  assert.equal(
    JSON.stringify(calls),
    JSON.stringify([
      { method: "GET", url: "/me/notifications/settings" },
      {
        method: "PUT",
        url: "/me/notifications/settings",
        body: { reviewLikeEnabled: true, reviewBookmarkEnabled: false },
      },
    ]),
  );
});

test("settings menu closes before navigating to the notification settings page", async () => {
  const events = [];
  const { SettingsMenuModal } = await load(
    "../src/features/user/components/SettingsMenuModal.tsx",
    {
      "react/jsx-runtime": jsxRuntime,
      "react-router-dom": { useNavigate: () => (url) => events.push(url) },
      "@components/ui/Button.tsx": {},
    },
  );
  const tree = SettingsMenuModal({
    onClose: () => events.push("close"),
    onLogout: () => {},
  });
  find(tree, (node) => node.props?.children === "알림 설정").props.onClick();
  assert.deepEqual(events, ["close", "/settings/notifications"]);
});
