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
  const zoom = 2.65;
  let x, y, halfWidth, previous, looking = false;
  let drag, dragged, locked = false;

  function measureWall() {
    // On narrow screens part of the wall lies beyond both viewport edges.
    halfWidth = Math.max(innerWidth, $('.scene:not([hidden])').offsetWidth)/2;
  }

  function pan(dx=0,dy=0) {
    const margin = Math.min(innerWidth,innerHeight)*.42 / zoom;
    const reach = halfWidth-margin;
    x = Math.max(innerWidth/2-reach, Math.min(innerWidth/2+reach, x+dx/zoom));
    y = Math.max(margin, Math.min(innerHeight-margin, y+dy/zoom));
    world.style.transform = 'translate('+(innerWidth/2-x*zoom)+'px,'+(innerHeight/2-y*zoom)+'px) scale('+zoom+')';
  }
  function look(pointerType) {
    if (looking || !town.hidden) return;
    previous = document.activeElement;
    looking = true;
    lens.hidden = false;
    main.classList.add('looking');
    world.inert = true;
    x = innerWidth/2;
    const painting = $('#painted-town').getBoundingClientRect();
    y = $('#museum').hidden ? innerHeight/2 : painting.bottom;
    measureWall();
    dragged = false;
    pan();
    lens.focus({preventScroll:true});
    // Request in the original activation, even on touch-primary laptops.
    if (pointerType==='mouse') requestLock();
  }
  function requestLock() {
    lens.classList.remove('drag-only');
    const fallback = ()=>{
      if (looking && document.pointerLockElement!==lens) lens.classList.add('drag-only');
    };
    if (!lens.requestPointerLock) return fallback();
    try {
      lens.requestPointerLock()?.catch(fallback);
    } catch { fallback(); }
  }
  function onMuseum() {
    if ($('#museum').hidden) return false;
    const r = $('#painted-town').getBoundingClientRect();
    const u = Math.abs((innerWidth/2-r.left)/r.width-.5);
    const v = (innerHeight/2-r.top)/r.height;
    return u < .27 && v < .81 && v > (u < .175 ? .15 + u*.66 : .37);
  }
  function lower(commit=true) {
    if (!looking) return;
    const outside = commit && onMuseum();
    looking = false;
    locked = false;
    drag = null;
    lens.classList.remove('drag-only');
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
    if (document.pointerLockElement===lens) {
      if (!looking) return document.exitPointerLock();
      locked = true;
      drag = null;
      lens.classList.remove('drag-only');
    } else if (locked) lower(false);
  });
  document.addEventListener('pointerlockerror',()=>{
    if (looking && !locked) lens.classList.add('drag-only');
  });
  // Locked mouse coordinates never represent aim. Use one relative stream only.
  document.addEventListener('mousemove', e=>{
    if (!looking || document.pointerLockElement!==lens) return;
    pan(e.movementX*.8,e.movementY*.8);
  });
  // Touch and restricted embeds can clutch: release, reposition, drag again.
  lens.onpointerdown = e=>{
    if (!e.isPrimary || e.button!==0 || document.pointerLockElement===lens) return;
    dragged=false;
    lens.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};
  };
  function moveDrag(e) {
    if (drag?.id!==e.pointerId || document.pointerLockElement===lens) return;
    const dx=drag.x-e.clientX, dy=drag.y-e.clientY;
    if (!dragged && Math.hypot(dx,dy)<5) return;
    dragged=true;
    pan(dx,dy);
    drag.x=e.clientX;
    drag.y=e.clientY;
  }
  lens.onpointermove=moveDrag;
  lens.onpointerup=e=>{
    if (drag?.id!==e.pointerId) return;
    moveDrag(e);
    drag=null;
  };
  lens.onpointercancel=()=>{ drag=null; dragged=false; };
  lens.onclick=()=>{
    if (dragged) { dragged=false; return; }
    lower();
  };
  window.addEventListener('blur',()=>{ if (looking) lower(false); });
  window.addEventListener('resize',()=>{
    if (!looking) return;
    measureWall();
    pan();
  });
  document.addEventListener('keydown', e=>{
    if (!looking && town.hidden) return;
    if (e.key==='Escape') {
      if (looking) lower(false);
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
