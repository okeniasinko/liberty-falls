// Remembers small choices. Some browsers block storage, and the game must still run there.
export const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* nothing to remember */ } },
};
