import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("../app/admin/actions.ts", import.meta.url), "utf8");

function section(start, end) {
  const from = source.indexOf(start);
  assert.notEqual(from, -1, `missing source marker: ${start}`);
  const to = source.indexOf(end, from + start.length);
  assert.notEqual(to, -1, `missing end marker: ${end}`);
  return source.slice(from, to);
}

const save = section("export async function saveContent(", "const persianSlugMap:");
const revision = section("async function recordRevision(", "export async function removeBlock(");
const publish = section("export async function publishContentNow(", "export async function removeMedia(");

test("Save uses the transactional working-copy RPC and never writes publication fields", () => {
  assert.match(save, /\.rpc\("save_content_metadata"/);
  assert.doesNotMatch(save, /\.from\("contents"\)\.update\(/);
  assert.doesNotMatch(save, /publication_status\s*:\s*["']PUBLISHED["']/);
  assert.doesNotMatch(save, /published_at\s*:/);
  assert.doesNotMatch(save, /revalidatePath\("\/content\//);
  assert.match(save, /redirect\(editorPath\+"\?saved=1"\)/);
});

test("recordRevision delegates to the database revision recorder and propagates errors", () => {
  assert.match(revision, /\.rpc\("record_content_revision"/);
  assert.match(revision, /if\(error\)throw new Error/);
  assert.doesNotMatch(revision, /\.from\("content_revisions"\)\.insert/);
});

test("manual Publish delegates lifecycle, revision and snapshot changes to one RPC", () => {
  assert.match(publish, /\.rpc\("publish_content"/);
  assert.match(publish, /if\(error\)throw new Error/);
  assert.doesNotMatch(publish, /\.from\("contents"\)\.update\(/);
  assert.doesNotMatch(publish, /recordRevision\(/);
});

test("editor UI separates Save from explicit Publish", async () => {
  const page = await readFile(new URL("../app/admin/[id]/page.tsx", import.meta.url), "utf8");
  assert.match(page, /action={saveContent}/);
  assert.match(page, /action={publishContentNow}/);
  assert.match(page, /ذخیره تغییرات/);
  assert.match(page, /انتشار در سایت/);
  assert.doesNotMatch(page, /ذخیره و انتشار محتوا/);
  assert.doesNotMatch(page, /name="publication_status" value="PUBLISHED"/);
});
