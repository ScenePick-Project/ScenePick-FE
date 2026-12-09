import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import ts from "typescript";

async function api(request) {
  const source = await readFile(new URL("../src/features/review/api/reviewApi.ts", import.meta.url), "utf8");
  const context = { exports: {}, require: () => ({ request }) };
  vm.runInNewContext(ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText, context);
  return context.exports;
}

test("report submits only selected reason to the selected review and returns receipt", async () => {
  const calls = [];
  const receipt = { reportId: 42 };
  const { reportReview } = await api(async (config) => { calls.push(config); return receipt; });
  for (const reason of ["SPOILER", "INAPPROPRIATE", "ADVERTISEMENT"]) {
    assert.equal(await reportReview(15, reason), receipt);
    const call = calls.at(-1);
    assert.equal(call.method, "POST");
    assert.equal(call.url, "/reviews/15/reports");
    assert.deepEqual(Object.keys(call.body), ["reason"]);
    assert.equal(call.body.reason, reason);
  }
});

test("duplicate, auth, missing review and network failures remain failures", async () => {
  for (const status of [401, 403, 404, 409, 500, undefined]) {
    const failure = { response: status ? { status } : undefined };
    const { reportReview } = await api(async () => { throw failure; });
    await assert.rejects(reportReview(15, "SPOILER"), (error) => error === failure);
  }
});
