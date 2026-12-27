(Museum => {
  'use strict';
  Museum.spiralConfig = Object.freeze({
    directions: Object.freeze([-90, 90, 30, -150, 150, -30]),
    flightDuration: 2.8,
    spiralAngle: 100,
    cardRotation: 160,
    radialPower: 1.2,
    easing: .18
  });
})(window.RaineyMuseum);
