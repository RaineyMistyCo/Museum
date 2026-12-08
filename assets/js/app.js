/* Connect catalogue, gallery and detail view; the static catalogue remains the content source. */
(() => {
  'use strict';
  const Museum = window.RaineyMuseum;
  const root = document;
  const shell = root.querySelector('[data-gallery-shell]');
  const catalogue = root.querySelector('[data-catalogue]');
  const entries = Museum.readCatalogue(root);
  if (!shell || !catalogue || !entries.length) return;
  const byId = new Map(entries.map(entry => [entry.id, entry]));
  const filters = [...root.querySelectorAll('[data-filter]')];
  const details = Museum.createDetails(root);
  const selectedOpen = root.querySelector('[data-selected-open]');
  const selectedSource = root.querySelector('[data-selected-source]');
  let activeFilter = 'all', visibleEntries = entries, currentEntry = null;

  function updateSelection(entry) {
    currentEntry = entry;
    root.querySelector('[data-selected-title]').textContent = entry?.title || '暂无条目';
    root.querySelector('[data-selected-collection]').textContent = entry?.collection.label || '';
    root.querySelector('[data-selected-category]').textContent = entry?.category || '—';
    root.querySelector('[data-selected-date]').textContent = entry?.date || '—';
    root.querySelector('[data-selected-status]').textContent = entry?.status || '—';
    root.querySelector('[data-selected-note]').textContent = entry ? (entry.description || (entry.slot ? '馆藏分区 · 作品待收录' : '详细资料待补充。')) : '';
    selectedOpen.disabled = !entry;
    selectedSource.hidden = !entry?.source;
    if (entry?.source) { selectedSource.href = entry.source.href; selectedSource.textContent = entry.source.label; }
    else selectedSource.removeAttribute('href');
  }
  const gallery = Museum.createGallery(shell, updateSelection);
  function filterCollection(group, index = 0) {
    activeFilter = Museum.collections[group] ? group : 'all';
    visibleEntries = activeFilter === 'all' ? entries : entries.filter(entry => entry.group === activeFilter);
    filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === activeFilter)));
    root.querySelector('[data-collection-total]').textContent = `${visibleEntries.length} 个馆藏条目`;
    gallery.setCollection(visibleEntries, index);
  }
  function showEntry(entry, updateHash = true) {
    if (!visibleEntries.some(item => item.id === entry.id)) filterCollection('all');
    gallery.setProgress(visibleEntries.findIndex(item => item.id === entry.id), true);
    details.open(entry);
    if (updateHash) history.replaceState(null, '', '#' + entry.id);
  }
  function showCatalogue() {
    details.close();
    catalogue.open = true;
    catalogue.scrollIntoView({ block: 'start', behavior: 'instant' });
  }
  function applyHash() {
    let hash;
    try { hash = decodeURIComponent(location.hash.slice(1)); } catch { return; }
    if (byId.has(hash)) showEntry(byId.get(hash), false);
    else if (Museum.collections[hash]) {
      details.close();
      filterCollection(hash);
      shell.scrollIntoView({ block: 'start', behavior: 'instant' });
    } else if (hash === 'catalogue') showCatalogue();
    else if (hash && catalogue.contains(root.getElementById(hash))) showCatalogue();
  }
  filters.forEach(button => button.addEventListener('click', () => {
    details.close();
    filterCollection(button.dataset.filter);
    history.replaceState(null, '', activeFilter === 'all' ? location.pathname + location.search : '#' + activeFilter);
  }));
  selectedOpen.addEventListener('click', () => { if (currentEntry) showEntry(currentEntry); });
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
    else if (Museum.collections[hash]) {
      event.preventDefault();
      history.replaceState(null, '', anchor.hash);
      applyHash();
    } else if (hash === 'catalogue') {
      event.preventDefault();
      history.replaceState(null, '', '#catalogue');
      showCatalogue();
    }
  });
  shell.hidden = false;
  filterCollection('all');
  catalogue.open = false;
  window.addEventListener('hashchange', applyHash);
  if (document.readyState === 'complete') applyHash();
  else window.addEventListener('load', applyHash, { once: true });
})();
