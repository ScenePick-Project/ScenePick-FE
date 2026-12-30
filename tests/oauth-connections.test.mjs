import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import ts from "typescript";
import React from "react";
import * as jsxRuntime from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";

async function loadModule(path, imports) {
  const source = await readFile(new URL(path, import.meta.url), "utf8");
  const code = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
    },
  }).outputText;
  const context = { exports: {}, require: (name) => imports[name] };
  vm.runInNewContext(code, context);
  return context.exports;
}

const rows = [
  { provider: "naver", connected: false, available: true },
  { provider: "kakao", connected: false, available: true },
  { provider: "google", connected: true, available: true },
];
const { OAuthConnections } = await loadModule(
  "../src/features/user/components/OAuthConnections.tsx",
  {
    "react/jsx-runtime": jsxRuntime,
    "@tanstack/react-query": {
      useQuery: () => query,
      useMutation: () => mutation,
    },
    "react-router-dom": { useSearchParams: () => [params] },
    "@components/ui/Button.tsx": {
      Button: (props) =>
        React.createElement("button", { ...props, variant: undefined }),
    },
    "@features/user/api/oauthConnectionsApi.ts": {},
  },
);
let query;
let mutation;
let params;
function view(queryChanges = {}, mutationChanges = {}, search = "") {
  query = { data: rows, isPending: false, isError: false, ...queryChanges };
  mutation = { isPending: false, isError: false, ...mutationChanges };
  params = new URLSearchParams(search);
  return renderToStaticMarkup(React.createElement(OAuthConnections));
}

test("shows all three providers and disables an already linked account", () => {
  const html = view();
  assert.match(html, /네이버 연결/);
  assert.match(html, /카카오 연결/);
  assert.match(html, /aria-label="구글 연결됨"/);
  assert.equal((html.match(/disabled=""/g) ?? []).length, 1);
});

test("loading or failed status does not expose stale connection actions", () => {
  assert.match(
    view({ data: undefined, isPending: true }),
    /연결 상태를 확인하고 있습니다/,
  );
  const html = view({ isError: true });
  assert.match(html, /다시 확인/);
  assert.doesNotMatch(html, /aria-label="네이버 연결"/);
});

test("pending authorization disables all providers and identifies the pending one", () => {
  const html = view({}, { isPending: true, variables: "naver" });
  assert.equal((html.match(/disabled=""/g) ?? []).length, 3);
  assert.match(html, /이동 중/);
});

test("unconfigured provider is visibly unavailable", () => {
  const html = view({
    data: [{ provider: "naver", connected: false, available: false }],
  });
  assert.match(html, /준비 중/);
  assert.match(html, /disabled=""/);
});

test("callback displays safe success, conflict and unknown-failure messages", () => {
  assert.match(view({}, {}, "oauth=linked"), /소셜 계정이 연결되었습니다/);
  assert.match(
    view({}, {}, "oauth=failed&reason=account_in_use"),
    /이미 다른 회원에게 연결/,
  );
  const html = view({}, {}, "oauth=failed&reason=untrusted-secret");
  assert.match(html, /인증이 취소되었거나/);
  assert.doesNotMatch(html, /untrusted-secret/);
  for (const reason of ["__proto__", "constructor", "toString"]) {
    assert.match(
      view({}, {}, `oauth=failed&reason=${reason}`),
      /인증이 취소되었거나/,
    );
  }
});

test("transport only requests own connection status and starts selected provider without a user ID", async () => {
  const calls = [];
  const api = await loadModule(
    "../src/features/user/api/oauthConnectionsApi.ts",
    {
      "@shared/request.ts": {
        request: async (config) => {
          calls.push(config);
          return {};
        },
      },
    },
  );
  await api.getOAuthConnections();
  for (const provider of ["naver", "kakao", "google"])
    await api.startOAuthConnection(provider);
  assert.equal(calls[0].method, "GET");
  assert.equal(calls[0].url, "/user/oauth-connections");
  assert.equal(calls[0].body, undefined);
  for (const [index, provider] of ["naver", "kakao", "google"].entries()) {
    assert.equal(calls[index + 1].method, "POST");
    assert.equal(calls[index + 1].url, `/user/oauth-connections/${provider}`);
    assert.equal(Object.keys(calls[index + 1].body).length, 0);
  }
});
