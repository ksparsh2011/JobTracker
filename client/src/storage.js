// Server-backed storage (data/store.json on the server) with a localStorage
// mirror. Server-first so the daily auto-scan's writes are visible; existing
// localStorage data migrates up automatically on first load after the upgrade.
export const storage = {
  async get(key) {
    let res;
    try {
      res = await fetch(`/api/storage/${encodeURIComponent(key)}`);
    } catch {
      // server unreachable — serve the local mirror so the app still opens
      const v = localStorage.getItem(key);
      if (v == null) throw new Error("key not found");
      return { key, value: v };
    }
    if (res.status === 404) {
      const v = localStorage.getItem(key);
      if (v == null) throw new Error("key not found");
      await this.set(key, v); // one-time migration of pre-upgrade data
      return { key, value: v };
    }
    if (!res.ok) throw new Error(`storage get failed (${res.status})`);
    const data = await res.json();
    localStorage.setItem(key, data.value); // keep mirror current
    return data;
  },
  async set(key, value) {
    localStorage.setItem(key, value); // mirror first — never lose a write
    try {
      const res = await fetch(`/api/storage/${encodeURIComponent(key)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ value }),
      });
      if (!res.ok) throw new Error(`storage set failed (${res.status})`);
    } catch (e) {
      console.warn("[pipeline50] server save failed, kept local mirror:", e.message);
    }
    return { key, value };
  },
};
