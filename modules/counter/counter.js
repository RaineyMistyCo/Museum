(Museum => {
  'use strict';
  Museum.updateCounter = (count, current, total) => {
    count.textContent = total ? `${String(current + 1).padStart(2, '0')} / ${total}` : '0 / 0';
  };
})(window.RaineyMuseum);
