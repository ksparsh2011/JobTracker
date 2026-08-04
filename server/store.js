// File-backed key-value store. Single-user scale — one JSON file, atomic writes
// (tmp + rename) so a crash mid-write can't corrupt the pipeline. Swap for
// SQLite/Postgres behind the same get/set API if this ever needs multi-user.
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, "..", "data");
const FILE = path.join(DATA_DIR, "store.json");

let cache = null;

function load() {
  if (cache) return cache;
  try {
    cache = JSON.parse(fs.readFileSync(FILE, "utf8"));
  } catch {
    cache = {};
  }
  return cache;
}

function persist() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(cache), "utf8");
  fs.renameSync(tmp, FILE);
}

export const store = {
  get(key) {
    const data = load();
    return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null;
  },
  set(key, value) {
    load();
    cache[key] = value;
    persist();
  },
};
