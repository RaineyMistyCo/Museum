function createTown() {
  const $ = selector => document.querySelector(selector);
  const main = $('main');
  const world = $('.world');
  const lens = $('#scope-view');
  const town = $('#town');
  const back = $('#square-back');
  const museum = $('#enter-museum');
  const buildings = [...town.querySelectorAll('.building')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let x, y, zoom, touch, previous, looking = false;

  function pan(dx=0,dy=0) {
    const margin = Math.min(innerWidth,innerHeight)*.45 / zoom;
    x = Math.max(margin, Math.min(innerWidth-margin, x+dx/zoom));
    y = Math.max(margin, Math.min(innerHeight-margin, y+dy/zoom));
    world.style.transform = 'translate('+(innerWidth/2-x*zoom)+'px,'+(innerHeight/2-y*zoom)+'px) scale('+zoom+')';
  }
  function look() {
    if (looking || !town.hidden) return;
    previous = document.activeElement;
    looking = true;
    lens.hidden = false;
    main.classList.add('looking');
    world.inert = true;
    x = innerWidth/2;
    y = $('#museum').hidden ? innerHeight/2 : $('#island').getBoundingClientRect().bottom + 12;
    zoom = 3.1;
    pan();
    lens.focus({preventScroll:true});
    // Relative input keeps the optical axis stationary even at the screen edge.
    if (matchMedia('(pointer:fine)').matches && lens.requestPointerLock) {
      try { lens.requestPointerLock()?.catch(()=>{}); } catch {}
    }
  }
  function onMuseum() {
    if ($('#museum').hidden) return false;
    const r = $('#painted-town').getBoundingClientRect();
    const u = Math.abs((innerWidth/2-r.left)/r.width-.5);
    const v = (innerHeight/2-r.top)/r.height;
    return u < .27 && v < .81 && v > (u < .175 ? .15 + u*.66 : .37);
  }
  function lower() {
    if (!looking) return;
    const outside = onMuseum();
    looking = false;
    touch = null;
    if (document.pointerLockElement===lens) document.exitPointerLock();
    world.style.transform = '';
    world.inert = false;
    lens.hidden = true;
    main.classList.remove('looking');
    if (!outside) return previous?.focus({preventScroll:true});
    main.inert = true;
    town.hidden = false;
    museum.focus({preventScroll:true});
    if (!reduced.matches) town.animate([
      {clipPath:'circle(43vmin at 50% 50%)',scale:'.88'},
      {clipPath:'circle(100vmax at 50% 50%)',scale:'1'}
    ],{duration:520,easing:'ease-out'});
  }
  function returnInside() {
    town.hidden = true;
    main.inert = false;
    previous?.focus({preventScroll:true});
  }
  function approach(selected) {
    town.classList.toggle('approach', Boolean(selected));
    museum.hidden = Boolean(selected);
    back.hidden = !selected;
    for (const b of buildings) {
      b.classList.toggle('nearby', b===selected);
      b.inert = Boolean(selected && b!==selected);
    }
    (selected ? back : museum).focus({preventScroll:true});
  }
  museum.onclick = returnInside;
  buildings.forEach(b=>b.onclick=()=>approach(b.classList.contains('nearby') ? null : b));
  back.onclick = () => approach(null);
  document.addEventListener('pointerlockchange',()=>{
    if (document.pointerLockElement===lens && !looking) document.exitPointerLock();
    else if (document.pointerLockElement!==lens && looking) lower();
  });
  lens.onpointerdown = e=>{
    if (e.pointerType==='mouse') return;
    lens.setPointerCapture(e.pointerId);
    touch={x:e.clientX,y:e.clientY,distance:0};
  };
  lens.onpointermove = e=>{
    if (!looking) return;
    if (e.pointerType==='mouse') {
      if (document.pointerLockElement===lens) return pan(e.movementX,e.movementY);
      // Embedded browsers may decline pointer lock. All edges must still be reachable.
      x=e.clientX;
      y=e.clientY;
      return pan();
    }
    if (!touch) return;
    const dx=e.clientX-touch.x, dy=e.clientY-touch.y;
    touch={x:e.clientX,y:e.clientY,distance:touch.distance+Math.hypot(dx,dy)};
    pan(-dx,-dy);
  };
  lens.onclick = ()=>{
    if (touch?.distance>6) { touch=null; return; }
    lower();
  };
  window.addEventListener('resize',()=>{ if (looking) pan(); });
  document.addEventListener('keydown', e=>{
    if (!looking && town.hidden) return;
    if (e.key==='Escape') {
      if (looking) lower();
      else if (back.hidden) returnInside();
      else approach(null);
    } else if (looking) {
      const arrows={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowRight:[1,0],ArrowLeft:[-1,0]};
      if (arrows[e.key]) pan(...arrows[e.key].map(v=>v*Math.min(innerWidth,innerHeight)*.07));
      else if (e.key==='Enter' || e.key===' ') lower();
      else return;
    } else return;
    e.preventDefault();
    e.stopImmediatePropagation();
  });
  return { look, get active() { return looking || !town.hidden; } };
}
