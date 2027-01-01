// Which shop is open on this page: the real one, or the sandbox next to it. They are stored apart.
export const SHOP = 'perfect-squish-1', MODE = 'perfect-squish-mode';
export const get = k => { try { return localStorage.getItem(k); } catch { return null; } };
export const BOX = get(MODE) === 'box', KEY = BOX ? 'perfect-squish-box' : SHOP, FILES = BOX ? 'perfect-squish-box-files' : 'perfect-squish-files';
