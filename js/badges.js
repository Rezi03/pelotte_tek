/* ═══════════════════════════════════════════════════════════
   BADGES — Achievement system
═══════════════════════════════════════════════════════════ */
const Badges = (function () {

  const DEFS = [
    {
      id: 'first_yarn', icon: '🧶', name: 'Première pelote !',
      desc: 'Tu as ajouté ta toute première pelote.',
      check: d => d.stock.length >= 1
    },
    {
      id: 'collector_10', icon: '🎀', name: 'Collectionneuse',
      desc: '10 pelotes dans le stock.',
      check: d => d.stock.length >= 10
    },
    {
      id: 'collector_50', icon: '💎', name: 'Trésorière',
      desc: '50 pelotes — quel arsenal !',
      check: d => d.stock.length >= 50
    },
    {
      id: 'first_project', icon: '🪡', name: 'Au boulot !',
      desc: 'Premier projet créé.',
      check: d => d.projects.length >= 1
    },
    {
      id: 'first_done', icon: '✅', name: 'Créatrice accomplie',
      desc: 'Premier projet terminé — bravo !',
      check: d => d.projects.some(p => p.status === 'terminé')
    },
    {
      id: 'prolific_5', icon: '🏆', name: 'Prolifique',
      desc: '5 projets terminés.',
      check: d => d.projects.filter(p => p.status === 'terminé').length >= 5
    },
    {
      id: 'prolific_10', icon: '👑', name: 'Reine des aiguilles',
      desc: '10 projets terminés !',
      check: d => d.projects.filter(p => p.status === 'terminé').length >= 10
    },
    {
      id: 'rainbow', icon: '🌈', name: 'Arc-en-ciel',
      desc: '7 couleurs différentes en stock.',
      check: d => new Set(d.stock.map(s => s.color).filter(Boolean)).size >= 7
    },
    {
      id: 'wishful', icon: '💜', name: 'Wishlisteuse',
      desc: 'Premier désir ajouté.',
      check: d => d.wishlist.length >= 1
    },
    {
      id: 'km_yarn', icon: '📏', name: 'Un kilomètre de laine',
      desc: 'Plus de 1 000 mètres en stock.',
      check: d => d.stock.reduce((a, s) => a + (s.qty || 0) * (s.meters || 0), 0) >= 1000
    },
    {
      id: 'km10_yarn', icon: '🗺️', name: 'Exploratrice',
      desc: 'Plus de 10 000 mètres en stock.',
      check: d => d.stock.reduce((a, s) => a + (s.qty || 0) * (s.meters || 0), 0) >= 10000
    },
    {
      id: 'photographer', icon: '📸', name: 'Photographe',
      desc: '5 photos ajoutées (stock + projets).',
      check: d => {
        const stockPics = d.stock.filter(s => s.img).length;
        const projPics  = d.projects.reduce((a, p) => a + (p.imgs || []).length, 0);
        return stockPics + projPics >= 5;
      }
    },
    {
      id: 'in_time', icon: '⏰', name: 'Dans les temps !',
      desc: 'Projet cadeau terminé avant la date butoir.',
      check: d => d.projects.some(p =>
        p.status === 'terminé' && p.isGift && p.deadline && p.end &&
        new Date(p.end) <= new Date(p.deadline)
      )
    },
    {
      id: 'gift_giver', icon: '🎁', name: 'Généreuse',
      desc: '3 projets cadeaux créés.',
      check: d => d.projects.filter(p => p.isGift).length >= 3
    }
  ];

  /* Check for newly unlocked badges, show popup for each new one */
  function check() {
    const d = DB.data;
    const earned = new Set(d.earnedBadges || []);
    let changed = false;

    DEFS.forEach(badge => {
      if (!earned.has(badge.id) && badge.check(d)) {
        earned.add(badge.id);
        d.earnedBadges = [...earned];
        changed = true;
        setTimeout(() => UI.badgePopup(badge), 400);
      }
    });

    if (changed) DB.save();
  }

  /* Render all badges (unlocked + locked) */
  function render(containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const earned = new Set(DB.data.earnedBadges || []);
    el.innerHTML = DEFS.map(b => {
      const ok = earned.has(b.id);
      return `<div class="badge-card ${ok ? 'unlocked' : 'locked'}" title="${UI.esc(b.desc)}">
        <div class="bc-icon">${b.icon}</div>
        <div class="bc-name">${UI.esc(b.name)}</div>
        <div class="bc-desc">${ok ? UI.esc(b.desc) : '???'}</div>
      </div>`;
    }).join('');
  }

  return { check, render, DEFS };
})();
