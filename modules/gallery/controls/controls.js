(Museum => {
  'use strict';
  Museum.bindControls = (room, stage, motion, maximum, signal, keyboard) => {
    const wheelDistance = 700, dragDistance = 180;
    const { setProgress } = motion;
    let drag = null, suppressClick = false;
    room.addEventListener('wheel', event => {
      if (event.ctrlKey || event.metaKey) return;
      const delta = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
      const multiplier = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientHeight : 1;
      if (!delta) return;
      event.preventDefault();
      setProgress(motion.target + delta * multiplier / wheelDistance);
    }, { passive: false, signal });
    stage.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      drag = { id: event.pointerId, startY: event.clientY, lastY: event.clientY, moved: false };
    }, { signal });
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
      setProgress(motion.target + (drag.lastY - event.clientY) / dragDistance, true);
      drag.lastY = event.clientY;
    }, { signal });
    function endDrag(event) {
      if (!drag || (event.pointerId !== undefined && event.pointerId !== drag.id)) return;
      const id = drag.id;
      drag = null;
      stage.classList.remove('is-dragging');
      if (stage.hasPointerCapture(id)) stage.releasePointerCapture(id);
      setTimeout(() => { suppressClick = false; }, 0);
    }
    window.addEventListener('pointerup', endDrag, { signal });
    window.addEventListener('pointercancel', endDrag, { signal });
    stage.addEventListener('lostpointercapture', endDrag, { signal });
    stage.addEventListener('click', event => {
      if (!suppressClick) return;
      event.preventDefault();
      event.stopPropagation();
      suppressClick = false;
    }, { capture: true, signal });
    keyboard.addEventListener('keydown', event => {
      if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey || document.querySelector('dialog[open]')) return;
      if (event.target instanceof Element) {
        const control = event.target.closest('a, button, input, textarea, select, summary, [contenteditable="true"]');
        if (control && !control.classList.contains('art-card') && !control.hasAttribute('data-current-open')) return;
      }
      let value;
      switch (event.key) {
        case 'ArrowDown': case 'ArrowRight': value = motion.target + .2; break;
        case 'ArrowUp': case 'ArrowLeft': value = motion.target - .2; break;
        case 'PageDown': value = motion.target + 1; break;
        case 'PageUp': value = motion.target - 1; break;
        case ' ': value = motion.target + (event.shiftKey ? -1 : 1); break;
        case 'Home': value = 0; break;
        case 'End': value = maximum(); break;
        default: return;
      }
      event.preventDefault();
      stage.focus({ preventScroll: true });
      setProgress(value);
    }, { signal });
    signal.addEventListener('abort', () => endDrag({}), { once: true });
  };
})(window.RaineyMuseum);
