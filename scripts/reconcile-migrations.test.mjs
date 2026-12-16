import test from "node:test";
import assert from "node:assert/strict";
import { parseHistory, reconcile } from "./reconcile-migrations.mjs";

test("accepts array and wrapped history formats", () => {
  const row = { version: "20261215000100", name: "initial_schema" };
  assert.deepEqual(parseHistory([row]), [row]);
  assert.deepEqual(parseHistory({ migrations: [row] }), [row]);
});

test("rejects malformed migration versions", () => {
  assert.throws(() => parseHistory([{ version: "123", name: "bad" }]), /14-digit/);
});

test("matches only exact version and flags timestamp mismatch as a hint", () => {
  const history = [
    { version: "20261215000100", name: "initial_schema" },
    { version: "20261215000200", name: "secure_media_storage" },
  ];
  const files = [
    "20261215000100_initial_schema.sql",
    "20261216000200_secure_media_storage.sql",
    "20261215000300_unregistered.sql",
  ];
  const report = reconcile(history, files);
  assert.equal(report.applied[0].status, "MATCHED_VERSION");
  assert.equal(report.applied[1].status, "POSSIBLE_TIMESTAMP_MISMATCH");
  assert.deepEqual(report.applied[1].candidates, ["20261216000200_secure_media_storage.sql"]);
  assert.equal(report.files[2].status, "FILE_NOT_IN_HISTORY");
});

test("recognizes repository 12-digit filenames as timestamp mismatches", () => {\n  const report = reconcile(\n    [{ version: "20261214205311", name: "initial_portfolio_cms" }],\n    ["202612150001_initial_portfolio_cms.sql"],\n  );\n  assert.equal(report.applied[0].status, "POSSIBLE_TIMESTAMP_MISMATCH");\n  assert.equal(report.files[0].valid, true);\n});\n\ntest("detects duplicate versions and invalid filenames", () => {
  const report = reconcile(
    [{ version: "20261215000100", name: "initial_schema" }],
    ["20261215000100_initial_schema.sql", "20261215000100_duplicate.sql", "not-a-migration.sql"],
  );
  assert.equal(report.applied[0].status, "DUPLICATE_FILE_VERSION");
  assert.equal(report.duplicateFiles.length, 1);
  assert.equal(report.files[2].status, "INVALID_FILENAME");
});
