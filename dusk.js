(() => {
  const main = document.querySelector('main');
  const room = document.querySelector('#dusk');
  const lamp = room.querySelector('#sconce');
  const lake = room.querySelector('#lake');
  const bird = room.querySelector('#blackbird');
  const flight = room.querySelector('#flying');
  let open = false;

  function setDoor(value) {
    open = value;
    lake.setAttribute('aria-expanded', String(open));
    lake.setAttribute('aria-label', open ? '关上画中的鸟笼' : '打开画中的鸟笼');
    // Mirror around the right hinge. Both instances of the cage share this door.
    lake.querySelector('.gate').setAttribute('transform', open ?
      'translate(207 206) matrix(-.82 -.08 0 1 0 0) translate(-207 -206)' : 'none');
  }
  lake.onclick = () => setDoor(!open);
  lamp.onclick = () => {
    const dark = main.classList.toggle('night');
    lamp.setAttribute('aria-pressed', String(!dark));
    room.querySelector('#hours span').textContent = dark ? 'CLOSED' : 'OPEN';
    if (!dark && open && !room.classList.contains('free')) releaseBird();
  };

  async function releaseBird() {
    room.classList.add('free');
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      flight.hidden = false;
      await flight.animate([
        {transform:'translate(0,0) scale(.55)'},
        {transform:'translate(94%,-65%) rotate(-10deg)',offset:.27},
        {transform:'translate(185%,-50%) rotate(14deg)',offset:.44},
        {transform:'translate(210%,52%) rotate(36deg)',offset:.61},
        {transform:'translate(195%,88%) rotate(45deg)',offset:.665},
        {transform:'translate(195%,88%) scaleX(-1) rotate(-40deg)',offset:.666},
        {transform:'translate(145%,175%) scaleX(-1) rotate(-18deg)',offset:.78},
        {transform:'translate(27%,252%) scaleX(-1)'}
      ], {duration:1000,easing:'ease-in-out'}).finished;
      flight.hidden = true;
    }
    bird.hidden = false;
  }
  bird.onclick = () => {
    bird.hidden = true;
    room.classList.remove('free');
    setDoor(false);
  };
})();
