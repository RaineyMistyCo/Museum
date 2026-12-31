function createTown() {
  const $ = selector => document.querySelector(selector);
  const main = $('main');
  const world = $('.world');
  const lens = $('#scope-view');
  const town = $('#town');
  const panorama = town.querySelector('.panorama');
  const vista = town.querySelector('.vista img');
  const museum = $('#enter-museum');
  const left = $('#court-left'), right = $('#court-right');
  const back = $('#town-back');
  const wide = matchMedia('(aspect-ratio > 8/5)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const painting = $('#painted-town');
  let zoom;
  let x, y, reachX, reachY, gain, previous, looking = false;
  let drag, dragged, locked = false;

  function measureWall() {
    // On narrow screens part of the wall lies beyond both viewport edges.
    const width = Math.max(innerWidth, $('.scene:not([hidden])').offsetWidth);
    // All distances are screen pixels after zoom, measured from the wall center.
    const shortSide = Math.min(innerWidth,innerHeight);
    const radius = shortSide*.42;
    // Fit the 84vmin aperture inside the artwork with 6vmin spare above and below.
    // Computed height excludes the frame and the current camera transform.
    const artHeight = parseFloat(getComputedStyle(painting).height);
    zoom = !$('#museum').hidden && artHeight > 0 ? shortSide*.96/artHeight : 2.65;
    reachX = width*zoom/2-radius;
    reachY = innerHeight*zoom/2-radius;
    gain = Math.max(reachX/innerWidth,reachY/innerHeight)/.45;
  }

  function pan(dx=0,dy=0) {
    x = Math.max(-reachX,Math.min(reachX,x+dx));
    y = Math.max(-reachY,Math.min(reachY,y+dy));
    world.style.transform = 'translate('+(-x)+'px,'+(-y)+'px) scale('+zoom+')';
  }

  function aim(e) {
    if (!looking || document.pointerLockElement!==lens) return;
    // Read individual relative samples. A Windows recenter can leak into the
    // stream as a single edge-to-center warp. Keep the real moves on either side.
    const samples = e.getCoalescedEvents?.();
    let dx=0, dy=0;
    for (const move of samples?.length ? samples : [e]) {
      if (Math.abs(move.movementX)>=innerWidth*.34 || Math.abs(move.movementY)>=innerHeight*.34) continue;
      dx+=move.movementX;
      dy+=move.movementY;
    }
    if (!dx && !dy) return;
    // Allow a grab when the physical mouse runs out of room. Use the same
    // threshold as touch so a small tremor during a click still lowers the lens.
    if (e.buttons & 1 && drag) {
      drag.x+=dx;
      drag.y+=dy;
      if (!dragged && Math.hypot(drag.x,drag.y)<5) return;
      dragged=true;
      pan(-drag.x,-drag.y);
      drag.x=drag.y=0;
      return;
    }
    pan(dx*gain,dy*gain);
  }
  function look(pointerType) {
    if (looking || !town.hidden) return;
    previous = document.activeElement;
    looking = true;
    lens.hidden = false;
    main.classList.add('looking');
    world.inert = true;
    measureWall();
    x = 0;
    const art = painting.getBoundingClientRect();
    y = $('#museum').hidden ? 0 : (art.top+art.height*.81-innerHeight/2)*zoom;
    dragged = false;
    pan();
    lens.focus({preventScroll:true});
    // Request in the original activation, even on touch-primary laptops.
    if (pointerType==='mouse') requestLock();
  }
  async function requestLock() {
    lens.classList.remove('drag-only');
    if (!lens.requestPointerLock) {
      lens.classList.add('drag-only');
      return;
    }
    try {
      // Chromium skips cursor recentering in unadjusted mode. Use the standard
      // lock so an absolute input device can keep moving past the inventory edge.
      await lens.requestPointerLock();
    } catch {
      if (looking && document.pointerLockElement!==lens) lens.classList.add('drag-only');
    }
  }
  function museumView() {
    if ($('#museum').hidden) return null;
    const r = painting.getBoundingClientRect();
    const u = Math.abs((innerWidth/2-r.left)/r.width-.5);
    const v = (innerHeight/2-r.top)/r.height;
    // Only the island museum, not the rocks, lake or reflected facade.
    const roof = u < .089 ? .30 + u*.78 : .395 + (u-.089)*.45;
    return u < .15 && v > roof && v < (u < .093 ? .645 : .56) ? r : null;
  }
  function lower(commit=true) {
    if (!looking) return;
    const outside = commit && museumView();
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
    // Warm the two close views only once the visitor reaches the lake.
    for (const view of [wide.matches ? 'forecourt-wide' : 'forecourt','threshold']) {
      new Image().src = 'assets/museum/island-' + view + '.webp';
    }
    museum.focus({preventScroll:true});
    if (reduced.matches) return;
    // Match the last telescope frame exactly, including off-center aim.
    const target = vista.getBoundingClientRect();
    const dx = outside.left + outside.width/2 - innerWidth/2;
    const dy = outside.top + outside.height/2 - innerHeight/2;
    panorama.animate([
      {transform:'translate('+dx+'px,'+dy+'px) scale('+outside.width/target.width+','+outside.height/target.height+')'},
      {transform:'none'}
    ],{duration:680,easing:'cubic-bezier(.4,0,.2,1)'});
  }
  function face(direction) {
    panorama.getAnimations({subtree:true}).forEach(animation=>animation.cancel());
    for (const arrow of [left,right,back]) arrow.getAnimations().forEach(animation=>animation.cancel());
    const court = town.dataset.step === 'court';
    back.hidden = !town.dataset.step;
    left.hidden = !court || direction === 'left';
    right.hidden = !court || direction === 'right';
    museum.hidden = !!direction;
    if (direction) town.dataset.facing = direction;
    else delete town.dataset.facing;
    if (court) (direction === 'left' ? right : direction === 'right' ? left : museum).focus({preventScroll:true});
  }
  left.onclick = () => face(town.dataset.facing ? null : 'left');
  right.onclick = () => face(town.dataset.facing ? null : 'right');
  function returnInside() {
    town.hidden = true;
    town.classList.remove('returned');
    delete town.dataset.step;
    face(null);
    museum.setAttribute('aria-label','走近博物馆');
    main.inert = false;
    previous?.focus({preventScroll:true});
  }
  function approach(step, previousArt) {
    const art = vista.getBoundingClientRect();
    const timing = {duration:850,easing:'cubic-bezier(.35,0,.2,1)'};
    if (step === 'court') {
      // Pass the shore below the viewport before settling on the plaza.
      const drop = Math.max(0,innerHeight/2 - .13*art.height);
      const crossing = {duration:1150};
      vista.parentElement.animate([
        {transform:'translateY(0) scale(' + previousArt.width/art.width + ',' + previousArt.height/art.height + ')',easing:'ease-in-out'},
        {transform:'translateY('+drop+'px) scale(1)',offset:.58,easing:'ease-in-out'},
        {transform:'translateY(0) scale(1)'}
      ],crossing);
      $('.landing').animate([
        {opacity:0},{opacity:0,offset:.51},{opacity:1,offset:.63},{opacity:1}
      ],crossing);
      for (const arrow of [left,right,back]) arrow.animate([{opacity:0},{opacity:1}],{delay:870,duration:280,fill:'backwards'});
    } else {
      // The door in the 1586 x 992 forecourt spans (748,471) to (838,655).
      const gate = museum.getBoundingClientRect();
      const plate = getComputedStyle($('.landing'),'::before');
      const w = parseFloat(plate.width), h = parseFloat(plate.height);
      const scaleX = gate.width / (w * (wide.matches ? 66/2041 : 90/1586));
      const scaleY = gate.height / (h * (wide.matches ? 136/770 : 184/992));
      const dy = wide.matches ? 37/770 + 1.6/104 : 67/992;
      const end = 'translateY(' + (-dy*h*scaleY) + 'px) scale(' + scaleX + ',' + scaleY + ')';
      $('.panorama .square').animate([
        {visibility:'visible',transform:'none',opacity:1},
        {opacity:1,offset:.8},
        {visibility:'visible',transform:end,opacity:0}
      ],timing);
    }
  }
  back.onclick = () => {
    const step = town.dataset.step;
    if (!step) return;
    if (step === 'court') {
      town.classList.add('returned');
      delete town.dataset.step;
    } else town.dataset.step = step === 'open' ? 'door' : 'court';
    museum.setAttribute('aria-label',step === 'court' ? '走近博物馆' : step === 'door' ? '走到门前' : '打开双门');
    face(null);
    museum.focus({preventScroll:true});
  };
  museum.onclick = () => {
    if (town.dataset.step === 'open') return returnInside();
    const previousArt = vista.getBoundingClientRect();
    const step = town.dataset.step;
    if (!step) {
      const suffix = matchMedia('(orientation:portrait)').matches ? '-tall' : '';
      for (const side of ['left','right']) {
        new Image().src = 'assets/museum/island-' + side + suffix + '.webp';
      }
    }
    town.dataset.step = !step ? 'court' : step === 'court' ? 'door' : 'open';
    museum.setAttribute('aria-label', !step ? '走到门前' : step === 'court' ? '打开双门' : '走进大厅');
    face(null);
    if (!reduced.matches && step !== 'door') approach(town.dataset.step,previousArt);
  };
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
  document.addEventListener('pointermove',aim);
  // Touch and restricted embeds can clutch: release, reposition, drag again.
  lens.onpointerdown = e=>{
    if (!e.isPrimary || e.button!==0) return;
    dragged=false;
    if (document.pointerLockElement===lens) {
      drag={id:e.pointerId,x:0,y:0};
      return;
    }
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
  // A tap after a pan may not produce a synthetic click. Consume the tap
  // here so it also cannot click through to the newly revealed square.
  lens.addEventListener('touchend',e=>{
    if (e.cancelable) e.preventDefault();
    if (e.touches.length===0 && !dragged) lower();
  },{passive:false});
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
    if (e.repeat && (e.key==='Enter' || e.key===' ')) {
      e.preventDefault();
      return;
    }
    if (e.key==='Escape') {
      if (looking) lower(false);
      else returnInside();
    } else if (looking) {
      const arrows={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowRight:[1,0],ArrowLeft:[-1,0]};
      if (arrows[e.key]) pan(...arrows[e.key].map(v=>v*Math.min(innerWidth,innerHeight)*.07));
      else if (e.key==='Enter' || e.key===' ') lower();
      else return;
    } else if (e.key==='ArrowDown' && !back.hidden && !e.altKey && !e.metaKey && !e.ctrlKey) {
      if (!e.repeat) back.click();
    } else if (town.dataset.step === 'court' && !e.altKey && !e.metaKey && !e.ctrlKey) {
      if (e.key === 'ArrowLeft' && !left.hidden) left.click();
      else if (e.key === 'ArrowRight' && !right.hidden) right.click();
      else return;
    } else return;
    e.preventDefault();
    e.stopImmediatePropagation();
  });
  return { look, get active() { return looking || !town.hidden; } };
}
