function createTown() {
  const $ = selector => document.querySelector(selector);
  const main = $('main');
  const world = $('.world');
  const plane = $('.wall-plane');
  const island = $('#island');
  const slot = $('#island-slot');
  const lens = $('#scope-view');
  const shutter = $('#scope-blink');
  const town = $('#town');
  const museum = $('#enter-museum');
  const left = $('#court-left'), right = $('#court-right');
  const back = $('#town-back');
  const painting = $('#painted-town');
  const thumbnail = $('#menu [aria-controls=museum] img');
  const museumWall = $('#museum');
  const cover = [painting.getAttribute('src'), painting.alt];
  const landscape = ['assets/museum/lake-dome.webp', '灰天下的博物馆、枯树林与灯塔'];
  const night = ['assets/museum/lake-dome-night.webp', '夜幕中的博物馆与灯塔，灯火映在湖上'];
  const seasons = [
    ['assets/museum/lake-dome-spring.webp', '春日的湖心岛，博物馆旁花树盛开'],
    ['assets/museum/lake-dome-summer.webp', '盛夏的湖心岛，博物馆旁绿树成荫'],
    ['assets/museum/lake-dome-autumn.webp', '秋日的湖心岛，红叶倒映在湖中'],
    ['assets/museum/lake-dome-winter.webp', '冬日的湖心岛，博物馆与树林覆着白雪']
  ];
  // This visit belongs to the current page, independent of saved puzzle progress.
  let daylight = cover, season = -1, awaySince = null;
  const visited = new Set();
  function displayPainting([src, description]) {
    if (painting.getAttribute('src') === src) return;
    painting.alt = description;
    painting.src = thumbnail.src = src;
  }
  function restorePainting() {
    displayPainting(main.classList.contains('night') ? night : daylight);
  }
  function visitWall(wall, count) {
    const longVisit = 120000;
    if (wall !== museumWall) {
      awaySince ??= performance.now();
      visited.add(wall);
      restorePainting();
      return;
    }
    // The cover and the view through the door are one-visit paintings.
    // Later seasons advance after exploring the other walls or a long visit.
    if (season < 0 || visited.size === count - 1 || performance.now() - awaySince >= longVisit) {
      season = (season + 1) % seasons.length;
      daylight = seasons[season];
      visited.clear();
    }
    awaySince = null;
    restorePainting();
  }
  let blink = null;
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
    // Measure the wall before magnification, including after a rotation.
    world.style.transform = plane.style.transform = '';
    zoom = 2.65;
    if (!museumWall.hidden) {
      const box = slot.getBoundingClientRect();
      zoom = shortSide*1.2/box.height;
      const centre = innerHeight/2 + (box.top + box.height/2 - innerHeight/2)*zoom;
      island.style.setProperty('--art-centre',centre+'px');
      if (island.parentNode !== world) world.append(island);
    }
    plane.style.transform = 'scale('+zoom+')';
    reachX = width*zoom/2-radius;
    reachY = innerHeight*zoom/2-radius;
    gain = Math.max(reachX/innerWidth,reachY/innerHeight)/.45;
  }

  function pan(dx=0,dy=0) {
    x = Math.max(-reachX,Math.min(reachX,x+dx));
    y = Math.max(-reachY,Math.min(reachY,y+dy));
    world.style.transform = 'translate('+(-x)+'px,'+(-y)+'px)';
  }

  function aim(e) {
    if (blink || !looking || document.pointerLockElement!==lens) return;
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
    shutter.hidden = false;
    if (!museumWall.hidden) $('.vista img').decode().catch(()=>{});
    main.classList.add('looking');
    world.inert = true;
    measureWall();
    x = 0;
    const art = painting.getBoundingClientRect();
    y = museumWall.hidden ? 0 : art.top+art.height*.81-innerHeight/2;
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
    if ($('#museum').hidden) return false;
    const r = painting.getBoundingClientRect();
    // Coordinates in the 1817 × 866 master, measured from the centre line.
    const dx = Math.abs((innerWidth/2-r.left)/r.width-.5)*1817;
    const py = (innerHeight/2-r.top)/r.height*866;
    const roof = dx < 7 ? 224 : dx < 100 ? 312-56*Math.sqrt(1-(dx/100)**2)
      : dx < 132 ? 325 : 345+Math.max(0,dx-202)*.53;
    return dx < 272 && py >= roof && py < (dx < 168 ? 570 : 502);
  }
  function lower(commit=true) {
    if (blink || !looking) return;
    const outside = commit && museumView();
    locked = false;
    drag = null;
    lens.classList.remove('drag-only');
    if (document.pointerLockElement===lens) document.exitPointerLock();
    if (outside && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return blinkOutside();
    }
    finishLook(outside);
  }
  function finishLook(outside) {
    looking = false;
    world.style.transform = plane.style.transform = '';
    if (island.parentNode === world) {
      slot.append(island);
      island.style.removeProperty('--art-centre');
    }
    world.inert = false;
    lens.hidden = true;
    if (!blink) shutter.hidden = true;
    main.classList.remove('looking');
    if (!outside) return previous?.focus({preventScroll:true});
    showOutside('lake');
  }
  function enterOutside() {
    main.inert = true;
    town.hidden = false;
    new Image().src = 'assets/museum/lakeside-panorama.webp';
    new Image().src = 'assets/museum/island-threshold.webp';
    if (matchMedia('(orientation:portrait)').matches) {
      new Image().src = 'assets/museum/court-sky.webp';
      new Image().src = 'assets/museum/court-paving.webp';
    }
  }
  // Both views use the same painting scale. Align the actual rendered centre
  // before closing the lids, then reveal the lake only after the cut.
  async function blinkOutside() {
    const art = painting.getBoundingClientRect();
    const dx = innerWidth/2 - (art.left + art.width/2);
    const dy = innerHeight/2 - (art.top + art.height/2);
    const duration = 620 + Math.min(230, Math.hypot(dx,dy));
    // Only the opening in a separate black layer changes. Never clip the
    // composited wall or lake while the browser prepares the first frame.
    const aperture = (rx,ry,soft) => ({'--blink-x':rx,'--blink-y':ry,'--blink-soft':soft});
    const align = world.animate([
      {transform:world.style.transform},
      {transform:'translate('+(dx-x)+'px,'+(dy-y)+'px)'}
    ], {duration,easing:'cubic-bezier(.4,0,.3,1)',fill:'forwards'});
    // Narrow the ellipse as it closes so its tips stay inside the circular lens.
    const close = shutter.animate([
      aperture('42vmin','42vmin','18%'), aperture('26vmin','0px','38%')
    ], {delay:duration+160,duration:480,easing:'ease-in',fill:'forwards'});
    blink = close;
    try {
      await close.finished;
      town.inert = true;
      finishLook(true);
      blink = shutter.animate([
        aperture('50vmin','0px','38%'),
        {...aperture('max(60vw,52dvh)','29dvh','16%'),offset:.58},
        aperture('max(76vw,86dvh)','76dvh','6%')
      ], {delay:260,duration:900,easing:'cubic-bezier(.22,.5,.3,1)',fill:'both'});
      await blink.finished;
    } catch (error) {
      if (error.name !== 'AbortError') throw error;
      if (looking) finishLook(false);
      else returnInside();
    } finally {
      align.cancel();
      close.cancel();
      blink.cancel();
      shutter.hidden = true;
      blink = null;
      town.inert = false;
    }
    if (!town.hidden) museum.focus({preventScroll:true});
  }
  // Keep the view on this history entry, separate from the inventory save.
  function rememberOutside(view) {
    const state = {...history.state};
    if (view) state.museumOutside = view;
    else delete state.museumOutside;
    try { history.replaceState(state,''); } catch {}
  }
  function restoreOutside() {
    const view = history.state?.museumOutside;
    if (!['lake','court','left','right','door','open'].includes(view)) return false;
    showOutside(view);
    return true;
  }
  function showOutside(view) {
    if (town.hidden) enterOutside();
    const facing = view === 'left' || view === 'right';
    const step = facing ? 'court' : view;
    if (view === 'open') displayPainting(landscape);
    else if (town.dataset.step === 'open') restorePainting();
    if (step === 'lake') delete town.dataset.step;
    else town.dataset.step = step;
    if (facing) town.dataset.facing = view;
    else delete town.dataset.facing;
    back.hidden = step === 'lake';
    left.hidden = step !== 'court' || view === 'left';
    right.hidden = step !== 'court' || view === 'right';
    museum.hidden = facing;
    museum.setAttribute('aria-label', {
      lake:'走近博物馆', court:'走到门前', door:'打开双门', open:'走进大厅'
    }[step]);
    rememberOutside(view);
    if (!blink) (view === 'left' ? right : view === 'right' ? left : museum).focus({preventScroll:true});
  }
  left.onclick = () => showOutside(town.dataset.facing ? 'court' : 'left');
  right.onclick = () => showOutside(town.dataset.facing ? 'court' : 'right');
  function returnInside(throughDoor = false) {
    if (throughDoor) {
      daylight = landscape;
      season = -1;
      visited.clear();
      displayPainting(landscape);
    } else restorePainting();
    town.hidden = true;
    delete town.dataset.step;
    delete town.dataset.facing;
    rememberOutside(null);
    main.inert = false;
    previous?.focus({preventScroll:true});
  }
  back.onclick = () => {
    const step = town.dataset.step;
    if (step) showOutside(step === 'open' ? 'door' : step === 'door' ? 'court' : 'lake');
  };
  museum.onclick = () => {
    const step = town.dataset.step;
    if (step === 'open') return returnInside(true);
    showOutside(!step ? 'court' : step === 'court' ? 'door' : 'open');
  };
  document.addEventListener('pointerlockchange',()=>{
    if (document.pointerLockElement===lens) {
      if (blink || !looking) return document.exitPointerLock();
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
    if (blink || !e.isPrimary || e.button!==0) return;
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
  window.addEventListener('blur',()=>{
    if (blink) blink.cancel();
    else if (looking) lower(false);
  });
  window.addEventListener('resize',()=>{
    if (blink || !looking) return;
    measureWall();
    pan();
  });
  document.addEventListener('keydown', e=>{
    if (blink) {
      if (e.key==='Escape') blink.cancel();
      if (['Escape','Enter',' ','ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(e.key)) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
      return;
    }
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
  return { look, restoreOutside, visitWall, restorePainting, get active() { return looking || !town.hidden; } };
}
