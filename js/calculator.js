/* ═══════════════════════════════════════════════════════════
   CALCULATOR — Yarn quantity & gauge tools
═══════════════════════════════════════════════════════════ */
const Calculator = (function () {

  function render() {
    const el = document.getElementById('calc-content');
    if (!el) return;

    const stockOptions = DB.data.stock.map(s => {
      const total = (s.qty || 0) * (s.meters || 0);
      return `<option value="${total}" data-name="${UI.esc(s.name)}">${UI.esc(s.name)}${s.colorname ? ` — ${UI.esc(s.colorname)}` : ''} (${total}m dispo)</option>`;
    }).join('');

    el.innerHTML = `
    <div class="calc-grid">

      <!-- ── Calculateur quantité ── -->
      <div class="calc-card">
        <h3>🧶 Est-ce que j'ai assez de laine ?</h3>
        <div class="form-grid" style="grid-template-columns:1fr;">
          <div class="field">
            <label>Depuis mon stock</label>
            <select id="calc-stock-sel" onchange="Calculator.fillFromStock()" class="pill-sel" style="border-radius:12px;width:100%">
              <option value="">— Choisir une pelote —</option>
              ${stockOptions}
            </select>
          </div>
          <div class="field">
            <label>Mètres disponibles</label>
            <input type="number" id="calc-have" placeholder="ex: 600" min="0" oninput="Calculator.calcQty()" />
          </div>
          <div class="field">
            <label>Mètres nécessaires (patron)</label>
            <input type="number" id="calc-need" placeholder="ex: 450" min="0" oninput="Calculator.calcQty()" />
          </div>
        </div>
        <div id="calc-qty-visual" class="calc-visual" style="display:none">
          <div id="calc-qty-bar"></div>
        </div>
        <div id="calc-qty-result" class="calc-result res-empty">
          <span>👆</span><span>Remplis les champs ci-dessus pour voir le résultat.</span>
        </div>
      </div>

      <!-- ── Calculateur tension ── -->
      <div class="calc-card">
        <h3>🧷 Ma tension est-elle correcte ?</h3>
        <p style="font-size:.82rem;color:var(--sub);margin-bottom:16px;line-height:1.5;">
          Compare la tension de ton patron avec celle que tu as obtenue sur un échantillon.
        </p>
        <div class="form-grid">
          <div class="field">
            <label>Patron — mailles / 10cm</label>
            <input type="number" id="calc-tp-m" placeholder="ex: 20" step="0.5" oninput="Calculator.calcGauge()" />
          </div>
          <div class="field">
            <label>Patron — rangs / 10cm</label>
            <input type="number" id="calc-tp-r" placeholder="ex: 28" step="0.5" oninput="Calculator.calcGauge()" />
          </div>
          <div class="field">
            <label>Obtenu — mailles / 10cm</label>
            <input type="number" id="calc-tr-m" placeholder="ex: 22" step="0.5" oninput="Calculator.calcGauge()" />
          </div>
          <div class="field">
            <label>Obtenu — rangs / 10cm</label>
            <input type="number" id="calc-tr-r" placeholder="ex: 30" step="0.5" oninput="Calculator.calcGauge()" />
          </div>
        </div>
        <div id="calc-gauge-result" class="calc-result res-empty" style="margin-top:16px;">
          <span>👆</span><span>Remplis les champs ci-dessus pour voir le résultat.</span>
        </div>
      </div>

    </div>`;
  }

  function fillFromStock() {
    const sel = document.getElementById('calc-stock-sel');
    if (!sel.value) return;
    document.getElementById('calc-have').value = sel.value;
    calcQty();
  }

  function calcQty() {
    const have = parseFloat(document.getElementById('calc-have')?.value) || 0;
    const need = parseFloat(document.getElementById('calc-need')?.value) || 0;
    const res  = document.getElementById('calc-qty-result');
    const vis  = document.getElementById('calc-qty-visual');
    const bar  = document.getElementById('calc-qty-bar');

    if (!have && !need) {
      res.className = 'calc-result res-empty';
      res.innerHTML = '<span>👆</span><span>Remplis les champs ci-dessus.</span>';
      vis.style.display = 'none';
      return;
    }
    if (!need) {
      res.className = 'calc-result res-empty';
      res.innerHTML = `<span>ℹ️</span><span>Tu as <strong>${have}m</strong> disponibles.</span>`;
      vis.style.display = 'none';
      return;
    }

    vis.style.display = 'block';
    const pct = Math.min(100, Math.round((have / need) * 100));

    if (have >= need) {
      const surplus = have - need;
      const pctSurplus = Math.round((surplus / need) * 100);
      res.className = 'calc-result res-ok';
      res.innerHTML = `<span>✅</span><span>Tu as assez ! Surplus de <strong>${surplus}m</strong> (${pctSurplus}% de plus que nécessaire).</span>`;
      bar.className = 'cv-have';
      bar.style.width = '100%';
    } else {
      const missing = need - have;
      res.className = 'calc-result res-bad';
      res.innerHTML = `<span>❌</span><span>Il te manque <strong>${missing}m</strong>. Tu as ${pct}% de ce qu'il te faut.</span>`;
      bar.className = 'cv-need';
      bar.style.width = `${pct}%`;
    }
  }

  function calcGauge() {
    const tpm = parseFloat(document.getElementById('calc-tp-m')?.value);
    const tpr = parseFloat(document.getElementById('calc-tp-r')?.value);
    const trm = parseFloat(document.getElementById('calc-tr-m')?.value);
    const trr = parseFloat(document.getElementById('calc-tr-r')?.value);
    const res = document.getElementById('calc-gauge-result');

    if (!tpm || !trm) {
      res.className = 'calc-result res-empty';
      res.innerHTML = '<span>👆</span><span>Remplis au moins les mailles patron et obtenues.</span>';
      return;
    }

    const diffM = Math.round(((trm - tpm) / tpm) * 100);
    const diffR = tpr && trr ? Math.round(((trr - tpr) / tpr) * 100) : null;

    let lines = [];
    // Largeur
    if (Math.abs(diffM) < 2) {
      lines.push(`✅ Largeur parfaite ! (mailles dans la norme)`);
    } else if (trm > tpm) {
      lines.push(`📏 Ton tricot sera trop <strong>étroit</strong> d'environ ${Math.abs(diffM)}% — essaie des aiguilles plus grandes.`);
    } else {
      lines.push(`📏 Ton tricot sera trop <strong>large</strong> d'environ ${Math.abs(diffM)}% — essaie des aiguilles plus petites.`);
    }
    // Hauteur
    if (diffR !== null) {
      if (Math.abs(diffR) < 2) {
        lines.push(`✅ Hauteur parfaite !`);
      } else if (trr > tpr) {
        lines.push(`📐 Ton tricot sera trop <strong>court</strong> d'environ ${Math.abs(diffR)}%.`);
      } else {
        lines.push(`📐 Ton tricot sera trop <strong>long</strong> d'environ ${Math.abs(diffR)}%.`);
      }
    }

    const isOk = Math.abs(diffM) < 2 && (diffR === null || Math.abs(diffR) < 2);
    res.className = `calc-result ${isOk ? 'res-ok' : Math.abs(diffM) > 5 ? 'res-bad' : 'res-warn'}`;
    res.innerHTML = lines.map((l,i) => `<div>${i === 0 ? '' : ''} ${l}</div>`).join('');
  }

  return { render, fillFromStock, calcQty, calcGauge };
})();
