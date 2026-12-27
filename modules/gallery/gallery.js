(Museum => {
  'use strict';
  Museum.createGallery = (room, { onChange, onSelect, settings = Museum.spiralConfig,
    reducedMotion = window.siteMotion, keyboard = room } = {}) => {
    const stage = room.querySelector('[data-spiral-stage]');
    const empty = room.querySelector('[data-gallery-empty]');
    const lifecycle = new AbortController();
    const { signal } = lifecycle;
    let entries = [], cards = [], selected = '', metrics, currentEntry;
    const maximum = () => Math.max(0, entries.length - 1);
    const motion = Museum.createMotion(paint, maximum, settings, reducedMotion);
    function paint(progress) {
      const current = Math.min(maximum(), Math.max(0, Math.ceil(progress - 1e-7)));
      cards.forEach((card, index) => {
        const position = reducedMotion.matches ? (index === current ? { x: 0, y: 0, rotation: 0 } : null) : Museum.spiralPosition(index, progress, metrics, settings);
        const active = Boolean(position) && index === current;
        card.style.visibility = position ? 'visible' : 'hidden';
        card.style.pointerEvents = active ? 'auto' : 'none';
        card.tabIndex = active ? 0 : -1;
        card.setAttribute('aria-hidden', String(!active));
        if (position) card.style.transform = `translate(-50%, -50%) translate3d(${position.x}px, ${position.y}px, 0) rotate(${position.rotation}deg)`;
      });
      const entry = entries[current] || null;
      if ((entry?.id || 'empty') !== selected) {
        selected = entry?.id || 'empty';
        currentEntry = entry;
        onChange?.(entry, current, entries.length);
      }
    }
    function measure() {
      const card = cards[0];
      metrics = { width: stage.clientWidth, height: stage.clientHeight, padding: card ? Math.hypot(card.offsetWidth, card.offsetHeight) / 2 + 12 : 12 };
    }
    function setCollection(items, index = 0) {
      cards.forEach(card => card.remove());
      entries = items;
      selected = '';
      cards = entries.map((entry, i) => Museum.makeCard(entry, i, entries.length));
      stage.append(...cards);
      empty.hidden = entries.length > 0;
      measure();
      motion.setProgress(index, true);
    }
    function resize() { measure(); motion.refresh(); }
    Museum.bindControls(room, stage, motion, maximum, signal, keyboard);
    stage.addEventListener('click', event => {
      if (!event.defaultPrevented && currentEntry && event.target.closest('[data-open-exhibit]')) onSelect?.(currentEntry);
    }, { signal });
    stage.addEventListener('keydown', event => {
      if (event.key === 'Enter' && event.target === stage && currentEntry) {
        event.preventDefault();
        onSelect?.(currentEntry);
      }
    }, { signal });
    const observer = new ResizeObserver(resize);
    observer.observe(stage);
    return {
      setCollection, resize, setProgress: motion.setProgress,
      next: () => motion.setProgress(motion.target + 1),
      previous: () => motion.setProgress(motion.target - 1),
      goTo: index => motion.setProgress(index, true),
      focus: () => stage.focus({ preventScroll: true }),
      destroy() {
        lifecycle.abort();
        observer.disconnect();
        motion.destroy();
        cards.forEach(card => card.remove());
      }
    };
  };
})(window.RaineyMuseum);
