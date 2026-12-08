(Museum => {
  'use strict';
  Museum.createDetails = root => {
    const dialog = root.querySelector('[data-exhibit-dialog]');
    const title = dialog.querySelector('[data-dialog-title]');
    const collection = dialog.querySelector('[data-dialog-collection]');
    const content = dialog.querySelector('[data-dialog-content]');
    const close = dialog.querySelector('[data-dialog-close]');
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
    return {
      open(entry) {
        collection.textContent = entry.collection.label;
        title.textContent = entry.title;
        const fields = entry.article.querySelector('dl');
        content.replaceChildren();
        if (entry.slot) {
          const note = document.createElement('p');
          note.textContent = '这是待收录的馆藏分区，目前还没有具体作品正文。';
          content.append(note);
        }
        if (fields) content.append(fields.cloneNode(true));
        if (dialog.open) title.focus({ preventScroll: true });
        else { dialog.showModal(); close.focus(); }
      },
      close() { if (dialog.open) dialog.close(); }
    };
  };
})(window.RaineyMuseum);
