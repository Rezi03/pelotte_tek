/* ═══════════════════════════════════════════════════════════
   DB — Persistent data layer (localStorage)
═══════════════════════════════════════════════════════════ */
const DB = (function () {
  const KEY    = 'pelotte-v2';
  const KEY_V1 = 'pelotte-db';

  const data = {
    stock:        [],
    wishlist:     [],
    projects:     [],
    earnedBadges: []
  };

  function load() {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        Object.assign(data, parsed);
        return;
      }
      // Migrate from v1
      const v1 = localStorage.getItem(KEY_V1);
      if (v1) {
        try {
          const old = JSON.parse(v1);
          data.stock     = (old.stock     || []).map(normalizeStock);
          data.wishlist  = old.wishlist   || [];
          data.projects  = (old.projects  || []).map(normalizeProject);
          save();
        } catch (_) {}
      }
    } catch (e) {
      console.error('DB.load error', e);
    }
  }

  function save() {
    localStorage.setItem(KEY, JSON.stringify(data));
  }

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  // ensure new fields exist on old entries
  function normalizeStock(s) {
    return { addedAt: Date.now(), ...s };
  }
  function normalizeProject(p) {
    return {
      addedAt: Date.now(), deadline: '', isGift: false,
      tensionP: '', tensionR: '', linkedYarns: [], imgs: [],
      ...p
    };
  }

  return { data, load, save, uid };
})();
