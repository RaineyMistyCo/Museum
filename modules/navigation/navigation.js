(Museum => {
  'use strict';
  Museum.enableNavigation = (root, showCatalogue) => {
    const button = root.querySelector('[data-open-catalogue]');
    button.addEventListener('click', showCatalogue);
    button.hidden = false;
  };
})(window.RaineyMuseum);
