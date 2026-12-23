// Small key–value store for the login tokens.
// Web: localStorage. Phones: kept in memory for now, so the app asks for a code again after a restart.
// TODO: `npx expo install expo-secure-store` and use SecureStore here so phones stay logged in securely.
const memory = new Map();
const web = typeof localStorage !== 'undefined' ? localStorage : null;

export const storage = {
  async get(key) {
    try {
      const v = web ? web.getItem(key) : memory.get(key);
      return v ? JSON.parse(v) : null;
    } catch {
      return null;
    }
  },
  async set(key, value) {
    const v = value == null ? null : JSON.stringify(value);
    try {
      if (web) v == null ? web.removeItem(key) : web.setItem(key, v);
      else v == null ? memory.delete(key) : memory.set(key, v);
    } catch {
      // storage full or blocked (private mode): stay logged in for this session only
    }
  },
};
