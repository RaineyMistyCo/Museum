(() => {
  const M = window.RaineyMuseum;
  const mode = document.body.dataset.preview;
  const entries = Object.entries(M.collections).flatMap(([group, collection], i) =>
    [0, 1].map(n => ({
      id: group + n, group, collection, ordinal: i * 2 + n,
      title: mode === 'motion' ? String(i * 2 + n + 1).padStart(2, '0')
        : n ? 'A Long Title · 一件拥有较长标题的示例作品' : collection.label
    })));
  const get = id => document.getElementById(id);
  if (mode === 'catalogue') {
    const content = document.querySelector('[data-catalogue-content]');
    for (const [group, collection] of Object.entries(M.collections)) {
      const section = document.createElement('section');
      section.id = group;
      section.textContent = collection.label;
      content.append(section);
    }
    const drawer = M.createCatalogue(document, document.querySelector('[data-catalogue]'), group => drawer.update(group));
    get('open').onclick = drawer.open;
    drawer.open();
    return;
  }
  const settings = { ...M.spiralConfig };
  const gallery = M.createGallery(document.querySelector('.sample'), {
    settings, keyboard: window,
    reducedMotion: mode === 'card' ? Object.assign(new EventTarget(), { matches: true }) : window.siteMotion,
    onChange(entry, i, total) { document.querySelector('output').value = (i + 1) + ' / ' + total; }
  });
  gallery.setCollection(entries);
  get('prev').onclick = gallery.previous;
  get('next').onclick = gallery.next;
  if (mode !== 'motion') return;
  function replay() { gallery.goTo(0); gallery.setProgress(5); }
  function reset() {
    Object.assign(settings, M.spiralConfig);
    for (const input of document.querySelectorAll('input')) {
      input.value = settings[input.name];
      input.oninput = () => { settings[input.name] = input.valueAsNumber; gallery.resize(); };
    }
    gallery.goTo(0);
  }
  get('reset').onclick = reset;
  get('play').onclick = replay;
  reset();
})();
