import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { request, storyboard, subtitles } from "./tools.mjs";

const example = async (name) => JSON.parse(await readFile(new URL(`../examples/${name}.json`, import.meta.url), "utf8"));

test("the storyboard works out timings and flags what does not fit", async () => {
  const data = await example("storyboard");
  const result = storyboard(data);
  assert.deepEqual([result.totalSeconds, result.differenceSeconds, result.checks], [15, 0, []]);
  assert.deepEqual(result.scenes.map((s) => [s.start, s.end]), [[0, 3], [3, 8], [8, 12], [12, 15]]);
  data.scenes[0].text = "x".repeat(100);
  data.scenes[1].seconds = 2;
  assert.equal(storyboard(data).checks.length, 3);
  assert.throws(() => storyboard({ ...data, scenes: [] }));
});

test("subtitles are valid SRT", async () => {
  const result = subtitles(await example("subtitles"));
  assert.match(result.srt, /^1\n00:00:03,000 --> 00:00:05,500\nEvery piece starts here,\n\n2\n/);
  assert.deepEqual(result.checks, []);
  assert.match(subtitles({ cues: [{ start: 3599.9996, end: 3602, text: "Hello" }] }).srt, /01:00:00,000 --> 01:00:02,000/);
  assert.throws(() => subtitles({ cues: [{ start: 2, end: 1, text: "No" }] }), /end must/);
  assert.match(subtitles({ cues: [{ start: 0, end: 2, text: "Yes" }, { start: 1, end: 3, text: "No" }] }).checks[0], /previous/);
});

test("the request follows the public contract", async () => {
  const scene = await example("scene");
  assert.deepEqual(request({ scene }), { valid: true, checks: [] });
  const wrong = structuredClone(scene);
  wrong.brief.durationSeconds = 7; wrong.brief.sceneCount = 2; wrong.sceneIndex = 2; wrong.extra = 1; delete wrong.projectId; wrong.brief.aspectRatio = "4:5";
  const { valid, checks } = request({ scene: wrong });
  assert.equal(valid, false);
  for (const expected of [/Missing projectId/, /Unexpected field extra/, /9:16, 16:9, 1:1/, /whole seconds/, /sceneIndex/]) assert.ok(checks.some((v) => expected.test(v)), String(expected));
});

test("both API contracts differ only in their texts", async () => {
  const bare = async (file) => JSON.stringify(JSON.parse(await readFile(new URL(`../${file}`, import.meta.url), "utf8")),
    (key, value) => ["description", "summary", "title"].includes(key) && typeof value === "string" ? "" : value);
  assert.equal(await bare("openapi.json"), await bare("openapi.it.json"));
});

test("every skill has English first and Italian below", async () => {
  for (const name of await readdir(new URL("../skills/", import.meta.url))) {
    const text = await readFile(new URL(`../skills/${name}/SKILL.md`, import.meta.url), "utf8");
    assert.ok(text.indexOf("\n## English\n") > 0 && text.indexOf("\n## English\n") < text.indexOf("\n## Italiano\n"), name);
  }
});

for (const file of ["server/cinema.mjs", "plugins/cinema-avsof/server/cinema.mjs"]) test(`the ${file} server answers an MCP client`, async () => {
  const client = new Client({ name: "test", version: "1.0.0" });
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [new URL(`../${file}`, import.meta.url).pathname.replace(/^\/([A-Z]:)/i, "$1")] }));
  try {
    assert.deepEqual((await client.listTools()).tools.map((t) => t.name), ["cinema_storyboard", "cinema_subtitles", "cinema_request"]);
    const good = await client.callTool({ name: "cinema_request", arguments: { scene: await example("scene") } });
    assert.equal(good.structuredContent.valid, true);
    const error = await client.callTool({ name: "cinema_subtitles", arguments: { cues: [{ start: 2, end: 1, text: "No" }] } });
    assert.equal(error.isError, true);
  } finally { await client.close(); }
});
