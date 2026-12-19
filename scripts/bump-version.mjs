import fs from "node:fs";
import path from "node:path";

const arg = process.argv[2];
if (!arg) {
  console.error("Usage: node scripts/bump-version.mjs <patch|minor|major|X.Y.Z>");
  process.exit(1);
}

const pkgPath = path.resolve("package.json");
const tauriConfPath = path.resolve("src-tauri/tauri.conf.json");
const cargoTomlPath = path.resolve("src-tauri/Cargo.toml");

const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
const current = pkg.version;

function computeNextVersion(curr, input) {
  if (/^\d+\.\d+\.\d+$/.test(input)) {
    return input;
  }
  const parts = curr.split(".").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    throw new Error(`Invalid current version: ${curr}`);
  }
  if (input === "patch") return `${parts[0]}.${parts[1]}.${parts[2] + 1}`;
  if (input === "minor") return `${parts[0]}.${parts[1] + 1}.0`;
  if (input === "major") return `${parts[0] + 1}.0.0`;
  throw new Error(`Unsupported version argument: ${input}`);
}

const nextVersion = computeNextVersion(current, arg);

// 1. Update package.json
pkg.version = nextVersion;
fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + "\n", "utf8");

// 2. Update src-tauri/tauri.conf.json
const tauriConf = JSON.parse(fs.readFileSync(tauriConfPath, "utf8"));
tauriConf.version = nextVersion;
fs.writeFileSync(tauriConfPath, JSON.stringify(tauriConf, null, 2) + "\n", "utf8");

// 3. Update src-tauri/Cargo.toml (package version only)
let cargoToml = fs.readFileSync(cargoTomlPath, "utf8");
cargoToml = cargoToml.replace(
  /(\[package\][\s\S]*?^version\s*=\s*")[^"]+(")/m,
  `$1${nextVersion}$2`
);
fs.writeFileSync(cargoTomlPath, cargoToml, "utf8");

console.log(`Updated version: ${current} -> ${nextVersion}`);
