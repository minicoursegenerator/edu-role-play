#!/usr/bin/env node
// Keeps the CLI version the skill runs in step with packages/cli.
//
// The skill pins `edu-role-play@<version>` in its npx commands and in the
// `allowed-tools` line of SKILL.md, so an installed skill always runs the
// CLI release it was reviewed with. Run this after publishing a new CLI
// version to npm, then commit the result.
//
//   node scripts/pin-skill-cli.mjs           rewrite the pins to the CLI version
//   node scripts/pin-skill-cli.mjs --check   exit 1 if any pin is out of date
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const skillDir = resolve(repoRoot, "skills", "edu-role-play");
const { version } = JSON.parse(
  readFileSync(resolve(repoRoot, "packages", "cli", "package.json"), "utf8"),
);
const check = process.argv.includes("--check");
const pin = /edu-role-play@\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?/g;

function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = resolve(dir, name);
    if (statSync(p).isDirectory()) return files(p);
    return /\.(md|mjs)$/.test(name) ? [p] : [];
  });
}

let stale = 0;
let pins = 0;
for (const file of files(skillDir)) {
  const text = readFileSync(file, "utf8");
  const found = text.match(pin) ?? [];
  if (found.length === 0) continue;
  pins += found.length;
  const wrong = found.filter((p) => p !== `edu-role-play@${version}`);
  if (wrong.length === 0) continue;
  stale += wrong.length;
  const rel = relative(repoRoot, file);
  if (check) {
    console.error(`${rel}: ${[...new Set(wrong)].join(", ")} (expected edu-role-play@${version})`);
  } else {
    writeFileSync(file, text.replace(pin, `edu-role-play@${version}`));
    console.log(`${rel}: pinned to edu-role-play@${version}`);
  }
}

if (pins === 0) {
  console.error("no edu-role-play@<version> pins found under skills/edu-role-play");
  process.exit(1);
}
if (check && stale > 0) process.exit(1);
console.log(check ? `all ${pins} pins match edu-role-play@${version}` : "done");
