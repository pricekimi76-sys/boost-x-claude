export type PostCheck =
  | { ok: true; posts: string[] }
  | { ok: false; error: string };

const STATUS_PATH =
  /^\/(?:[A-Za-z0-9_]{1,15}\/status|i\/web\/status)\/(\d+)\/?$/;

export function parsePostUrl(value: unknown): { ok: true; id: string; href: string } | { ok: false; error: string } {
  if (typeof value !== "string" || value.trim() === "") {
    return { ok: false, error: "each post must be a non-empty string URL" };
  }
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return { ok: false, error: `not a URL: ${value}` };
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { ok: false, error: `URL must be http(s): ${value}` };
  }
  const host = parsed.hostname.toLowerCase().replace(/^www\./, "").replace(/^mobile\./, "");
  if (host !== "x.com" && host !== "twitter.com") {
    return { ok: false, error: `host must be x.com or twitter.com: ${value}` };
  }
  const match = STATUS_PATH.exec(parsed.pathname);
  if (!match) {
    return { ok: false, error: `path must be /<handle>/status/<id>: ${value}` };
  }
  return { ok: true, id: match[1], href: value };
}

export function parsePostsFile(text: string): PostCheck {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: "POSTS.json is not valid JSON" };
  }
  if (data === null || typeof data !== "object" || Array.isArray(data)) {
    return { ok: false, error: "POSTS.json must be an object" };
  }
  const record = data as Record<string, unknown>;
  if (!("posts" in record)) {
    return { ok: false, error: 'POSTS.json must use the list form {"posts": [...]}' };
  }
  if (!Array.isArray(record.posts)) {
    return { ok: false, error: "posts must be an array" };
  }
  if (record.posts.length < 1 || record.posts.length > 4) {
    return { ok: false, error: "posts must name 1 to 4 addresses, counted as written" };
  }
  const posts: string[] = [];
  const seen = new Set<string>();
  for (const item of record.posts) {
    const parsed = parsePostUrl(item);
    if (!parsed.ok) {
      return parsed;
    }
    if (seen.has(parsed.id)) {
      return { ok: false, error: `duplicate post id ${parsed.id}` };
    }
    seen.add(parsed.id);
    posts.push(parsed.href);
  }
  return { ok: true, posts };
}
