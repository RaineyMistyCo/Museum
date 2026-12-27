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
  const details = Museum.createDetails(root);
  const caption = Museum.createCaption(root, showEntry);
  const count = room.querySelector('[data-gallery-count]');
  const drawer = Museum.createCatalogue(root, catalogue, choose);
  const gallery = Museum.createGallery(room, {
    keyboard: window,
    onSelect: showEntry,
    onChange(entry, index, total) {
      caption(entry);
      Museum.updateCounter(count, index, total);
    }
  });
  let activeFilter, visibleEntries;
  function filterCollection(group) {
    activeFilter = Museum.collections[group] ? group : 'all';
    visibleEntries = activeFilter === 'all' ? entries : entries.filter(entry => entry.group === activeFilter);
    drawer.update(activeFilter);
    gallery.setCollection(visibleEntries);
  }
  function showEntry(entry, updateHash = true) {
    drawer.close();
    if (!visibleEntries.some(item => item.id === entry.id)) filterCollection('all');
    gallery.setProgress(visibleEntries.findIndex(item => item.id === entry.id), true);
    details.open(entry);
    if (updateHash) history.replaceState(null, '', '#' + entry.id);
  }
  function showCatalogue() {
    details.close();
    drawer.open();
  }
  function applyHash() {
    let hash;
    try { hash = decodeURIComponent(location.hash.slice(1)); } catch { return; }
    if (byId.has(hash)) showEntry(byId.get(hash), false);
    else if (Museum.collections[hash]) {
      details.close();
      drawer.close();
      filterCollection(hash);
    } else if (hash === 'catalogue') showCatalogue();
    else if (hash && catalogue.contains(root.getElementById(hash))) showCatalogue();
  }
  function choose(group) {
    details.close();
    filterCollection(group);
    drawer.close();
    gallery.focus();
    history.replaceState(null, '', activeFilter === 'all' ? location.pathname + location.search : '#' + activeFilter);
  }
  root.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !(event.target instanceof Element)) return;
    const anchor = event.target.closest('a[href^="#"]');
    if (!anchor) return;
    let hash;
    try { hash = decodeURIComponent(anchor.hash.slice(1)); } catch { return; }
    if (byId.has(hash)) { event.preventDefault(); showEntry(byId.get(hash)); }
    else if (Museum.collections[hash]) { event.preventDefault(); history.replaceState(null, '', anchor.hash); applyHash(); }
    else if (hash === 'catalogue') { event.preventDefault(); history.replaceState(null, '', '#catalogue'); showCatalogue(); }
    else if (hash === 'main') { event.preventDefault(); drawer.close(); details.close(); gallery.focus(); }
  });

  room.hidden = false;
  filterCollection('all');
  document.body.classList.add('is-immersive');
  Museum.enableNavigation(root, showCatalogue);
  window.addEventListener('hashchange', applyHash);
  if (document.readyState === 'complete') applyHash();
  else window.addEventListener('load', applyHash, { once: true });
})();
