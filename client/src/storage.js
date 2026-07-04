// localStorage adapter matching the window.storage API used in the Claude artifact,
// so App.jsx stays portable between the artifact and this repo.
// Swap this file for a SQLite/API-backed version later without touching App.jsx.
export const storage = {
  async get(key) {
    const v = localStorage.getItem(key);
    if (v == null) throw new Error("key not found");
    return { key, value: v };
  },
  async set(key, value) {
    localStorage.setItem(key, value);
    return { key, value };
  },
};
