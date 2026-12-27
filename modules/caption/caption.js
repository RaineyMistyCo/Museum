(Museum => {
  'use strict';
  Museum.createCaption = (root, open) => {
    const currentButton = root.querySelector('[data-current-open]');
    let currentEntry;
    currentButton.addEventListener('click', () => { if (currentEntry) open(currentEntry); });
    return function updateSelection(entry) {
      currentEntry = entry;
      root.querySelector('[data-selected-title]').textContent = entry?.title || '暂无条目';
      root.querySelector('[data-selected-collection]').textContent = entry?.collection.label || '';
      currentButton.disabled = !entry;
    };
  };
})(window.RaineyMuseum);
