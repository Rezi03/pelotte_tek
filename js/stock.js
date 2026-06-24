/* ═══════════════════════════════════════════════════════════
   STOCK — Yarn inventory
═══════════════════════════════════════════════════════════ */
const Stock = (function () {

  /* ── RENDER ── */
  function render() {
    const el = document.getElementById('stock-grid');
    if (!el) return;

    const search  = (document.getElementById('stock-search')?.value || '').toLowerCase();
    const mat     = document.getElementById('stock-filter-mat')?.value  || '';
    const weight  = document.getElementById('stock-filter-weight')?.value || '';
    const sort    = document.getElementById('stock-sort')?.value || 'date';

    let list = DB.data.stock.filter(s => {
      if (mat    && s.mat    !== mat)    return false;
      if (weight && s.weight !== weight) return false;
      if (search) {
        const hay = `${s.name} ${s.brand} ${s.colorname} ${s.mat} ${s.notes}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    list = sortStock(list, sort);

    if (!list.length) {
      el.innerHTML = `<div class="empty">
        <span class="e-emoji">🎀</span>
        <p>${DB.data.stock.length ? 'Aucune pelote ne correspond.' : 'Aucune pelote en stock — commence par en ajouter !'}</p>
      </div>`;
      return;
    }
    el.innerHTML = list.map(cardHTML).join('');
  }

  function sortStock(list, sort) {
    return [...list].sort((a, b) => {
      if (sort === 'name')     return (a.name || '').localeCompare(b.name || '', 'fr');
      if (sort === 'qty-desc') return (b.qty || 0) - (a.qty || 0);
      if (sort === 'qty-asc')  return (a.qty || 0) - (b.qty || 0);
      return (b.addedAt || 0) - (a.addedAt || 0); // date (default)
    });
  }

  function cardHTML(s) {
    const totalM = s.meters && s.qty ? s.qty * s.meters : null;
    const strip  = UI.colorStrip(s.color || '#e9d5ff');
    return `<div class="card">
      <div class="c-strip" style="background:${strip}"></div>
      <div class="card-img-wrap">
        ${s.img
          ? `<img src="${s.img}" alt="${UI.esc(s.name)}" loading="lazy" onclick="UI.openLightbox('${s.img}')">`
          : `<div class="card-img-ph">🧶</div>`}
      </div>
      <div class="card-body">
        <div class="card-name-row">
          <span class="cdot" style="background:${s.color || '#e9d5ff'}"></span>
          <span class="card-name">${UI.esc(s.name)}</span>
        </div>
        ${(s.brand || s.colorname) ? `<div class="card-sub">${UI.esc(s.brand || '')}${s.colorname ? ` · ${UI.esc(s.colorname)}` : ''}</div>` : ''}
        <div class="tags">
          ${s.mat    ? `<span class="tag tag-mat">${UI.esc(s.mat)}</span>` : ''}
          ${s.weight ? `<span class="tag tag-weight">${UI.esc(s.weight)}</span>` : ''}
          ${totalM   ? `<span class="tag tag-meters">≈ ${totalM}m</span>` : ''}
        </div>
        ${(s.price || s.shop) ? `<div class="card-meta">${s.price ? `💶 ${s.price}€` : ''}${s.price && s.shop ? ' · ' : ''}${s.shop ? UI.esc(s.shop) : ''}</div>` : ''}
        ${s.notes ? `<div class="card-notes">${UI.esc(s.notes)}</div>` : ''}
        <div class="card-footer">
          <div class="qty-ctrl">
            <button onclick="Stock.changeQty('${s.id}',-1)" aria-label="Retirer une pelote">−</button>
            <span class="qty-num">${s.qty || 0} 🧶</span>
            <button onclick="Stock.changeQty('${s.id}',1)" aria-label="Ajouter une pelote">+</button>
          </div>
          <div class="card-actions">
            <button class="btn btn-ghost btn-sm" onclick="Stock.openEdit('${s.id}')">✏️</button>
            <button class="btn btn-danger btn-sm" onclick="Stock.del('${s.id}')">🗑️</button>
          </div>
        </div>
      </div>
    </div>`;
  }

  /* ── ADD / EDIT ── */
  function openAdd() {
    _reset();
    document.getElementById('modal-stock-title').textContent = '🎀 Nouvelle pelote';
    UI.openModal('modal-stock');
  }

  function openEdit(id) {
    const s = DB.data.stock.find(x => x.id === id);
    if (!s) return;
    _reset();
    document.getElementById('modal-stock-title').textContent = '✏️ Modifier la pelote';
    document.getElementById('se-id').value           = s.id;
    document.getElementById('se-name').value         = s.name || '';
    document.getElementById('se-brand').value        = s.brand || '';
    document.getElementById('se-colorname').value    = s.colorname || '';
    document.getElementById('se-color').value        = s.color || '#f472b6';
    document.getElementById('se-mat').value          = s.mat || '';
    document.getElementById('se-weight').value       = s.weight || '';
    document.getElementById('se-qty').value          = s.qty ?? 1;
    document.getElementById('se-meters').value       = s.meters || '';
    document.getElementById('se-price').value        = s.price || '';
    document.getElementById('se-shop').value         = s.shop || '';
    document.getElementById('se-notes').value        = s.notes || '';
    if (s.img) {
      const p = document.getElementById('se-img-preview');
      p.src = s.img; p.style.display = 'block';
    }
    UI.openModal('modal-stock');
  }

  function _reset() {
    document.getElementById('se-id').value           = '';
    document.getElementById('se-name').value         = '';
    document.getElementById('se-brand').value        = '';
    document.getElementById('se-colorname').value    = '';
    document.getElementById('se-color').value        = '#f472b6';
    document.getElementById('se-mat').value          = '';
    document.getElementById('se-weight').value       = '';
    document.getElementById('se-qty').value          = '1';
    document.getElementById('se-meters').value       = '';
    document.getElementById('se-price').value        = '';
    document.getElementById('se-shop').value         = '';
    document.getElementById('se-notes').value        = '';
    const p = document.getElementById('se-img-preview');
    p.style.display = 'none'; p.src = '';
  }

  function save() {
    const name = document.getElementById('se-name').value.trim();
    if (!name) { alert('Le nom est obligatoire !'); return; }

    const id   = document.getElementById('se-id').value || DB.uid();
    const prev = document.getElementById('se-img-preview');
    const img  = prev.style.display !== 'none' ? prev.src : '';

    const entry = {
      id, name, addedAt: Date.now(),
      brand:     document.getElementById('se-brand').value.trim(),
      colorname: document.getElementById('se-colorname').value.trim(),
      color:     document.getElementById('se-color').value,
      mat:       document.getElementById('se-mat').value,
      weight:    document.getElementById('se-weight').value,
      qty:       parseInt(document.getElementById('se-qty').value) || 0,
      meters:    parseInt(document.getElementById('se-meters').value) || 0,
      price:     document.getElementById('se-price').value,
      shop:      document.getElementById('se-shop').value.trim(),
      notes:     document.getElementById('se-notes').value.trim(),
      img
    };

    const idx = DB.data.stock.findIndex(x => x.id === id);
    if (idx >= 0) { entry.addedAt = DB.data.stock[idx].addedAt; DB.data.stock[idx] = entry; }
    else DB.data.stock.push(entry);

    DB.save();
    UI.closeModal('modal-stock');
    Badges.check();
    App.renderAll();
    UI.toast(idx >= 0 ? '✅ Pelote modifiée !' : '🎀 Pelote ajoutée au stock !');
  }

  function del(id) {
    if (!confirm('Supprimer cette pelote ?')) return;
    DB.data.stock = DB.data.stock.filter(x => x.id !== id);
    // remove from project linked yarns
    DB.data.projects.forEach(p => {
      p.linkedYarns = (p.linkedYarns || []).filter(lid => lid !== id);
    });
    DB.save();
    App.renderAll();
    UI.toast('🗑️ Pelote supprimée.');
  }

  function changeQty(id, delta) {
    const s = DB.data.stock.find(x => x.id === id);
    if (!s) return;
    s.qty = Math.max(0, (s.qty || 0) + delta);
    DB.save();
    Badges.check();
    App.renderAll();
  }

  return { render, openAdd, openEdit, save, del, changeQty, cardHTML };
})();
