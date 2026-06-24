/* ═══════════════════════════════════════════════════════════
   STATS DETAIL
═══════════════════════════════════════════════════════════ */
const StatsDetail = (function () {

  const COLORS = [
    '#f472b6','#c026d3','#7c3aed','#3b82f6','#34d399',
    '#fb923c','#fbbf24','#ef4444','#6366f1','#10b981'
  ];

  function render() {
    const el = document.getElementById('stats-content');
    if (!el) return;

    const d    = DB.data;
    const stock = d.stock;
    const projs = d.projects;

    /* ── Numbers ── */
    const totalBalls  = stock.reduce((a, s) => a + (s.qty || 0), 0);
    const totalMeters = stock.reduce((a, s) => a + (s.qty || 0) * (s.meters || 0), 0);
    const totalValue  = stock.reduce((a, s) => a + (s.qty || 0) * (parseFloat(s.price) || 0), 0);
    const wipCount    = projs.filter(p => p.status === 'en cours').length;
    const doneCount   = projs.filter(p => p.status === 'terminé').length;
    const wishActive  = d.wishlist.filter(w => !w.bought).length;

    /* ── Materials distribution ── */
    const matMap = {};
    stock.forEach(s => {
      const m = s.mat || 'Non renseigné';
      matMap[m] = (matMap[m] || 0) + (s.qty || 0);
    });
    const matEntries = Object.entries(matMap).sort((a, b) => b[1] - a[1]);
    const matMax     = matEntries[0]?.[1] || 1;

    /* ── Status distribution ── */
    const statusMap = {
      'Idées':      projs.filter(p => p.status === 'idée').length,
      'En cours':   wipCount,
      'Terminés':   doneCount,
      'Abandonnés': projs.filter(p => p.status === 'abandonné').length
    };
    const statusColors = ['#fbbf24','#3b82f6','#34d399','#ef4444'];
    const statusSegs = Object.entries(statusMap)
      .map(([label, value], i) => ({ label, value, color: statusColors[i] }))
      .filter(s => s.value > 0);

    /* ── Weight distribution ── */
    const weightMap = {};
    stock.forEach(s => {
      const w = s.weight || 'Non renseigné';
      weightMap[w] = (weightMap[w] || 0) + (s.qty || 0);
    });
    const weightEntries = Object.entries(weightMap).sort((a,b) => b[1]-a[1]);
    const weightSegs = weightEntries.map(([label, value], i) => ({
      label, value, color: COLORS[i % COLORS.length]
    }));

    el.innerHTML = `
    <!-- Summary numbers -->
    <div class="stat-detail-grid" style="margin-bottom:20px;">
      <div class="stat-block">
        <h3>🧶 Stock</h3>
        <div class="stat-big">${totalBalls}</div>
        <div class="stat-lbl">pelotes au total</div>
        <div style="margin-top:12px; display:grid; grid-template-columns:1fr 1fr; gap:10px;">
          <div>
            <div style="font-size:1.3rem;font-weight:900;color:var(--secondary)">${fmtMeters(totalMeters)}</div>
            <div class="stat-lbl">mètres en stock</div>
          </div>
          <div>
            <div style="font-size:1.3rem;font-weight:900;color:var(--accent)">${totalValue.toFixed(2)}€</div>
            <div class="stat-lbl">valeur estimée</div>
          </div>
        </div>
      </div>
      <div class="stat-block">
        <h3>🪡 Projets</h3>
        <div class="stat-big">${projs.length}</div>
        <div class="stat-lbl">projets créés</div>
        <div style="margin-top:12px;display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <div>
            <div style="font-size:1.3rem;font-weight:900;color:var(--info)">${wipCount}</div>
            <div class="stat-lbl">en cours</div>
          </div>
          <div>
            <div style="font-size:1.3rem;font-weight:900;color:var(--success)">${doneCount}</div>
            <div class="stat-lbl">terminés</div>
          </div>
        </div>
      </div>
      <div class="stat-block">
        <h3>💜 Wishlist</h3>
        <div class="stat-big">${d.wishlist.length}</div>
        <div class="stat-lbl">désirs au total</div>
        <div style="margin-top:12px;display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <div>
            <div style="font-size:1.3rem;font-weight:900;color:var(--primary)">${wishActive}</div>
            <div class="stat-lbl">à acheter</div>
          </div>
          <div>
            <div style="font-size:1.3rem;font-weight:900;color:var(--success)">${d.wishlist.filter(w=>w.bought).length}</div>
            <div class="stat-lbl">achetés</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Charts row -->
    <div class="stat-detail-grid">

      <!-- Materials bar chart -->
      <div class="stat-block">
        <h3>🧵 Matières (en nb de pelotes)</h3>
        ${matEntries.length
          ? `<div class="bar-chart">
              ${matEntries.map(([label, val], i) => `
                <div class="bar-row">
                  <div class="bar-label">${UI.esc(label)}</div>
                  <div class="bar-track">
                    <div class="bar-fill" style="width:${Math.round(val/matMax*100)}%;background:${COLORS[i%COLORS.length]}"></div>
                  </div>
                  <div class="bar-val">${val}</div>
                </div>`).join('')}
            </div>`
          : '<p style="color:var(--muted)">Pas encore de données.</p>'}
      </div>

      <!-- Project status donut -->
      <div class="stat-block">
        <h3>📊 Projets par statut</h3>
        ${statusSegs.length
          ? `<div class="donut-wrap">
              ${UI.donutChart(statusSegs, 110)}
              <div class="chart-legend">
                ${statusSegs.map(s => `
                  <div class="legend-row">
                    <span class="legend-dot" style="background:${s.color}"></span>
                    <span class="legend-label">${UI.esc(s.label)}</span>
                    <span class="legend-val">${s.value}</span>
                  </div>`).join('')}
              </div>
            </div>`
          : '<p style="color:var(--muted)">Aucun projet encore.</p>'}
      </div>

      <!-- Weight donut -->
      <div class="stat-block">
        <h3>⚖️ Grammages</h3>
        ${weightSegs.length
          ? `<div class="donut-wrap">
              ${UI.donutChart(weightSegs, 110)}
              <div class="chart-legend">
                ${weightSegs.map(s => `
                  <div class="legend-row">
                    <span class="legend-dot" style="background:${s.color}"></span>
                    <span class="legend-label">${UI.esc(s.label)}</span>
                    <span class="legend-val">${s.value}</span>
                  </div>`).join('')}
              </div>
            </div>`
          : '<p style="color:var(--muted)">Pas encore de données.</p>'}
      </div>

      <!-- Colors palette -->
      <div class="stat-block">
        <h3>🎨 Palette du stock</h3>
        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          ${stock.filter(s => s.color).map(s => `
            <div title="${UI.esc(s.colorname || s.name)}" style="display:flex;flex-direction:column;align-items:center;gap:3px;">
              <div style="width:36px;height:36px;border-radius:50%;background:${s.color};border:2px solid white;box-shadow:0 2px 6px rgba(0,0,0,.15)"></div>
              <span style="font-size:.6rem;color:var(--sub);font-weight:700;max-width:44px;text-align:center;word-break:break-word">${UI.esc(s.colorname || '')}</span>
            </div>`).join('') || '<p style="color:var(--muted)">Aucune couleur.</p>'}
        </div>
      </div>

    </div>

    <!-- Badges summary -->
    <div class="stat-block" style="margin-top:20px;">
      <h3>🏅 Badges — ${DB.data.earnedBadges.length} / ${Badges.DEFS.length} débloqués</h3>
      <div id="stats-badges" class="badges-grid" style="margin-top:12px;"></div>
    </div>`;

    Badges.render('stats-badges');
  }

  function fmtMeters(m) {
    if (m >= 1000) return `${(m / 1000).toFixed(1)}km`;
    return `${m}m`;
  }

  return { render };
})();
