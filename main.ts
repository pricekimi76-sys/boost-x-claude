import { chmodSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parsePostsFile } from "./lib/posts.ts";

process.umask(0o022);

const repoRoot = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const postsPath = join(repoRoot, "POSTS.json");
const copiedPath = join(outDir, "POSTS.json");

mkdirSync(outDir, { recursive: true });
chmodSync(outDir, 0o755);

let raw: Buffer;
try {
  raw = readFileSync(postsPath);
} catch (err) {
  console.error(`could not read ${postsPath}: ${(err as Error).message}`);
  process.exit(1);
}

const checked = parsePostsFile(raw.toString("utf8"));
if (!checked.ok) {
  console.error(checked.error);
  process.exit(1);
}

writeFileSync(copiedPath, raw);
chmodSync(copiedPath, 0o644);
