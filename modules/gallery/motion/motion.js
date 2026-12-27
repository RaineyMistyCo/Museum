(Museum => {
  'use strict';
  Museum.createMotion = (paint, maximum, settings, reducedMotion) => {
    let progress = 0, target = 0, frame = 0;
    function stop() { cancelAnimationFrame(frame); frame = 0; }
    function animate() {
      const difference = target - progress;
      progress = Math.abs(difference) < .002 ? target : progress + difference * settings.easing;
      paint(progress);
      frame = progress === target ? 0 : requestAnimationFrame(animate);
    }
    function setProgress(value, immediate = false) {
      target = Museum.clamp(Number.isFinite(value) ? value : 0, 0, maximum());
      cancelAnimationFrame(frame);
      frame = 0;
      if (immediate || reducedMotion.matches) { progress = target; paint(progress); }
      else frame = requestAnimationFrame(animate);
    }
    const sync = () => setProgress(target, true);
    reducedMotion.addEventListener('change', sync);
    return {
      setProgress, get target() { return target; },
      refresh: () => paint(progress),
      destroy() { stop(); reducedMotion.removeEventListener('change', sync); }
    };
  };
})(window.RaineyMuseum);
