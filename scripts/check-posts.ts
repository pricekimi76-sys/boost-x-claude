import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parsePostsFile } from "../lib/posts.ts";

const target = resolve(process.argv[2] ?? "POSTS.json");
const text = readFileSync(target, "utf8");
const result = parsePostsFile(text);
if (!result.ok) {
  console.error(result.error);
  process.exit(1);
}
console.log(`ok ${result.posts.length} post(s)`);
