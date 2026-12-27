(Museum => {
  'use strict';
  Museum.createCatalogue = (root, catalogue, choose) => {
    const filters = [...root.querySelectorAll('[data-filter]')];
    const drawer = root.querySelector('[data-collection-drawer]');
    const closeIndex = root.querySelector('[data-index-close]');
    function closeDrawer() { if (drawer.open) drawer.close(); }
    function update(activeFilter) {
      filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === activeFilter)));
      catalogue.querySelectorAll('[data-catalogue-content] > section').forEach(section => { section.hidden = activeFilter !== 'all' && section.id !== activeFilter; });
    }
    function open() {
      if (!drawer.open) drawer.showModal();
      closeIndex.focus();
    }
    filters.forEach(button => button.addEventListener('click', () => choose(button.dataset.filter)));
    closeIndex.addEventListener('click', closeDrawer);
    drawer.addEventListener('click', event => {
      if (event.target !== drawer) return;
      const rect = drawer.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) closeDrawer();
    });
    // Move the original nodes, preserving their IDs and the single source of content.
    root.querySelector('[data-index-content]').append(catalogue);
    catalogue.open = true;
    return { open, close: closeDrawer, update };
  };
})(window.RaineyMuseum);
