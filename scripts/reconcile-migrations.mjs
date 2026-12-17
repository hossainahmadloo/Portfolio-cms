#!/usr/bin/env node
/**
 * Read-only Supabase migration history reconciler.
 *
 * This tool reads a JSON export and SQL filenames only. It has no database
 * client, network access, SQL parser, or SQL execution path.
 */
import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";

const VERSION_RE = /^\d{14}$/;
const MIGRATION_FILE_RE = /^(\d{12}|\d{14})_(.+)\.sql$/i;

function normalizeName(value = "") {
  return String(value)
    .toLowerCase()
    .replace(/\.sql$/i, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

export function parseHistory(payload) {
  const rows = Array.isArray(payload)
    ? payload
    : payload && Array.isArray(payload.migrations)
      ? payload.migrations
      : null;

  if (!rows) {
    throw new Error('History JSON must be an array or an object with a "migrations" array.');
  }

  return rows.map((row, index) => {
    const version = String(row?.version ?? row?.migration_version ?? "").trim();
    const name = String(row?.name ?? row?.migration_name ?? "").trim();
    if (!VERSION_RE.test(version)) {
      throw new Error(`Invalid or missing 14-digit migration version at row ${index + 1}.`);
    }
    return { version, name };
  });
}

export function reconcile(history, filenames) {
  const parsedFiles = filenames
    .filter((filename) => filename.toLowerCase().endsWith(".sql"))
    .map((filename) => {
      const match = filename.match(MIGRATION_FILE_RE);
      return {
        filename,
        version: match?.[1] ?? null,
        name: match?.[2] ?? filename.replace(/\.sql$/i, ""),
        valid: Boolean(match),
      };
    });

  const historyByVersion = new Map();
  for (const row of history) {
    const entries = historyByVersion.get(row.version) ?? [];
    entries.push(row);
    historyByVersion.set(row.version, entries);
  }

  const filesByVersion = new Map();
  for (const file of parsedFiles.filter((item) => item.valid)) {
    const entries = filesByVersion.get(file.version) ?? [];
    entries.push(file);
    filesByVersion.set(file.version, entries);
  }

  const duplicateHistory = [...historyByVersion.entries()]
    .filter(([, entries]) => entries.length > 1)
    .map(([version, entries]) => ({ version, count: entries.length }));

  const duplicateFiles = [...filesByVersion.entries()]
    .filter(([, entries]) => entries.length > 1)
    .map(([version, entries]) => ({ version, files: entries.map((item) => item.filename) }));

  const applied = history.map((row) => {
    const exact = filesByVersion.get(row.version) ?? [];
    if (exact.length === 1) {
      return { ...row, status: "MATCHED_VERSION", file: exact[0].filename, candidates: [] };
    }
    if (exact.length > 1) {
      return { ...row, status: "DUPLICATE_FILE_VERSION", file: null, candidates: exact.map((item) => item.filename) };
    }

    const name = normalizeName(row.name);
    const candidates = name
      ? parsedFiles
          .filter((file) => normalizeName(file.name) === name)
          .map((file) => file.filename)
      : [];

    return {
      ...row,
      status: candidates.length ? "POSSIBLE_TIMESTAMP_MISMATCH" : "APPLIED_WITHOUT_FILE",
      file: null,
      candidates,
    };
  });

  const registeredVersions = new Set(history.map((row) => row.version));
  const unregisteredFiles = parsedFiles.map((file) => {
    if (!file.valid) {
      return { ...file, status: "INVALID_FILENAME" };
    }
    return {
      ...file,
      status: registeredVersions.has(file.version) ? "MATCHED_VERSION" : "FILE_NOT_IN_HISTORY",
    };
  });

  const matchedCount = applied.filter((row) => row.status === "MATCHED_VERSION").length;
  const unresolvedApplied = applied.filter((row) => row.status !== "MATCHED_VERSION").length;
  const unregisteredCount = unregisteredFiles.filter((file) => file.status !== "MATCHED_VERSION").length;

  return {
    summary: {
      historyCount: history.length,
      sqlFileCount: parsedFiles.length,
      matchedCount,
      unresolvedApplied,
      unregisteredFiles: unregisteredCount,
      duplicateHistoryVersions: duplicateHistory.length,
      duplicateFileVersions: duplicateFiles.length,
    },
    applied,
    files: unregisteredFiles,
    duplicateHistory,
    duplicateFiles,
  };
}

function renderMarkdown(report) {
  const lines = [
    "# Migration reconciliation report",
    "",
    "> Read-only report. Matching is based only on the 14-digit version identifier. Name similarity is a review hint, not proof of equivalence.",
    "",
    "## Summary",
    "",
    "| Metric | Count |",
    "|---|---:|",
    ...Object.entries(report.summary).map(([key, value]) => `| ${key} | ${value} |`),
    "",
    "## Applied database migrations",
    "",
    "| Version | Database name | Status | Exact file | Name candidates |",
    "|---|---|---|---|---|",
    ...report.applied.map((row) =>
      `| ${row.version} | ${row.name || "—"} | ${row.status} | ${row.file || "—"} | ${row.candidates.join(", ") || "—"} |`
    ),
    "",
    "## SQL files in repository",
    "",
    "| Filename | Version | Status |",
    "|---|---|---|",
    ...report.files.map((file) => `| ${file.filename} | ${file.version || "invalid"} | ${file.status} |`),
    "",
    "## Duplicate versions",
    "",
    `- Duplicate database versions: ${report.duplicateHistory.map((item) => item.version).join(", ") || "None"}`,
    `- Duplicate repository versions: ${report.duplicateFiles.map((item) => item.version).join(", ") || "None"}`,
    "",
    "## Interpretation rules",
    "",
    "- `MATCHED_VERSION`: one repository SQL filename has the exact version recorded in history. This does not prove the SQL contents match the live schema.",
    "- `APPLIED_WITHOUT_FILE`: the database records a version with no exact-version SQL file in the scanned directory.",
    "- `POSSIBLE_TIMESTAMP_MISMATCH`: a filename has the same normalized name but a different version. Manual evidence is required; it is not an automatic match.",
    "- `FILE_NOT_IN_HISTORY`: a SQL file exists but its version is absent from the supplied history export.",
    "- `INVALID_FILENAME`: the SQL file does not follow `YYYYMMDDHHMMSS_description.sql`.",
    "",
    "## Safety boundary",
    "",
    "This program does not connect to Supabase/PostgreSQL, read credentials, parse or execute SQL, modify files, or change database state.",
    "",
  ];
  return lines.join("\n");
}

function usage() {
  return `Usage:
  node scripts/reconcile-migrations.mjs --history <history.json> --migrations <sql-directory> [--format markdown|json] [--out <report-file>] [--strict]

History JSON formats:
  [{ "version": "20261215000100", "name": "initial_schema" }]
  { "migrations": [{ "version": "20261215000100", "name": "initial_schema" }] }

Options:
  --history      Required JSON export of migration history (read-only input).
  --migrations   Required directory containing SQL migration files.
  --format       Output format: markdown (default) or json.
  --out          Optional report path. Without it, prints to stdout.
  --strict       Exit with code 1 when any discrepancy or duplicate is found.
  --help         Show this help.

No database connection is created and no SQL is executed.
`;
}

function parseArgs(argv) {
  const options = { format: "markdown", strict: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") options.help = true;
    else if (arg === "--strict") options.strict = true;
    else if (["--history", "--migrations", "--format", "--out"].includes(arg)) {
      const value = argv[i + 1];
      if (!value || value.startsWith("--")) throw new Error(`Missing value for ${arg}`);
      options[arg.slice(2)] = value;
      i += 1;
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }
  return options;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    process.stdout.write(usage());
    return;
  }
  if (!options.history || !options.migrations) {
    throw new Error("Both --history and --migrations are required. Use --help for examples.");
  }
  if (!["markdown", "json"].includes(options.format)) {
    throw new Error('--format must be "markdown" or "json".');
  }

  const historyPath = path.resolve(options.history);
  const migrationsPath = path.resolve(options.migrations);
  const payload = JSON.parse(await readFile(historyPath, "utf8"));
  const history = parseHistory(payload);
  const entries = await readdir(migrationsPath, { withFileTypes: true });
  const filenames = entries.filter((entry) => entry.isFile()).map((entry) => entry.name);
  const report = reconcile(history, filenames);
  const output = options.format === "json" ? JSON.stringify(report, null, 2) : renderMarkdown(report);

  if (options.out) {
    await writeFile(path.resolve(options.out), output + (output.endsWith("\n") ? "" : "\n"), "utf8");
    process.stdout.write(`Report written to ${path.resolve(options.out)}\n`);
  } else {
    process.stdout.write(output + (output.endsWith("\n") ? "" : "\n"));
  }

  const hasDrift =
    report.summary.unresolvedApplied > 0 ||
    report.summary.unregisteredFiles > 0 ||
    report.summary.duplicateHistoryVersions > 0 ||
    report.summary.duplicateFileVersions > 0;
  if (options.strict && hasDrift) process.exitCode = 1;
}

const isDirectExecution =
  process.argv[1] &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isDirectExecution) {
  main().catch((error) => {
    process.stderr.write(`Error: ${error.message}\n`);
    process.exitCode = 2;
  });
}
