/* ═══════════════════════════════════════════════════════════
   WISHLIST
═══════════════════════════════════════════════════════════ */
const Wishlist = (function () {

  function render() {
    const el     = document.getElementById('wish-grid');
    if (!el) return;
    const filter = document.getElementById('wish-filter')?.value || '';

    let list = DB.data.wishlist.filter(w => {
      if (filter === 'bought') return  w.bought;
      if (filter)              return !w.bought && w.prio === filter;
      return true;
    });

    if (!list.length) {
      el.innerHTML = `<div class="empty">
        <span class="e-emoji">💜</span>
        <p>${DB.data.wishlist.length ? 'Aucun résultat pour ce filtre.' : 'Ta wishlist est vide — ajoute tes envies !'}</p>
      </div>`;
      return;
    }
    el.innerHTML = list.map(cardHTML).join('');
  }

  function cardHTML(w) {
    const prioClass = { haute: 'tag-ph', moyenne: 'tag-pm', basse: 'tag-pl' }[w.prio] || '';
    const prioLabel = { haute: '⬆️ Haute', moyenne: '➡️ Moyenne', basse: '⬇️ Basse' }[w.prio] || w.prio;
    const strip = UI.colorStrip(w.color || '#a78bfa');

    return `<div class="card">
      <div class="c-strip" style="background:${strip}"></div>
      ${w.bought ? '<span class="bought-badge">✅ Achetée</span>' : ''}
      <div class="card-img-ph" style="background:${w.color || '#a78bfa'}20;font-size:2.8rem;">💜</div>
      <div class="card-body">
        <div class="card-name-row">
          <span class="cdot" style="background:${w.color || '#a78bfa'}"></span>
          <span class="card-name">${UI.esc(w.name)}</span>
        </div>
        ${(w.brand || w.colorname) ? `<div class="card-sub">${UI.esc(w.brand || '')}${w.colorname ? ` · ${UI.esc(w.colorname)}` : ''}</div>` : ''}
        <div class="tags">
          <span class="tag ${prioClass}">${prioLabel}</span>
          ${w.price ? `<span class="tag tag-qty">≈ ${w.price}€</span>` : ''}
        </div>
        ${w.notes ? `<div class="card-notes">${UI.esc(w.notes)}</div>` : ''}
        ${w.link  ? `<a href="${UI.esc(w.link)}" target="_blank" rel="noopener" style="font-size:.78rem;color:var(--secondary);font-weight:700;display:block;margin-top:2px;">🔗 Voir en boutique</a>` : ''}
        <div class="card-actions" style="margin-top:auto;padding-top:8px;">
          ${!w.bought ? `<button class="btn btn-success btn-sm" onclick="Wishlist.markBought('${w.id}')">✅ Acheté !</button>` : ''}
          <button class="btn btn-ghost btn-sm" onclick="Wishlist.openEdit('${w.id}')">✏️</button>
          <button class="btn btn-danger btn-sm" onclick="Wishlist.del('${w.id}')">🗑️</button>
        </div>
      </div>
    </div>`;
  }

  /* ── ADD / EDIT ── */
  function openAdd() {
    _reset();
    document.getElementById('modal-wish-title').textContent = '💜 Ajouter un désir';
    UI.openModal('modal-wish');
  }

  function openEdit(id) {
    const w = DB.data.wishlist.find(x => x.id === id);
    if (!w) return;
    _reset();
    document.getElementById('modal-wish-title').textContent = '✏️ Modifier';
    document.getElementById('we-id').value        = w.id;
    document.getElementById('we-name').value      = w.name || '';
    document.getElementById('we-brand').value     = w.brand || '';
    document.getElementById('we-colorname').value = w.colorname || '';
    document.getElementById('we-color').value     = w.color || '#a78bfa';
    document.getElementById('we-price').value     = w.price || '';
    document.getElementById('we-prio').value      = w.prio || 'moyenne';
    document.getElementById('we-link').value      = w.link || '';
    document.getElementById('we-notes').value     = w.notes || '';
    UI.openModal('modal-wish');
  }

  function _reset() {
    ['we-id','we-name','we-brand','we-colorname','we-price','we-link','we-notes'].forEach(id => {
      document.getElementById(id).value = '';
    });
    document.getElementById('we-color').value = '#a78bfa';
    document.getElementById('we-prio').value  = 'moyenne';
  }

  function save() {
    const name = document.getElementById('we-name').value.trim();
    if (!name) { alert('Le nom est obligatoire !'); return; }

    const id  = document.getElementById('we-id').value || DB.uid();
    const old = DB.data.wishlist.find(x => x.id === id);

    const entry = {
      id, name,
      brand:     document.getElementById('we-brand').value.trim(),
      colorname: document.getElementById('we-colorname').value.trim(),
      color:     document.getElementById('we-color').value,
      price:     document.getElementById('we-price').value,
      prio:      document.getElementById('we-prio').value,
      link:      document.getElementById('we-link').value.trim(),
      notes:     document.getElementById('we-notes').value.trim(),
      bought:    old ? old.bought : false,
      addedAt:   old ? old.addedAt : Date.now()
    };

    const idx = DB.data.wishlist.findIndex(x => x.id === id);
    if (idx >= 0) DB.data.wishlist[idx] = entry;
    else DB.data.wishlist.push(entry);

    DB.save();
    UI.closeModal('modal-wish');
    Badges.check();
    App.renderAll();
    UI.toast(idx >= 0 ? '✅ Modifié !' : '💜 Ajouté à la wishlist !');
  }

  function markBought(id) {
    const w = DB.data.wishlist.find(x => x.id === id);
    if (!w) return;
    w.bought = true;
    if (confirm('Ajouter automatiquement au stock ?')) {
      DB.data.stock.push({
        id: DB.uid(), name: w.name,
        brand: w.brand || '', colorname: w.colorname || '',
        color: w.color || '#a78bfa',
        mat: '', weight: '', qty: 1, meters: 0,
        price: w.price || '', shop: '', notes: '', img: '',
        addedAt: Date.now()
      });
      UI.toast('✅ Marquée comme achetée et ajoutée au stock !');
    } else {
      UI.toast('✅ Marquée comme achetée !');
    }
    DB.save();
    Badges.check();
    App.renderAll();
  }

  function del(id) {
    if (!confirm('Supprimer ce désir ?')) return;
    DB.data.wishlist = DB.data.wishlist.filter(x => x.id !== id);
    DB.save();
    App.renderAll();
    UI.toast('🗑️ Supprimé.');
  }

  return { render, openAdd, openEdit, save, markBought, del };
})();
