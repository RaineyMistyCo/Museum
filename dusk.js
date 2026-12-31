(() => {
  const main = document.querySelector('main');
  const room = document.querySelector('#dusk');
  const lamp = room.querySelector('#sconce');
  const painting = room.querySelector('#painting');
  const door = painting.querySelector('#cage-door');
  const flight = painting.querySelector('#flying');
  const drifting = painting.querySelector('#drifting');
  const feather = room.querySelector('#quill');
  let open = false;

  function setDoor(value) {
    open = value;
    door.setAttribute('aria-expanded', String(open));
    door.setAttribute('aria-label', open ? '关上鸟笼侧门' : '打开鸟笼侧门');
    painting.querySelector('.gate').setAttribute('href', open ? '#open-panel' : '#shut-panel');
  }
  door.onclick = () => {
    setDoor(!open);
    checkEscape();
  };
  lamp.onclick = () => {
    const dark = main.classList.toggle('night');
    lamp.setAttribute('aria-pressed', String(!dark));
    room.querySelector('#hours span').textContent = dark ? 'CLOSED' : 'OPEN';
    if (!dark && painting.classList.contains('free')) reset();
    else checkEscape();
  };

  function reset() {
    for (const item of [flight, drifting]) {
      item.getAnimations().forEach(animation => animation.cancel());
      item.hidden = true;
    }
    feather.hidden = true;
    painting.classList.remove('free');
    setDoor(false);
  }

  function checkEscape() {
    if (!open || !main.classList.contains('night') || painting.classList.contains('free')) return;
    painting.classList.add('free');
    const collected = room.classList.contains('collected');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      feather.hidden = collected;
      return;
    }
    flight.hidden = false;
    const escape = flight.animate([
      {left:'34%', top:'39%'},
      {left:'48%', top:'39%', offset:.18},
      {left:'68%', top:'29%', offset:.34},
      {left:'93%', top:'4%', offset:.54},
      {left:'129%', top:'-7%', offset:.72},
      {left:'calc(100% + 55vw)', top:'-45dvh'}
    ], {duration:1300, easing:'ease-in'});
    escape.onfinish = () => { flight.hidden = true; };
    if (collected) return;
    drifting.hidden = false;

    // Start at the tail on the same frame. The final position follows the bench.
    const fall = drifting.animate([
      {left:'30%', top:'49%', transform:'rotate(18deg) scale(.38)'},
      {left:'38%', top:'57%', transform:'rotate(44deg) scale(.55)', offset:.17},
      {left:'26%', top:'74%', transform:'rotate(-22deg) scale(.72)', offset:.38},
      {left:'52%', top:'92%', transform:'rotate(32deg) scale(.86)', offset:.61},
      {left:'39%', top:'113%', transform:'rotate(-18deg)', offset:.82},
      {transform:'none'}
    ], {duration:1950, easing:'ease-in-out'});
    fall.onfinish = () => {
      drifting.hidden = true;
      feather.hidden = !painting.classList.contains('free');
    };
  }
})();
