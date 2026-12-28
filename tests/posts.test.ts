import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { parsePostsFile, parsePostUrl } from "../lib/posts.ts";

const sample = {
  posts: [
    "https://x.com/sdzfuyd123/status/2137601007286935714",
    "https://x.com/sdzfuyd123/status/2137601117995651371",
    "https://x.com/sdzfuyd123/status/2137601224686051761",
    "https://x.com/sdzfuyd123/status/2137601305783013538",
  ],
};

test("accepts the four submitted x.com status URLs", () => {
  const result = parsePostsFile(JSON.stringify(sample));
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.deepEqual(result.posts, sample.posts);
  }
});

test("accepts twitter.com and /i/web/status forms", () => {
  const twitter = parsePostUrl("https://twitter.com/sdzfuyd123/status/2137601007286935714");
  const web = parsePostUrl("https://x.com/i/web/status/2137601007286935714");
  assert.equal(twitter.ok, true);
  assert.equal(web.ok, true);
});

test("rejects the url-object form", () => {
  const result = parsePostsFile(JSON.stringify({ url: sample.posts[0] }));
  assert.equal(result.ok, false);
});

test("rejects more than four posts", () => {
  const result = parsePostsFile(
    JSON.stringify({ posts: [...sample.posts, "https://x.com/sdzfuyd123/status/1"] }),
  );
  assert.equal(result.ok, false);
});

test("rejects a duplicate id written two ways", () => {
  const result = parsePostsFile(
    JSON.stringify({
      posts: [
        "https://x.com/sdzfuyd123/status/2137601007286935714",
        "https://twitter.com/sdzfuyd123/status/2137601007286935714",
      ],
    }),
  );
  assert.equal(result.ok, false);
});

test("rejects a non-status URL", () => {
  const result = parsePostUrl("https://x.com/sdzfuyd123");
  assert.equal(result.ok, false);
});

test("check-posts CLI exits 0 on a valid file", () => {
  const dir = mkdtempSync(join(tmpdir(), "posts-"));
  const file = join(dir, "POSTS.json");
  writeFileSync(file, JSON.stringify(sample));
  const run = spawnSync(process.execPath, ["scripts/check-posts.ts", file], {
    cwd: join(import.meta.dirname, ".."),
    encoding: "utf8",
  });
  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stdout, /ok 4 post/);
});

test("repo POSTS.json is valid once written", () => {
  const path = join(import.meta.dirname, "..", "POSTS.json");
  const result = parsePostsFile(readFileSync(path, "utf8"));
  assert.equal(result.ok, true, result.ok ? "" : result.error);
});

test("main.ts copies POSTS.json twice with the same bytes", () => {
  const root = join(import.meta.dirname, "..");
  const out = mkdtempSync(join(tmpdir(), "makefun-out-"));
  const env = { ...process.env, MAKEFUN_BOT_DIR: root, MAKEFUN_OUTPUT_DIR: out };
  const first = spawnSync(process.execPath, ["main.ts"], { cwd: root, env, encoding: "utf8" });
  assert.equal(first.status, 0, first.stderr);
  const once = readFileSync(join(out, "POSTS.json"));
  const second = spawnSync(process.execPath, ["main.ts"], { cwd: root, env, encoding: "utf8" });
  assert.equal(second.status, 0, second.stderr);
  const twice = readFileSync(join(out, "POSTS.json"));
  assert.deepEqual(once, twice);
  assert.deepEqual(once, readFileSync(join(root, "POSTS.json")));
});
