/* ═══════════════════════════════════════════════════════════
   APP — Entry point & tab controller
═══════════════════════════════════════════════════════════ */
const App = (function () {

  const TABS = ['accueil', 'stock', 'wishlist', 'projets', 'stats', 'calcul'];

  /* ── TAB SWITCHING ── */
  function showTab(id) {
    document.querySelectorAll('.tab').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));

    const section = document.getElementById(`tab-${id}`);
    if (section) section.classList.add('active');

    const btn = document.querySelector(`.nav-btn[data-tab="${id}"]`);
    if (btn) btn.classList.add('active');

    // Render only what's needed for the current tab
    if (id === 'accueil')  renderHome();
    if (id === 'stock')    Stock.render();
    if (id === 'wishlist') Wishlist.render();
    if (id === 'projets')  Projects.render();
    if (id === 'stats')    StatsDetail.render();
    if (id === 'calcul')   Calculator.render();
  }

  /* ── HOME ── */
  function renderHome() {
    _renderQuickStats();
    _renderWIPProjects();
    _renderDeadlines();
    _renderPalette();
    Badges.render('home-badges');
  }

  function _renderQuickStats() {
    const d     = DB.data;
    const balls = d.stock.reduce((a, s) => a + (s.qty || 0), 0);
    const wip   = d.projects.filter(p => p.status === 'en cours').length;
    const done  = d.projects.filter(p => p.status === 'terminé').length;
    const wish  = d.wishlist.filter(w => !w.bought).length;
    document.getElementById('quick-stats').innerHTML = `
      <div class="qs-card c1"><div class="qs-num">${balls}</div><div class="qs-lbl">🧶 Pelotes</div></div>
      <div class="qs-card c2"><div class="qs-num">${wip}</div><div class="qs-lbl">🔵 En cours</div></div>
      <div class="qs-card c3"><div class="qs-num">${done}</div><div class="qs-lbl">✅ Terminés</div></div>
      <div class="qs-card c4"><div class="qs-num">${wish}</div><div class="qs-lbl">💜 Wishlist</div></div>
    `;
  }

  function _renderWIPProjects() {
    const wip = DB.data.projects.filter(p => p.status === 'en cours');
    const el  = document.getElementById('home-wip');
    if (!el) return;
    if (!wip.length) {
      el.innerHTML = `<div class="empty">
        <span class="e-emoji">🪡</span>
        <p>Aucun projet en cours. <a href="#" onclick="App.showTab('projets');return false;">En créer un →</a></p>
      </div>`;
    } else {
      el.innerHTML = wip.slice(0, 4).map(p => Projects.cardHTML ? '<span></span>' : '').join('');
      // use Projects.render approach but inline
      el.className = 'cards';
      el.innerHTML = wip.slice(0, 6).map(p => {
        const prog  = parseInt(p.progress) || 0;
        const thumb = p.imgs && p.imgs[0];
        const dlW   = Projects.deadlineBadge(p);
        return `<div class="card">
          <div class="card-img-wrap">
            ${thumb ? `<img src="${thumb}" loading="lazy" onclick="UI.openLightbox('${thumb}')">` : '<div class="card-img-ph">🪡</div>'}
            <span class="status-badge sb-wip">🔵 En cours</span>
          </div>
          <div class="card-body">
            <div class="card-name">${UI.esc(p.name)}</div>
            ${p.type ? `<div class="card-sub">${UI.esc(p.type)}</div>` : ''}
            <div class="prog-bar"><div class="prog-fill" style="width:${prog}%"></div></div>
            <div style="font-size:.72rem;color:var(--sub);font-weight:700;">${prog}%</div>
            ${dlW}
            <button class="btn btn-ghost btn-sm" style="margin-top:8px;" onclick="Projects.openEdit('${p.id}')">✏️ Modifier</button>
          </div>
        </div>`;
      }).join('');
    }
  }

  function _renderDeadlines() {
    const block = document.getElementById('home-deadlines-block');
    const list  = document.getElementById('home-deadlines');
    if (!block || !list) return;

    const urgent = DB.data.projects.filter(p => {
      if (p.status === 'terminé' || p.status === 'abandonné' || !p.deadline) return false;
      const days = UI.daysUntil(p.deadline);
      return days !== null && days <= 14;
    }).sort((a, b) => new Date(a.deadline) - new Date(b.deadline));

    if (!urgent.length) { block.style.display = 'none'; return; }
    block.style.display = 'block';
    list.innerHTML = `<div class="dl-list">${urgent.map(p => {
      const days = UI.daysUntil(p.deadline);
      const cls  = days < 0 ? 'dl-over' : days <= 3 ? 'dl-urgent' : 'dl-soon';
      const txt  = days < 0 ? `Dépassé de ${Math.abs(days)}j` : days === 0 ? `Aujourd'hui !` : `Dans ${days} jour(s)`;
      const giftLbl = p.isGift ? `🎁 ${p.giftFor ? `Pour ${UI.esc(p.giftFor)} — ` : ''}` : '';
      return `<div class="dl-item">
        <span class="di-name">${giftLbl}${UI.esc(p.name)}</span>
        <span class="dl-warn ${cls}">${txt}</span>
      </div>`;
    }).join('')}</div>`;
  }

  function _renderPalette() {
    const el = document.getElementById('home-palette');
    if (!el) return;
    const colors = DB.data.stock.filter(s => s.color);
    if (!colors.length) {
      el.innerHTML = '<span style="color:var(--muted);font-weight:600;">Aucune couleur en stock.</span>';
      return;
    }
    el.innerHTML = colors.map(s => `
      <div class="p-swatch" title="${UI.esc(s.name)}${s.colorname ? ' — ' + UI.esc(s.colorname) : ''}">
        <div class="p-dot" style="background:${s.color}"></div>
        <span class="p-name">${UI.esc(s.colorname || s.name)}</span>
      </div>`).join('');
  }

  /* ── RENDER ALL ── */
  function renderAll() {
    const active = document.querySelector('.tab.active');
    const id     = active ? active.id.replace('tab-', '') : 'accueil';
    showTab(id);
  }

  /* ── INIT ── */
  function init() {
    DB.load();
    UI.initDark();
    showTab('accueil');
  }

  return { init, showTab, renderAll, renderHome };
})();

// Bootstrap
document.addEventListener('DOMContentLoaded', App.init);
