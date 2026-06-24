/* ═══════════════════════════════════════════════════════════
   UI — Shared utilities
═══════════════════════════════════════════════════════════ */
const UI = (function () {

  /* ── HTML escape ── */
  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ── Dark mode ── */
  function initDark() {
    const dark = localStorage.getItem('pelotte-dark') === 'true';
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.getElementById('dark-icon').textContent = dark ? '☀️' : '🌙';
  }
  function toggleDark() {
    const isDark = document.documentElement.dataset.theme === 'dark';
    document.documentElement.dataset.theme = isDark ? 'light' : 'dark';
    document.getElementById('dark-icon').textContent = isDark ? '🌙' : '☀️';
    localStorage.setItem('pelotte-dark', String(!isDark));
  }

  /* ── Modals ── */
  function openModal(id) {
    document.getElementById(id).classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeModal(id) {
    document.getElementById(id).classList.remove('open');
    document.body.style.overflow = '';
  }
  function overlayClick(e, id) {
    if (e.target === document.getElementById(id)) closeModal(id);
  }

  /* ── Toast ── */
  let toastTimer;
  function toast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  /* ── Badge popup ── */
  let badgeTimer;
  function badgePopup(badge) {
    const el = document.getElementById('badge-popup');
    el.innerHTML = `
      <div class="badge-pop-icon">${badge.icon}</div>
      <div>
        <strong>Nouveau badge !</strong><br>
        ${esc(badge.name)}<br>
        <small>${esc(badge.desc)}</small>
      </div>`;
    el.classList.add('show');
    clearTimeout(badgeTimer);
    badgeTimer = setTimeout(() => el.classList.remove('show'), 4200);
  }

  /* ── Lightbox ── */
  function openLightbox(src) {
    document.getElementById('lightbox-img').src = src;
    document.getElementById('lightbox').classList.add('open');
  }
  function closeLightbox() {
    document.getElementById('lightbox').classList.remove('open');
  }

  /* ── Image resize (canvas → base64 JPEG) ── */
  function resizeImg(file, cb) {
    const reader = new FileReader();
    reader.onload = e => {
      const img = new Image();
      img.onload = () => {
        const MAX = 900, Q = 0.78;
        const canvas = document.createElement('canvas');
        let { width: w, height: h } = img;
        if (w > MAX || h > MAX) {
          if (w > h) { h = Math.round(h * MAX / w); w = MAX; }
          else       { w = Math.round(w * MAX / h); h = MAX; }
        }
        canvas.width = w; canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        cb(canvas.toDataURL('image/jpeg', Q));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  function previewSingle(input, previewId) {
    const file = input.files[0];
    if (!file) return;
    resizeImg(file, dataUrl => {
      const el = document.getElementById(previewId);
      el.src = dataUrl;
      el.style.display = 'block';
    });
    input.value = '';
  }

  /* ── Color helpers ── */
  function hexToRgb(hex) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return [r, g, b];
  }
  function lighten(hex, amount = 70) {
    try {
      const [r, g, b] = hexToRgb(hex);
      return `rgb(${Math.min(255,r+amount)},${Math.min(255,g+amount)},${Math.min(255,b+amount)})`;
    } catch (_) { return hex; }
  }
  function colorStrip(hex) {
    return `linear-gradient(90deg, ${hex}, ${lighten(hex, 60)})`;
  }

  /* ── Date helpers ── */
  function daysUntil(dateStr) {
    if (!dateStr) return null;
    const d = new Date(dateStr); const now = new Date();
    now.setHours(0, 0, 0, 0); d.setHours(0, 0, 0, 0);
    return Math.round((d - now) / 86400000);
  }
  function fmtDate(dateStr) {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  /* ── SVG donut chart ── */
  function donutChart(segments, size = 110) {
    const total = segments.reduce((a, s) => a + s.value, 0);
    if (!total) return `<div style="width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;color:var(--muted)">–</div>`;
    const r = 42, cx = 60, cy = 60;
    const circ = 2 * Math.PI * r;
    let cum = 0;
    const arcs = segments.map(seg => {
      const pct = seg.value / total;
      const dash = (pct * circ).toFixed(2);
      const offset = (circ - cum * circ).toFixed(2);
      const arc = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${seg.color}"
        stroke-width="18" stroke-dasharray="${dash} ${circ.toFixed(2)}"
        stroke-dashoffset="${offset}" transform="rotate(-90 ${cx} ${cy})" />`;
      cum += pct;
      return arc;
    });
    return `<svg viewBox="0 0 120 120" width="${size}" height="${size}">
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--bg2)" stroke-width="18"/>
      ${arcs.join('')}
    </svg>`;
  }

  return {
    esc, initDark, toggleDark,
    openModal, closeModal, overlayClick,
    toast, badgePopup,
    openLightbox, closeLightbox,
    resizeImg, previewSingle,
    lighten, colorStrip,
    daysUntil, fmtDate,
    donutChart
  };
})();
