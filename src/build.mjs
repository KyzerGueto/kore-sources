// Gera data/sources.json a partir do catalogo do Eng_source.
// Uso: node src/build.mjs [caminho/para/catalogs.js]
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const DEFAULT_CATALOG = "C:/Users/Ryan/Documents/Work/Comp500/Eng_source/src/ui/catalogs.js";
const catalogPath = resolve(process.argv[2] || DEFAULT_CATALOG);

const raw = readFileSync(catalogPath, "utf8");
const start = raw.indexOf("{");
if (start < 0) throw new Error("catalogs.js sem objeto NX_SEED");
let json = raw.slice(start).trim();
if (json.endsWith(";")) json = json.slice(0, -1);
const seed = JSON.parse(json);
if (!Array.isArray(seed.marketplace)) throw new Error("NX_SEED.marketplace ausente");

const KINDS = new Set(["repo", "skill", "mcp"]);
const seen = new Set();
const items = seed.marketplace.map((entry) => {
  const kind = KINDS.has(String(entry.kind)) ? String(entry.kind) : "repo";
  return {
    id: String(entry.id || ""),
    name: String(entry.name || ""),
    kind,
    repo: String(entry.repo || ""),
    category: String(entry.category || ""),
    description: String(entry.description || ""),
  };
});
for (const item of items) {
  if (!item.id || !item.name) throw new Error("entrada sem id/name: " + JSON.stringify(item).slice(0, 120));
  if (seen.has(item.id)) throw new Error("id duplicado: " + item.id);
  seen.add(item.id);
}

mkdirSync(join(root, "data"), { recursive: true });
const target = join(root, "data", "sources.json");
writeFileSync(target, JSON.stringify(items), "utf8");
const bytes = Buffer.byteLength(readFileSync(target));
const byKind = items.reduce((acc, item) => {
  acc[item.kind] = (acc[item.kind] || 0) + 1;
  return acc;
}, {});
console.log("sources:", items.length, "| arquivo:", bytes, "bytes |", JSON.stringify(byKind));
