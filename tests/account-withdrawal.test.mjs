import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import ts from "typescript";
import React from "react";
import * as jsxRuntime from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";

async function load(path, imports, globals = {}) {
  const source = await readFile(new URL(path, import.meta.url), "utf8");
  const code = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
    },
  }).outputText;
  const context = { exports: {}, require: (key) => imports[key], ...globals };
  vm.runInNewContext(code, context);
  return context.exports;
}

async function fixture(api = async () => {}) {
  let index = 0;
  const values = [];
  const redirects = [];
  const calls = [];
  const { AccountWithdrawal } = await load(
    "../src/features/user/components/AccountWithdrawal.tsx",
    {
      react: {
        useState: (initial) => {
          const key = index++;
          if (!(key in values)) values[key] = initial;
          return [
            values[key],
            (value) => {
              values[key] = value;
            },
          ];
        },
        useRef: (initial) => {
          const key = index++;
          return (values[key] ??= { current: initial });
        },
      },
      "react/jsx-runtime": jsxRuntime,
      axios: { isAxiosError: (error) => error.isAxiosError === true },
      "@components/ui/Button.tsx": {
        Button: (props) =>
          React.createElement("button", { ...props, variant: undefined }),
      },
      "@components/ui/Input.tsx": {
        default: (props) => React.createElement("input", props),
      },
      "@features/user/api/userApi.ts": {
        withdrawAccount: async (dto) => {
          calls.push(dto);
          await api(dto);
        },
      },
    },
    { window: { location: { replace: (value) => redirects.push(value) } } },
  );
  const view = () => {
    index = 0;
    return AccountWithdrawal();
  };
  function find(node, predicate) {
    if (!node || typeof node !== "object") return undefined;
    if (predicate(node)) return node;
    return React.Children.toArray(node.props?.children)
      .map((child) => find(child, predicate))
      .find(Boolean);
  }
  const input = (id, value) =>
    find(view(), (node) => node.props?.id === id).props.onChange({
      target: { value },
    });
  const submit = () =>
    find(view(), (node) => node.type === "form").props.onSubmit({
      preventDefault() {},
    });
  return {
    view,
    find,
    input,
    submit,
    calls,
    redirects,
    html: () => renderToStaticMarkup(view()),
  };
}

test("withdrawal starts disabled and clearly explains retained content and irreversibility", async () => {
  const f = await fixture();
  const html = f.html();
  assert.match(html, /복구할 수 없으며/);
  assert.match(html, /작성한 리뷰·채팅은 남습니다/);
  assert.match(html, /disabled=""/);
  await f.submit();
  f.input("withdrawal-confirmation", "회원 탈퇴 ");
  await f.submit();
  assert.equal(f.calls.length, 0);
});

test("explicit confirmation submits no user ID and redirects only after success", async () => {
  const f = await fixture();
  f.input("withdrawal-confirmation", "회원 탈퇴");
  f.input("withdrawal-password", "test-password");
  await f.submit();
  assert.equal(
    JSON.stringify(f.calls),
    JSON.stringify([
      { confirmation: "회원 탈퇴", currentPassword: "test-password" },
    ]),
  );
  assert.deepEqual(f.redirects, ["/login?withdrawn=1"]);
});

test("in-flight withdrawal prevents double submission and disables the form", async () => {
  let finish;
  const f = await fixture(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  f.input("withdrawal-confirmation", "회원 탈퇴");
  const pending = f.submit();
  await f.submit();
  assert.equal(f.calls.length, 1);
  assert.match(f.html(), /<fieldset disabled=""/);
  assert.match(f.html(), /role="status"/);
  assert.deepEqual(f.redirects, []);
  finish();
  await pending;
});

test("password and network failures stay on the page with retryable errors", async () => {
  for (const error of [
    { isAxiosError: true, response: { data: { code: "USER4006" } } },
    new Error("offline"),
  ]) {
    const f = await fixture(async () => {
      throw error;
    });
    f.input("withdrawal-confirmation", "회원 탈퇴");
    await f.submit();
    assert.match(f.html(), /role="alert"/);
    assert.deepEqual(f.redirects, []);
    await f.submit();
    assert.equal(f.calls.length, 2);
  }
});

test("expired session returns to login instead of claiming withdrawal succeeded", async () => {
  const f = await fixture(async () => {
    throw { isAxiosError: true, response: { status: 401 } };
  });
  f.input("withdrawal-confirmation", "회원 탈퇴");
  await f.submit();
  assert.deepEqual(f.redirects, ["/login?redirect=%2Fsettings%2Faccount"]);
});

test("API sends a JSON POST to the authenticated self withdrawal endpoint", async () => {
  let actual;
  const { withdrawAccount } = await load(
    "../src/features/user/api/userApi.ts",
    {
      "@shared/request.ts": {
        request: async (config) => {
          actual = config;
        },
      },
    },
  );
  await withdrawAccount({ confirmation: "회원 탈퇴" });
  assert.equal(
    JSON.stringify(actual),
    JSON.stringify({
      method: "POST",
      url: "/user/withdrawal",
      body: { confirmation: "회원 탈퇴" },
    }),
  );
});
