/* The room is the page. The collection index and long-form details appear only when requested. */
(() => {
  'use strict';
  const Museum = window.RaineyMuseum;
  const root = document;
  const room = root.querySelector('[data-gallery-shell]');
  const catalogue = root.querySelector('[data-catalogue]');
  const entries = Museum.readCatalogue(root);
  if (!room || !catalogue || !entries.length) return;
  const byId = new Map(entries.map(entry => [entry.id, entry]));
  const filters = [...root.querySelectorAll('[data-filter]')];
  const drawer = root.querySelector('[data-collection-drawer]');
  const indexButton = root.querySelector('[data-open-catalogue]');
  const closeIndex = root.querySelector('[data-index-close]');
  const details = Museum.createDetails(root);
  const currentButton = root.querySelector('[data-current-open]');
  let activeFilter = 'all', visibleEntries = entries, currentEntry = null;

  function updateSelection(entry) {
    currentEntry = entry;
    root.querySelector('[data-selected-title]').textContent = entry?.title || '暂无条目';
    root.querySelector('[data-selected-collection]').textContent = entry?.collection.label || '';
    currentButton.disabled = !entry;
  }
  const gallery = Museum.createGallery(room, updateSelection);
  function closeDrawer() { if (drawer.open) drawer.close(); }
  function filterCollection(group) {
    activeFilter = Museum.collections[group] ? group : 'all';
    visibleEntries = activeFilter === 'all' ? entries : entries.filter(entry => entry.group === activeFilter);
    filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === activeFilter)));
    catalogue.querySelectorAll('[data-catalogue-content] > section').forEach(section => { section.hidden = activeFilter !== 'all' && section.id !== activeFilter; });
    gallery.setCollection(visibleEntries);
  }
  function showEntry(entry, updateHash = true) {
    closeDrawer();
    if (!visibleEntries.some(item => item.id === entry.id)) filterCollection('all');
    gallery.setProgress(visibleEntries.findIndex(item => item.id === entry.id), true);
    details.open(entry);
    if (updateHash) history.replaceState(null, '', '#' + entry.id);
  }
  function showCatalogue() {
    details.close();
    if (!drawer.open) drawer.showModal();
    closeIndex.focus();
  }
  function applyHash() {
    let hash;
    try { hash = decodeURIComponent(location.hash.slice(1)); } catch { return; }
    if (byId.has(hash)) showEntry(byId.get(hash), false);
    else if (Museum.collections[hash]) {
      details.close();
      closeDrawer();
      filterCollection(hash);
    } else if (hash === 'catalogue') showCatalogue();
    else if (hash && catalogue.contains(root.getElementById(hash))) showCatalogue();
  }
  filters.forEach(button => button.addEventListener('click', () => {
    details.close();
    filterCollection(button.dataset.filter);
    closeDrawer();
    room.querySelector('[data-spiral-stage]').focus({ preventScroll: true });
    history.replaceState(null, '', activeFilter === 'all' ? location.pathname + location.search : '#' + activeFilter);
  }));
  indexButton.addEventListener('click', showCatalogue);
  closeIndex.addEventListener('click', closeDrawer);
  drawer.addEventListener('click', event => {
    if (event.target !== drawer) return;
    const rect = drawer.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) closeDrawer();
  });
  currentButton.addEventListener('click', () => { if (currentEntry) showEntry(currentEntry); });
  room.querySelector('[data-spiral-stage]').addEventListener('keydown', event => {
    if (event.key === 'Enter' && event.target.hasAttribute('data-spiral-stage') && currentEntry) { event.preventDefault(); showEntry(currentEntry); }
  });
  root.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !(event.target instanceof Element)) return;
    const opener = event.target.closest('[data-open-exhibit]');
    if (opener && byId.has(opener.dataset.openExhibit)) {
      event.preventDefault();
      showEntry(byId.get(opener.dataset.openExhibit));
      return;
    }
    const anchor = event.target.closest('a[href^="#"]');
    if (!anchor) return;
    let hash;
    try { hash = decodeURIComponent(anchor.hash.slice(1)); } catch { return; }
    if (byId.has(hash)) { event.preventDefault(); showEntry(byId.get(hash)); }
    else if (Museum.collections[hash]) { event.preventDefault(); history.replaceState(null, '', anchor.hash); applyHash(); }
    else if (hash === 'catalogue') { event.preventDefault(); history.replaceState(null, '', '#catalogue'); showCatalogue(); }
    else if (hash === 'main') { event.preventDefault(); closeDrawer(); details.close(); room.querySelector('[data-spiral-stage]').focus({ preventScroll: true }); }
  });

  // Move the original nodes, preserving their IDs and the single source of content.
  root.querySelector('[data-index-content]').append(catalogue);
  catalogue.open = true;
  room.hidden = false;
  filterCollection('all');
  document.body.classList.add('is-immersive');
  indexButton.hidden = false;
  window.addEventListener('hashchange', applyHash);
  if (document.readyState === 'complete') applyHash();
  else window.addEventListener('load', applyHash, { once: true });
})();
