#!/usr/bin/env node
/**
 * Apply a v0uch bundle (v0uch-*.tar.gz from the Claude cloud session) to this folder in one step.
 *
 *   node scripts/apply-bundle.mjs <path-to-bundle.tar.gz> [--force]
 *
 * What it does:
 *  1. Refuses to run if git has uncommitted changes (so nothing local is silently overwritten),
 *     unless --force is given.
 *  2. Unpacks the bundle into a temporary folder (uses the system `tar`, built into macOS, Linux and Windows 10+).
 *  3. Deletes project files that are no longer in the bundle, and copies in everything from the bundle.
 *  4. Never touches: .git, .env.local, .env, node_modules, .next, harness/out.
 *  5. Prints a summary and the next steps (git status, npm install, npm run check, commit).
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PROTECTED = new Set([".git", ".env", ".env.local", "node_modules", ".next", "harness/out"]);
const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function fail(message) {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
}

function isProtected(relPath) {
  const normalised = relPath.split(path.sep).join("/");
  for (const p of PROTECTED) {
    if (normalised === p || normalised.startsWith(`${p}/`)) return true;
  }
  return /\.tar\.gz$/.test(normalised); // never delete bundles lying in the folder
}

function listFiles(root, rel = "") {
  const out = [];
  for (const entry of fs.readdirSync(path.join(root, rel), { withFileTypes: true })) {
    const relPath = path.join(rel, entry.name);
    if (isProtected(relPath)) continue;
    if (entry.isDirectory()) out.push(...listFiles(root, relPath));
    else out.push(relPath);
  }
  return out;
}

function removeEmptyDirs(root, rel = "") {
  const dir = path.join(root, rel);
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const relPath = path.join(rel, entry.name);
    if (entry.isDirectory() && !isProtected(relPath)) removeEmptyDirs(root, relPath);
  }
  if (rel && fs.readdirSync(dir).length === 0) fs.rmdirSync(dir);
}

function gitIsDirty() {
  try {
    return execFileSync("git", ["status", "--porcelain"], { cwd: projectRoot, encoding: "utf8" }).trim() !== "";
  } catch {
    return false; // not a git repo (yet) or git not installed: nothing to protect
  }
}

const args = process.argv.slice(2);
const force = args.includes("--force");
const bundleArg = args.find((a) => !a.startsWith("--"));
if (!bundleArg) fail("Usage: node scripts/apply-bundle.mjs <path-to-bundle.tar.gz> [--force]");
const bundlePath = path.resolve(bundleArg);
if (!fs.existsSync(bundlePath)) fail(`Bundle not found: ${bundlePath}`);

if (gitIsDirty() && !force) {
  fail(
    "This folder has uncommitted changes. Commit them first (or send the changed files to Claude),\n" +
      "  or re-run with --force to overwrite them.  See them with: git status",
  );
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "v0uch-bundle-"));
try {
  execFileSync("tar", ["-xzf", bundlePath, "-C", tmp], { stdio: "inherit" });
  const bundleRoot = path.join(tmp, "v0uch");
  if (!fs.existsSync(path.join(bundleRoot, "package.json")) && !fs.existsSync(path.join(bundleRoot, "AGENTS.md"))) {
    fail("This doesn't look like a v0uch bundle (no v0uch/AGENTS.md inside).");
  }

  const incoming = new Set(listFiles(bundleRoot));
  const existing = listFiles(projectRoot);

  const removed = existing.filter((f) => !incoming.has(f));
  for (const f of removed) fs.rmSync(path.join(projectRoot, f));

  let added = 0;
  let changed = 0;
  for (const f of incoming) {
    const src = path.join(bundleRoot, f);
    const dest = path.join(projectRoot, f);
    if (!fs.existsSync(dest)) added++;
    else if (!fs.readFileSync(src).equals(fs.readFileSync(dest))) changed++;
    else continue;
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
  removeEmptyDirs(projectRoot);

  console.log(`\n✔ Bundle applied: ${added} added, ${changed} changed, ${removed.length} removed.`);
  if (removed.length) console.log(`  Removed: ${removed.join(", ")}`);
  console.log(
    "\nNext:\n  1. git status            (see exactly what changed)\n  2. npm install\n  3. npm run check         (lint + typecheck + tests + build)\n  4. Commit using the message in docs/HANDOFF.md → Commit queue\n",
  );
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
