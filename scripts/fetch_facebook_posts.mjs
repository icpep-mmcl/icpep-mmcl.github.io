import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const pageId = process.env.FACEBOOK_PAGE_ID;
const accessToken = process.env.FACEBOOK_PAGE_ACCESS_TOKEN;
const apiVersion = process.env.FACEBOOK_GRAPH_API_VERSION;

if (!pageId || !accessToken || !apiVersion) {
  throw new Error(
    "Set FACEBOOK_PAGE_ID, FACEBOOK_PAGE_ACCESS_TOKEN, and FACEBOOK_GRAPH_API_VERSION before fetching posts.",
  );
}

if (!/^v\d+\.\d+$/.test(apiVersion)) {
  throw new Error("FACEBOOK_GRAPH_API_VERSION must use the format vNN.N.");
}

const endpoint = new URL(
  `https://graph.facebook.com/${apiVersion}/${encodeURIComponent(pageId)}/posts`,
);
endpoint.searchParams.set("fields", "id,message,permalink_url,full_picture");
endpoint.searchParams.set("limit", "24");
endpoint.searchParams.set("access_token", accessToken);

const response = await fetch(endpoint, { redirect: "error" });
if (!response.ok) {
  throw new Error(
    `Facebook Graph API request failed with status ${response.status}. Check the Page ID, API version, token, and Page permissions.`,
  );
}

const payload = await response.json();
if (!isRecord(payload) || !Array.isArray(payload.data)) {
  throw new Error("Facebook Graph API returned an invalid posts response.");
}

const posts = payload.data
  .filter(isGraphPost)
  .filter((post) => post.message.trim() && post.permalink_url)
  .slice(0, 24)
  .map((post) => ({
    id: post.id,
    caption: post.message,
    url: post.permalink_url,
    imageUrl: post.full_picture ?? null,
  }));

const outputPath = resolve("public/posts.json");
await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, `${JSON.stringify(posts, null, 2)}\n`, "utf8");

console.log(`Fetched ${posts.length} Facebook posts.`);

function isGraphPost(value) {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.message === "string" &&
    typeof value.permalink_url === "string" &&
    (typeof value.full_picture === "string" || value.full_picture == null)
  );
}

function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
