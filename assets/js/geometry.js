/* Six-direction spiral geometry, adapted from the user-supplied spiral-gallery-demo.html. */
(Museum => {
  'use strict';
  Museum.spiralConfig = Object.freeze({ directions: [-90, 90, 30, -150, 150, -30], flightDuration: 2.8, spiralAngle: 100, cardRotation: 160, radialPower: 1.2, wheelDistance: 700, dragDistance: 180 });
  const radians = degrees => degrees * Math.PI / 180;
  Museum.spiralPosition = (index, progress, metrics) => {
    const settings = Museum.spiralConfig;
    const age = progress - index;
    const current = Math.max(0, Math.ceil(progress - 1e-7));
    if (index > current || (index < current && age >= settings.flightDuration)) return null;
    if (index === current) return { x: 0, y: 0, rotation: 0 };
    const u = Museum.clamp(age / settings.flightDuration, 0, 1);
    const direction = radians(settings.directions[index % settings.directions.length]);
    const exit = Math.min(
      (metrics.width / 2 + metrics.padding) / Math.max(1e-6, Math.abs(Math.cos(direction))),
      (metrics.height / 2 + metrics.padding) / Math.max(1e-6, Math.abs(Math.sin(direction)))
    );
    const angle = direction - radians(settings.spiralAngle) * (1 - u) ** 2;
    const radius = exit * u ** settings.radialPower;
    return { x: radius * Math.cos(angle), y: radius * Math.sin(angle), rotation: settings.cardRotation * u };
  };
})(window.RaineyMuseum);
