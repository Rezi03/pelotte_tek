/* ═══════════════════════════════════════════════════════════
   PROJECTS
═══════════════════════════════════════════════════════════ */
const Projects = (function () {

  let galleryMode    = false;
  let pendingImgs    = [];
  let pendingLinked  = [];

  /* ── RENDER ── */
  function render() {
    const el     = document.getElementById('proj-grid');
    if (!el) return;
    const filter = document.getElementById('proj-filter')?.value || '';
    const sort   = document.getElementById('proj-sort')?.value   || 'date';

    let list = DB.data.projects.filter(p => !filter || p.status === filter);
    list = sortProjects(list, sort);

    const btn = document.getElementById('proj-view-toggle');
    if (btn) btn.textContent = galleryMode ? '☰' : '⊞';
    el.className = galleryMode ? 'cards gallery' : 'cards';

    if (!list.length) {
      el.innerHTML = `<div class="empty">
        <span class="e-emoji">🪡</span>
        <p>${DB.data.projects.length ? 'Aucun projet ici.' : 'Aucun projet — lance-toi !'}</p>
      </div>`;
      return;
    }
    el.innerHTML = list.map(p => galleryMode ? galleryCardHTML(p) : cardHTML(p)).join('');
  }

  function sortProjects(list, sort) {
    return [...list].sort((a, b) => {
      if (sort === 'name')     return (a.name || '').localeCompare(b.name || '', 'fr');
      if (sort === 'progress') return (b.progress || 0) - (a.progress || 0);
      if (sort === 'deadline') {
        const da = a.deadline ? new Date(a.deadline) : new Date('9999');
        const db = b.deadline ? new Date(b.deadline) : new Date('9999');
        return da - db;
      }
      return (b.addedAt || 0) - (a.addedAt || 0);
    });
  }

  function cardHTML(p) {
    const { cls, label } = statusInfo(p.status);
    const prog  = parseInt(p.progress) || 0;
    const thumb = p.imgs && p.imgs[0];
    const dlWarn = deadlineBadge(p);

    const linkedDots = (p.linkedYarns || []).map(id => {
      const s = DB.data.stock.find(x => x.id === id);
      return s ? `<span class="cdot" style="background:${s.color || '#ccc'}" title="${UI.esc(s.name)}"></span>` : '';
    }).filter(Boolean).join('');

    const extraImgs = (p.imgs || []).slice(1).map(img =>
      `<img src="${img}" onclick="UI.openLightbox('${img}')" loading="lazy">`
    ).join('');

    return `<div class="card">
      <div class="card-img-wrap">
        ${thumb
          ? `<img src="${thumb}" alt="${UI.esc(p.name)}" onclick="UI.openLightbox('${thumb}')" loading="lazy">`
          : `<div class="card-img-ph">🪡</div>`}
        <span class="status-badge ${cls}">${label}</span>
        ${p.isGift ? `<span class="status-badge" style="left:10px;right:auto;background:#fce7f3;color:#9d174d">🎁${p.giftFor ? ` Pour ${UI.esc(p.giftFor)}` : ' Cadeau'}</span>` : ''}
      </div>
      <div class="card-body">
        <div class="card-name">${UI.esc(p.name)}</div>
        ${(p.type || p.needle) ? `<div class="card-sub">${UI.esc(p.type || '')}${p.needle ? ` · ${UI.esc(p.needle)}` : ''}</div>` : ''}

        ${p.status === 'en cours' ? `
          <div class="prog-bar"><div class="prog-fill" style="width:${prog}%"></div></div>
          <div style="font-size:.72rem;color:var(--sub);font-weight:700;">${prog}% terminé</div>
        ` : ''}

        ${linkedDots ? `<div class="linked-dots">${linkedDots}</div>` : ''}
        ${dlWarn}

        ${p.pattern ? `<div class="card-meta">📋 ${UI.esc(p.pattern)}</div>` : ''}
        ${(p.tensionP && p.tensionR) ? `<div class="card-meta" style="font-size:.7rem;">🧷 Patron: ${UI.esc(p.tensionP)} → Réel: ${UI.esc(p.tensionR)}</div>` : ''}
        ${p.start ? `<div class="card-meta">📅 ${UI.fmtDate(p.start)}${p.end ? ` → ${UI.fmtDate(p.end)}` : ''}</div>` : ''}
        ${p.notes ? `<div class="card-notes">${UI.esc(p.notes)}</div>` : ''}

        ${extraImgs ? `<div class="img-mini-grid">${extraImgs}</div>` : ''}

        <div class="card-actions" style="margin-top:auto;padding-top:8px;">
          <button class="btn btn-ghost btn-sm" onclick="Projects.openEdit('${p.id}')">✏️</button>
          <button class="btn btn-danger btn-sm" onclick="Projects.del('${p.id}')">🗑️</button>
        </div>
      </div>
    </div>`;
  }

  function galleryCardHTML(p) {
    const { cls, label } = statusInfo(p.status);
    const thumb = p.imgs && p.imgs[0];
    return `<div class="card" onclick="Projects.openEdit('${p.id}')">
      ${thumb
        ? `<img class="gallery-fill" src="${thumb}" alt="${UI.esc(p.name)}" loading="lazy">`
        : `<div class="gallery-ph">🪡</div>`}
      <span class="status-badge ${cls}">${label}</span>
      <div class="gallery-overlay">${UI.esc(p.name)}</div>
    </div>`;
  }

  function statusInfo(status) {
    const map = {
      'idée':      { cls: 'sb-idea', label: '💡 Idée' },
      'en cours':  { cls: 'sb-wip',  label: '🔵 En cours' },
      'terminé':   { cls: 'sb-done', label: '✅ Terminé' },
      'abandonné': { cls: 'sb-drop', label: '❌ Abandonné' }
    };
    return map[status] || { cls: '', label: status };
  }

  function deadlineBadge(p) {
    if (!p.deadline || p.status === 'terminé' || p.status === 'abandonné') return '';
    const days = UI.daysUntil(p.deadline);
    if (days === null) return '';
    if (days < 0)  return `<span class="dl-warn dl-over">🚨 Dépassé de ${Math.abs(days)} jour(s)</span>`;
    if (days <= 3) return `<span class="dl-warn dl-urgent">⏰ Dans ${days} jour(s) !</span>`;
    if (days <= 7) return `<span class="dl-warn dl-soon">⚠️ Dans ${days} jours</span>`;
    return `<span class="dl-warn dl-ok">🎯 Dans ${days} jours</span>`;
  }

  /* ── GALLERY TOGGLE ── */
  function toggleView() {
    galleryMode = !galleryMode;
    render();
  }

  /* ── GIFT FIELD TOGGLE ── */
  function onGiftChange() {
    const checked = document.getElementById('pe-gift')?.checked;
    const input   = document.getElementById('pe-gift-for');
    if (input) input.style.display = checked ? 'block' : 'none';
  }

  /* ── STATUS CHANGE HANDLER ── */
  function onStatusChange() {
    const status = document.getElementById('pe-status')?.value;
    if (status === 'terminé') {
      document.getElementById('pe-progress').value = '100';
      if (!document.getElementById('pe-end').value) {
        document.getElementById('pe-end').value = new Date().toISOString().slice(0, 10);
      }
    }
  }

  /* ── LINKED YARNS ── */
  function renderLinkedChips() {
    const el = document.getElementById('linked-yarn-chips');
    if (!el) return;
    const stock = DB.data.stock;
    if (!stock.length) {
      el.innerHTML = '<span style="color:var(--muted);font-size:.82rem;">Aucune pelote en stock.</span>';
      return;
    }
    el.innerHTML = stock.map(s => {
      const sel = pendingLinked.includes(s.id);
      return `<div class="yarn-chip ${sel ? 'selected' : ''}" onclick="Projects._toggleLinked('${s.id}')">
        <span class="cdot" style="background:${s.color || '#ccc'}"></span>
        ${UI.esc(s.name)}${s.colorname ? ` · ${UI.esc(s.colorname)}` : ''}
        <small style="opacity:.7">(${s.qty}🧶)</small>
      </div>`;
    }).join('');
  }

  function _toggleLinked(id) {
    const idx = pendingLinked.indexOf(id);
    if (idx >= 0) pendingLinked.splice(idx, 1);
    else pendingLinked.push(id);
    renderLinkedChips();
  }

  /* ── IMAGES ── */
  function addImgs(input) {
    Array.from(input.files).forEach(file => {
      UI.resizeImg(file, dataUrl => {
        pendingImgs.push(dataUrl);
        renderImgPreviews();
      });
    });
    input.value = '';
  }

  function renderImgPreviews() {
    const el = document.getElementById('pe-imgs-preview');
    if (!el) return;
    el.innerHTML = pendingImgs.map((img, i) => `
      <div class="prev-wrap">
        <img src="${img}" onclick="UI.openLightbox('${img}')" />
        <button class="prev-rm" onclick="Projects._removeImg(${i})">✕</button>
      </div>`).join('');
  }

  function _removeImg(idx) {
    pendingImgs.splice(idx, 1);
    renderImgPreviews();
  }

  /* ── ADD / EDIT ── */
  function openAdd() {
    _reset();
    document.getElementById('modal-proj-title').textContent = '🪡 Nouveau projet';
    renderLinkedChips();
    UI.openModal('modal-proj');
  }

  function openEdit(id) {
    const p = DB.data.projects.find(x => x.id === id);
    if (!p) return;
    _reset();
    document.getElementById('modal-proj-title').textContent = '✏️ Modifier le projet';
    document.getElementById('pe-id').value       = p.id;
    document.getElementById('pe-name').value     = p.name || '';
    document.getElementById('pe-type').value     = p.type || 'Tricot';
    document.getElementById('pe-status').value   = p.status || 'en cours';
    document.getElementById('pe-progress').value = p.progress || 0;
    document.getElementById('pe-start').value    = p.start || '';
    document.getElementById('pe-end').value      = p.end || '';
    document.getElementById('pe-deadline').value = p.deadline || '';
    document.getElementById('pe-gift').checked   = !!p.isGift;
    const gfi = document.getElementById('pe-gift-for');
    if (gfi) { gfi.value = p.giftFor || ''; gfi.style.display = p.isGift ? 'block' : 'none'; }
    document.getElementById('pe-pattern').value  = p.pattern || '';
    document.getElementById('pe-needle').value   = p.needle || '';
    document.getElementById('pe-tension-p').value= p.tensionP || '';
    document.getElementById('pe-tension-r').value= p.tensionR || '';
    document.getElementById('pe-yarn').value     = p.yarn || '';
    document.getElementById('pe-notes').value    = p.notes || '';
    pendingLinked = [...(p.linkedYarns || [])];
    pendingImgs   = [...(p.imgs || [])];
    renderLinkedChips();
    renderImgPreviews();
    UI.openModal('modal-proj');
  }

  function _reset() {
    ['pe-id','pe-name','pe-start','pe-end','pe-deadline',
     'pe-pattern','pe-needle','pe-tension-p','pe-tension-r','pe-yarn','pe-notes'].forEach(id => {
      document.getElementById(id).value = '';
    });
    document.getElementById('pe-type').value     = 'Tricot';
    document.getElementById('pe-status').value   = 'en cours';
    document.getElementById('pe-progress').value = '0';
    document.getElementById('pe-gift').checked   = false;
    const gfi = document.getElementById('pe-gift-for');
    if (gfi) { gfi.value = ''; gfi.style.display = 'none'; }
    pendingLinked = [];
    pendingImgs   = [];
  }

  function save() {
    const name = document.getElementById('pe-name').value.trim();
    if (!name) { alert('Le nom est obligatoire !'); return; }

    const id  = document.getElementById('pe-id').value || DB.uid();
    const old = DB.data.projects.find(x => x.id === id);

    const entry = {
      id, name,
      addedAt:    old ? old.addedAt : Date.now(),
      type:       document.getElementById('pe-type').value,
      status:     document.getElementById('pe-status').value,
      progress:   parseInt(document.getElementById('pe-progress').value) || 0,
      start:      document.getElementById('pe-start').value,
      end:        document.getElementById('pe-end').value,
      deadline:   document.getElementById('pe-deadline').value,
      isGift:     document.getElementById('pe-gift').checked,
      giftFor:    document.getElementById('pe-gift-for').value.trim(),
      pattern:    document.getElementById('pe-pattern').value.trim(),
      needle:     document.getElementById('pe-needle').value.trim(),
      tensionP:   document.getElementById('pe-tension-p').value.trim(),
      tensionR:   document.getElementById('pe-tension-r').value.trim(),
      yarn:       document.getElementById('pe-yarn').value.trim(),
      notes:      document.getElementById('pe-notes').value.trim(),
      linkedYarns: [...pendingLinked],
      imgs:        [...pendingImgs]
    };

    // Offer to deduct linked yarns from stock when completing
    const wasWip = old && old.status === 'en cours';
    const nowDone = entry.status === 'terminé';
    if (wasWip && nowDone && entry.linkedYarns.length) {
      if (confirm('Déduire les pelotes liées du stock ?')) {
        entry.linkedYarns.forEach(lid => {
          const s = DB.data.stock.find(x => x.id === lid);
          if (s && s.qty > 0) s.qty--;
        });
      }
    }

    const idx = DB.data.projects.findIndex(x => x.id === id);
    if (idx >= 0) DB.data.projects[idx] = entry;
    else DB.data.projects.push(entry);

    DB.save();
    UI.closeModal('modal-proj');
    Badges.check();
    App.renderAll();
    UI.toast(idx >= 0 ? '✅ Projet modifié !' : '🪡 Projet créé !');
  }

  function del(id) {
    if (!confirm('Supprimer ce projet ?')) return;
    DB.data.projects = DB.data.projects.filter(x => x.id !== id);
    DB.save();
    App.renderAll();
    UI.toast('🗑️ Projet supprimé.');
  }

  return {
    render, toggleView, onStatusChange, onGiftChange,
    openAdd, openEdit, save, del,
    addImgs, _toggleLinked, _removeImg,
    deadlineBadge
  };
})();
