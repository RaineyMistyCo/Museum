(() => {
  const main = document.querySelector('main');
  const room = document.querySelector('#dusk');
  const lamp = room.querySelector('#sconce');
  const painting = room.querySelector('#painting');
  const door = painting.querySelector('#cage-door');
  const flight = room.querySelector('#flying');
  const feather = room.querySelector('#quill');
  let open = false;

  function setDoor(value) {
    open = value;
    door.setAttribute('aria-expanded', String(open));
    door.setAttribute('aria-label', open ? '关上鸟笼侧门' : '打开鸟笼侧门');
    // The foreshortened side panel swings out around the far right cage rib.
    painting.querySelector('.gate').setAttribute('transform', open ?
      'translate(240 206) matrix(-2.12 -.24 0 1 0 0) translate(-240 -206)' : 'none');
  }
  door.onclick = () => setDoor(!open);
  lamp.onclick = () => {
    const dark = main.classList.toggle('night');
    lamp.setAttribute('aria-pressed', String(!dark));
    room.querySelector('#hours span').textContent = dark ? 'CLOSED' : 'OPEN';
    if (dark && painting.classList.contains('free')) reset();
    else if (!dark && open) releaseBird();
  };

  function reset() {
    for (const item of [flight, feather]) {
      item.getAnimations().forEach(animation => animation.cancel());
      item.hidden = true;
    }
    painting.classList.remove('free');
    setDoor(false);
  }

  function releaseBird() {
    painting.classList.add('free');
    feather.hidden = false;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    flight.hidden = false;
    const escape = flight.animate([
      {transform:'translate(-20%, 0) scale(.58)'},
      {transform:'translate(82%, -34%) scale(.9)',offset:.24},
      {transform:'translate(196%, -138%) rotate(-8deg)',offset:.46},
      {transform:'translate(330%, -155%) rotate(10deg)',offset:.62},
      {transform:'translate(58vw, -45dvh)'}
    ], {duration:1150,easing:'ease-in'});
    escape.onfinish = () => { flight.hidden = true; };
    feather.animate([
      {transform:'translate(160%, -1180%) rotate(24deg)',opacity:0},
      {transform:'translate(207%, -1060%) rotate(64deg)',opacity:1,offset:.12},
      {transform:'translate(48%, -760%) rotate(-26deg)',offset:.35},
      {transform:'translate(128%, -460%) rotate(40deg)',offset:.58},
      {transform:'translate(-38%, -165%) rotate(-18deg)',offset:.83},
      {transform:'none'}
    ], {duration:1900,delay:480,fill:'backwards',easing:'ease-in-out'});
  }
})();
