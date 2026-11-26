#!/usr/bin/env node
/*
 * Bootstraps a repository from this config repo: copies the project-level
 * files into a target directory, merging where the target already has its
 * own, and never touching machine configs (vscode, yabai, skhd).
 *
 *   node bin/bootstrap.mjs <target-dir> [options]
 *   npx github:highnet/config <target-dir> [options]
 *
 * Options
 *   --force              replace existing tool configs (eslint, tsconfig,
 *                        prettier, editorconfig, nvmrc) instead of skipping them
 *   --install            npm install the dev dependencies the eslint config needs
 *   --community          also add CODE_OF_CONDUCT.md, CONTRIBUTING.md, SECURITY.md
 *   --licence "<holder>" also add the MIT LICENCE.md for <holder>, this year
 *                        (off by default: private client repos are not MIT)
 *   --dry-run            print what would change, change nothing
 *
 * Always merged, never overwritten: AGENTS.md (the coding conventions are
 * appended once), CLAUDE.md (missing sections appended), .claude/settings.json
 * (hooks merged), .gitignore (missing lines appended). README.md is only
 * created when the target has none.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const has = (flag) => args.includes(flag);
const value = (flag) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : null);
const target = path.resolve(args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--licence") ?? ".");
const dry = has("--dry-run");
const report = [];

const src = (p) => readFileSync(path.join(SRC, p), "utf8");
const dst = (p) => path.join(target, p);
const read = (p) => (existsSync(dst(p)) ? readFileSync(dst(p), "utf8") : null);
const write = (p, text, what) => {
  report.push(`${what.padEnd(9)} ${p}`);
  if (dry) return;
  mkdirSync(path.dirname(dst(p)), { recursive: true });
  writeFileSync(dst(p), text);
};

if (!existsSync(target)) {
  console.error(`No such directory: ${target}`);
  process.exit(1);
}

// Tool configs: create, or replace with --force.
const TOOL = [
  ["eslint/eslint.config.mjs", "eslint.config.mjs"],
  ["typescript/tsconfig.json", "tsconfig.json"],
  ["prettier/.prettierrc", ".prettierrc"],
  ["prettierignore/.prettierignore", ".prettierignore"],
  ["editorconfig/.editorconfig", ".editorconfig"],
  ["nvmrc/.nvmrc", ".nvmrc"],
];
for (const [from, to] of TOOL) {
  const current = read(to);
  if (current === null) write(to, src(from), "create");
  else if (current === src(from)) report.push(`same      ${to}`);
  else if (has("--force")) write(to, src(from), "replace");
  else report.push(`keep      ${to} (differs; --force replaces it)`);
}

// .gitignore: append the lines the target lacks.
{
  const ours = src("gitignore/.gitignore");
  const current = read(".gitignore");
  if (current === null) write(".gitignore", ours, "create");
  else {
    const have = new Set(current.split("\n").map((l) => l.trim()));
    const missing = ours.split("\n").filter((l) => l.trim() && !l.startsWith("#") && !have.has(l.trim()));
    if (missing.length) write(".gitignore", `${current.replace(/\n*$/, "\n")}\n# from highnet/config\n${missing.join("\n")}\n`, "merge");
    else report.push("same      .gitignore");
  }
}

// AGENTS.md: append the coding conventions once.
{
  const ours = src("agents/AGENTS.md");
  const conventions = ours.slice(ours.indexOf("# Coding Conventions"));
  const current = read("AGENTS.md");
  if (current === null) write("AGENTS.md", ours, "create");
  else if (current.includes("# Coding Conventions")) report.push("same      AGENTS.md");
  else write("AGENTS.md", `${current.replace(/\n*$/, "\n")}\n${conventions}`, "merge");
}

// CLAUDE.md: append whichever of our sections (split on "## ") are missing.
{
  const ours = src("claude/CLAUDE.md");
  const current = read("CLAUDE.md");
  if (current === null) write("CLAUDE.md", ours, "create");
  else {
    const sections = ours.split(/\n(?=## )/).slice(1);
    const missing = sections.filter((s) => !current.includes(s.split("\n")[0]));
    const needsInclude = !current.includes("@AGENTS.md");
    if (missing.length || needsInclude)
      write("CLAUDE.md", `${needsInclude ? "@AGENTS.md\n\n" : ""}${current.replace(/\n*$/, "\n")}${missing.map((s) => `\n${s.trim()}\n`).join("")}`, "merge");
    else report.push("same      CLAUDE.md");
  }
}

// .claude/settings.json: merge hooks, keyed by event + matcher + command.
{
  const ours = JSON.parse(src("claude/settings.json"));
  const currentText = read(".claude/settings.json");
  const current = currentText ? JSON.parse(currentText) : {};
  current.hooks ??= {};
  let added = 0;
  for (const [event, groups] of Object.entries(ours.hooks ?? {})) {
    current.hooks[event] ??= [];
    for (const group of groups) {
      const same = current.hooks[event].find((g) => g.matcher === group.matcher);
      if (!same) { current.hooks[event].push(group); added += group.hooks.length; continue; }
      for (const hook of group.hooks)
        if (!same.hooks.some((h) => h.command === hook.command)) { same.hooks.push(hook); added++; }
    }
  }
  if (currentText === null) write(".claude/settings.json", `${JSON.stringify(current, null, 2)}\n`, "create");
  else if (added) write(".claude/settings.json", `${JSON.stringify(current, null, 2)}\n`, "merge");
  else report.push("same      .claude/settings.json");
}

// README skeleton, only when there is none.
if (read("README.md") === null) write("README.md", src("readme/README.md"), "create");

if (has("--community"))
  for (const [from, to] of [["code_of_conduct/CODE_OF_CONDUCT.md", "CODE_OF_CONDUCT.md"], ["contributing/CONTRIBUTING.md", "CONTRIBUTING.md"], ["security/SECURITY.md", "SECURITY.md"]])
    if (read(to) === null) write(to, src(from), "create");
    else report.push(`keep      ${to}`);

const holder = value("--licence");
if (holder && read("LICENCE.md") === null && read("LICENSE") === null)
  write("LICENCE.md", src("licence/LICENCE.md").replace("<YEAR>", String(new Date().getFullYear())).replace("<COPYRIGHT HOLDER>", holder).replace(/^\n+/, "MIT License\n\n"), "create");

console.log(`highnet/config → ${target}${dry ? " (dry run)" : ""}\n${report.map((r) => `  ${r}`).join("\n")}`);

const DEV = ["prettier", "eslint-plugin-prettier", "eslint-config-prettier"];
if (has("--install") && !dry) {
  console.log(`\nnpm install -D ${DEV.join(" ")}`);
  execFileSync("npm", ["install", "-D", "--no-audit", "--no-fund", ...DEV], { cwd: target, stdio: "inherit" });
} else console.log(`\nThe eslint config needs: npm install -D ${DEV.join(" ")}  (or pass --install)`);
