/* The whole room is the interaction surface. There is no separate demo toolbar. */
(Museum => {
  'use strict';
  const colors = ['#b5c7df', '#c9b8d9', '#dfc0a8', '#b5cdbb', '#dbcca5', '#a9c5d1', '#d4b7c3', '#b5bddb', '#c6d0af', '#d8c4b8', '#aec8c5', '#c8b9d0'];
  Museum.createGallery = (room, onSelect) => {
    const stage = room.querySelector('[data-spiral-stage]');
    const count = room.querySelector('[data-gallery-count]');
    const empty = room.querySelector('[data-gallery-empty]');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let entries = [], cards = [], progress = 0, target = 0, frame = 0, selected = '';
    let metrics = { width: 1, height: 1, padding: 1 };
    let drag = null, suppressClick = false;
    const maximum = () => Math.max(0, entries.length - 1);

    function makeCard(entry, index) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'art-card';
      card.dataset.openExhibit = entry.id;
      card.dataset.collection = entry.group;
      if (entry.title.length > 22) card.dataset.longTitle = '';
      card.style.setProperty('--card-color', colors[entry.ordinal % colors.length]);
      card.style.zIndex = entries.length - index;
      card.tabIndex = -1;
      card.setAttribute('aria-hidden', 'true');
      card.setAttribute('aria-label', '查看展品资料：' + entry.title);
      const category = document.createElement('span');
      category.className = 'art-card__category';
      const label = document.createElement('span');
      label.textContent = entry.collection.short;
      const kind = document.createElement('small');
      kind.textContent = entry.slot ? '待收录分区' : 'RaineyMisty';
      category.append(label, kind);
      const title = document.createElement('strong');
      title.className = 'art-card__title';
      title.textContent = entry.title;
      const footer = document.createElement('span');
      footer.className = 'art-card__footer';
      const subject = document.createElement('span');
      subject.textContent = entry.category || entry.collection.short;
      const signature = document.createElement('span');
      signature.textContent = 'Museum.';
      footer.append(subject, signature);
      card.append(category, title, footer);
      return card;
    }
    function paint() {
      const current = Math.min(maximum(), Math.max(0, Math.ceil(progress - 1e-7)));
      cards.forEach((card, index) => {
        const position = reducedMotion.matches ? (index === current ? { x: 0, y: 0, rotation: 0 } : null) : Museum.spiralPosition(index, progress, metrics);
        const active = Boolean(position) && index === current;
        card.style.visibility = position ? 'visible' : 'hidden';
        card.style.pointerEvents = active ? 'auto' : 'none';
        card.tabIndex = active ? 0 : -1;
        card.setAttribute('aria-hidden', String(!active));
        if (position) card.style.transform = `translate(-50%, -50%) translate3d(${position.x}px, ${position.y}px, 0) rotate(${position.rotation}deg)`;
      });
      count.textContent = entries.length ? `${String(current + 1).padStart(2, '0')} / ${entries.length}` : '0 / 0';
      const entry = entries[current] || null;
      if ((entry?.id || 'empty') !== selected) {
        selected = entry?.id || 'empty';
        onSelect(entry);
      }
    }
    function animate() {
      const difference = target - progress;
      progress = Math.abs(difference) < .002 ? target : progress + difference * .18;
      paint();
      frame = progress === target ? 0 : requestAnimationFrame(animate);
    }
    function setProgress(value, immediate = false) {
      target = Museum.clamp(Number.isFinite(value) ? value : 0, 0, maximum());
      cancelAnimationFrame(frame);
      frame = 0;
      if (immediate || reducedMotion.matches) { progress = target; paint(); }
      else frame = requestAnimationFrame(animate);
    }
    function resize() {
      const card = cards[0];
      metrics = { width: stage.clientWidth, height: stage.clientHeight, padding: card ? Math.hypot(card.offsetWidth, card.offsetHeight) / 2 + 12 : 12 };
      paint();
    }
    function setCollection(items, index = 0) {
      cancelAnimationFrame(frame);
      frame = 0;
      cards.forEach(card => card.remove());
      entries = items;
      selected = '';
      progress = target = Museum.clamp(index, 0, maximum());
      cards = entries.map(makeCard);
      stage.append(...cards);
      empty.hidden = entries.length > 0;
      resize();
    }
    room.addEventListener('wheel', event => {
      if (event.ctrlKey || event.metaKey) return;
      const delta = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
      const multiplier = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? metrics.height : 1;
      if (!delta) return;
      event.preventDefault();
      setProgress(target + delta * multiplier / Museum.spiralConfig.wheelDistance);
    }, { passive: false });
    stage.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      drag = { id: event.pointerId, startY: event.clientY, lastY: event.clientY, moved: false };
    });
    stage.addEventListener('pointermove', event => {
      if (!drag || drag.id !== event.pointerId) return;
      if (!drag.moved && Math.abs(drag.startY - event.clientY) < 6) return;
      if (!drag.moved) {
        drag.moved = true;
        suppressClick = true;
        stage.setPointerCapture(drag.id);
        stage.classList.add('is-dragging');
      }
      event.preventDefault();
      setProgress(target + (drag.lastY - event.clientY) / Museum.spiralConfig.dragDistance, true);
      drag.lastY = event.clientY;
    });
    function endDrag(event) {
      if (!drag || (event.pointerId !== undefined && event.pointerId !== drag.id)) return;
      const id = drag.id;
      drag = null;
      stage.classList.remove('is-dragging');
      if (stage.hasPointerCapture(id)) stage.releasePointerCapture(id);
      setTimeout(() => { suppressClick = false; }, 0);
    }
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    stage.addEventListener('lostpointercapture', endDrag);
    stage.addEventListener('click', event => {
      if (!suppressClick) return;
      event.preventDefault();
      event.stopPropagation();
      suppressClick = false;
    }, true);
    window.addEventListener('keydown', event => {
      if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey || document.querySelector('dialog[open]')) return;
      if (event.target instanceof Element) {
        const control = event.target.closest('a, button, input, textarea, select, summary, [contenteditable="true"]');
        if (control && !control.classList.contains('art-card') && !control.hasAttribute('data-current-open')) return;
      }
      let value;
      switch (event.key) {
        case 'ArrowDown': case 'ArrowRight': value = target + .2; break;
        case 'ArrowUp': case 'ArrowLeft': value = target - .2; break;
        case 'PageDown': value = target + 1; break;
        case 'PageUp': value = target - 1; break;
        case ' ': value = target + (event.shiftKey ? -1 : 1); break;
        case 'Home': value = 0; break;
        case 'End': value = maximum(); break;
        default: return;
      }
      event.preventDefault();
      stage.focus({ preventScroll: true });
      setProgress(value);
    });
    reducedMotion.addEventListener('change', () => setProgress(target, true));
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(stage);
    else window.addEventListener('resize', resize);
    return { setCollection, setProgress, resize };
  };
})(window.RaineyMuseum);
