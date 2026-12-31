function createTown() {
  const $ = selector => document.querySelector(selector);
  const main = $('main');
  const world = $('.world');
  const lens = $('#scope-view');
  const town = $('#town');
  const panorama = town.querySelector('.panorama');
  const vista = town.querySelector('.vista img');
  const gate = $('#threshold');
  const museum = $('#enter-museum');
  let entering;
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
    if (!e.movementX && !e.movementY) return;
    // Allow a grab when the physical mouse runs out of room. Use the same
    // threshold as touch so a small tremor during a click still lowers the lens.
    if (e.buttons & 1 && drag) {
      drag.x+=e.movementX;
      drag.y+=e.movementY;
      if (!dragged && Math.hypot(drag.x,drag.y)<5) return;
      dragged=true;
      pan(-drag.x,-drag.y);
      drag.x=drag.y=0;
      return;
    }
    pan(e.movementX*gain,e.movementY*gain);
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
      // On Windows the ordinary lock can report cursor recentering as a
      // large movement. Read device deltas instead, without clipping fast turns.
      await lens.requestPointerLock({unadjustedMovement:true});
    } catch (error) {
      if (!looking || document.pointerLockElement===lens) return;
      if (error?.name==='NotSupportedError') {
        try {
          await lens.requestPointerLock();
          return;
        } catch { /* The embed may also forbid ordinary pointer lock. */ }
      }
      if (looking && document.pointerLockElement!==lens) lens.classList.add('drag-only');
    }
  }
  function museumView() {
    if ($('#museum').hidden) return null;
    const r = painting.getBoundingClientRect();
    const u = Math.abs((innerWidth/2-r.left)/r.width-.5);
    const v = (innerHeight/2-r.top)/r.height;
    // Roof, wings and steps in the wider landscape painting.
    return u < .14 && v < .75 && v > (u < .09 ? .33 + u*.78 : .45) ? r : null;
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
  function returnInside() {
    entering?.forEach(animation=>animation.cancel());
    entering = null;
    panorama.getAnimations().forEach(animation=>animation.cancel());
    town.hidden = true;
    town.classList.remove('entering');
    main.inert = false;
    previous?.focus({preventScroll:true});
  }
  function enterMuseum() {
    if (entering) return;
    if (reduced.matches) return returnInside();
    panorama.getAnimations().forEach(animation=>animation.finish());
    town.classList.add('entering');
    const rect = gate.getBoundingClientRect();
    const dx = (innerWidth-rect.width)/2-rect.left;
    const dy = (innerHeight-rect.height)/2-rect.top;
    const near = Math.min(innerHeight*.72/rect.height,innerWidth*.66/rect.width);
    const through = Math.max(innerWidth/rect.width,innerHeight/rect.height)*1.16;
    // Keep the center of the doorway stationary once the approach ends.
    const focus = scale => 'translate('+dx*scale+'px,'+dy*scale+'px) scale('+scale+')';
    const ease = 'cubic-bezier(.45,0,.22,1)';
    const walk = town.animate([
      {transform:'none',easing:ease},
      {transform:focus(near),offset:.42},
      {transform:focus(near),offset:.67,easing:'cubic-bezier(.54,0,.6,1)'},
      {transform:focus(through)}
    ],{duration:2100,fill:'both'});
    const doors = [...gate.children].map((panel,i)=>panel.animate([
      {transform:'rotateY(0deg)'},
      {transform:'rotateY('+(i?-90:90)+'deg)'}
    ],{delay:800,duration:740,easing:ease,fill:'both'}));
    const hall = world.animate([
      {transform:'translateY(3%) scale(.72)',filter:'brightness(.65)'},
      {transform:'none',filter:'brightness(1)'}
    ],{delay:1260,duration:840,easing:ease,fill:'both'});
    entering = [walk,...doors,hall];
    walk.onfinish = () => {
      if (entering?.[0] === walk) returnInside();
    };
  }
  museum.onclick = enterMuseum;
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
  document.addEventListener('mousemove',aim);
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
    if (entering) return returnInside();
    if (!looking) return;
    measureWall();
    pan();
  });
  document.addEventListener('keydown', e=>{
    if (!looking && town.hidden) return;
    if (e.key==='Escape') {
      if (looking) lower(false);
      else returnInside();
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
