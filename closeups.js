function createCloseups(inspect, post, chime) {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const layer = $('#near');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const storageKey = 'museum.props.v1';
  let saved;
  try { saved = JSON.parse(localStorage.getItem(storageKey)); } catch {}
  const bag = $('#inventory');
  const items = ['book','fp-lens','h-stamp','h-passport','h-card'];
  const props = {
    disk:['软盘','drawers-0-0'], gear:['齿轮','drawers-1-1'],
    key:['钥匙','files-0-0'], bottle:['玻璃瓶','files-1-1'],
    wax:['封蜡','postal-0-0'], compass:['指南针','postal-2-1']
  };
  const icons = {};
  const places = new Map();
  const state = {
    roles: Array.from({length:10},(_,i)=>[0,1,2,3,4].includes(saved?.roles?.[i])?saved.roles[i]:i%5),
    arrows: [0,1].map(i=>Number.isInteger(saved?.arrows?.[i]) ? saved.arrows[i]%12 : [10,0][i]),
    stamped: Boolean(saved?.stamped),
    locations: {},
    mail: Array.isArray(saved?.mail) && saved.mail.length===9 &&
      saved.mail.filter(Boolean).sort().join(',')==='guest,play,world' ? saved.mail : ['world',null,null,null,'guest',null,null,null,'play']
  };
  function save() {
    try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch {}
  }
  function register(place, button) {
    button.dataset.place=place;
    places.set(place,button);
    button.onclick=()=>interact(place);
  }
  function interact(place) {
    const occupant=Object.keys(state.locations).find(id=>state.locations[id]===place);
    if (hand) {
      if (occupant && use(occupant)) return;
      if (place==='h-card' && hand!=='h-card') return;
      if (occupant) state.locations[occupant]='bag';
      state.locations[hand]=place;
      release();
      render();
    } else if (occupant) {
      if (occupant==='h-card') inspect('h-card');
      else pickup(occupant);
    }
  }
  function render() {
    bag.replaceChildren();
    for(const [place,button] of places) {
      button.replaceChildren();
      button.removeAttribute('data-occupant');
      button.setAttribute('aria-label','放下道具');
      if (items.includes(place)) button.hidden=true;
    }
    for(const [id,place] of Object.entries(state.locations)) {
      const icon=icons[id].cloneNode();
      const original=items.includes(id) && place===id;
      if (items.includes(id)) $('#'+id).hidden=!original;
      if (original) continue;
      if (place==='bag') {
        const slot=document.createElement('button');
        slot.dataset.item=id;
        slot.setAttribute('aria-pressed',String(hand===id));
        slot.onclick=()=>{
          if (hand===id) return release();
          if (hand && use(id)) return;
          hold(id);
        };
        slot.append(icon);
        bag.append(slot);
      } else {
        const button=places.get(place);
        button.hidden=false;
        button.dataset.occupant=id;
        button.setAttribute('aria-label','拾取'+icon.alt);
        button.append(icon);
      }
    }
    for(const home of items) {
      places.get(home).hidden=state.locations[home]===home;
    }
    bag.hidden=!bag.childElementCount;
    save();
  }
  function pickup(id) {
    const from=(state.locations[id]===id ? $('#'+id) : places.get(state.locations[id])).getBoundingClientRect();
    state.locations[id]='bag';
    render();
    const slot=$('[data-item="'+id+'"]');
    slot.focus({preventScroll:true});
    if (!reduced.matches) {
      const to=slot.getBoundingClientRect();
      const dx=from.left+(from.width-to.width)/2-to.left;
      const dy=from.top+(from.height-to.height)/2-to.top;
      slot.firstChild.animate([{transform:'translate('+dx+'px,'+dy+'px) scale(1.4)'},{transform:'none'}],
        {duration:360,easing:'ease-in-out'});
    }
  }
  function restore() {
    for(const id of items) {
      const source=$('#'+id);
      icons[id]=source.querySelector('img').cloneNode();
      icons[id].alt=icons[id].alt.replace('拾取','');
      if (id!=='h-card') source.onclick=()=>interact(id);
      const spot=document.createElement('button');
      spot.className='table-spot';
      const style=getComputedStyle(source);
      for(const name of ['--x','--y','--w']) spot.style.setProperty(name,style.getPropertyValue(name));
      spot.style.aspectRatio={book:1.55,'h-card':2,'fp-lens':1.74,'h-stamp':.85,'h-passport':1.25}[id];
      source.after(spot);
      register(id,spot);
    }
    for(const [id,[name]] of Object.entries(props)) {
      const img=new Image();
      img.src='assets/props/'+id+'.webp';
      img.alt=name;
      icons[id]=img;
    }
    const used=new Set();
    for(const id of Object.keys(icons)) {
      const fallback=props[id]?.[1] || id;
      let place=saved?.locations?.[id] ?? (saved?.items?.includes?.(id)?'bag':fallback);
      if (place!=='bag' && (used.has(place) || (!places.has(place) || (place==='h-card' && id!=='h-card')))) place='bag';
      state.locations[id]=place;
      used.add(place);
    }
    render();
  }

  let origin, current;
  const world = $('.world');
  function frameDrawers(animate=false) {
    if (!current?.classList.contains('chest')) return;
    // Measure the unscaled wall even if the last zoom is still in flight.
    world.getAnimations().forEach(a=>a.cancel());
    current.getAnimations().forEach(a=>a.cancel());
    const cupboard=current.id==='files';
    const rows=cupboard ? [current] : [...current.children];
    const old=world.style.transform;
    const oldTop=current.offsetTop;
    world.style.transform='';
    const rects=rows.map(row=>$('#'+row.dataset.source).getBoundingClientRect());
    const first=rects[0];
    const height=rects.at(-1).bottom-first.top;
    const bounds=layer.getBoundingClientRect();
    const zoom=Math.min(bounds.width*(cupboard ? .52:.65)/first.width,bounds.height*(cupboard ? .69:.52)/height);
    const width=first.width*zoom;
    const left=(bounds.width-width)/2-(cupboard?width*.32:0);
    const index=rows.findIndex(row=>row.classList.contains('open'));
    const top=index<0 ? bounds.height*.45-height*zoom/2 :
      bounds.height*.45-width*.46-(rects[index].top-first.top)*zoom;
    const x=left-first.left*zoom, y=top-first.top*zoom;
    const transform='translate('+x+'px,'+y+'px) scale('+zoom+')';
    world.style.transform=transform;
    world.inert=true;
    Object.assign(current.style,{left:left+'px',top:top+'px',width:width+'px',height:height*zoom+'px'});
    if (!cupboard) rows.forEach((row,i)=>{
      row.style.top=(rects[i].top-first.top)*zoom+'px';
      row.style.height=rects[i].height*zoom+'px';
    });
    if (animate && !reduced.matches) {
      const timing={duration:330,easing:'ease-out'};
      world.animate([{transform:old||'none'},{transform}],timing);
      const start=old ? 'translateY('+(oldTop-top)+'px)' :
        'translate('+(first.left-left)+'px,'+(first.top-top)+'px) scale('+1/zoom+')';
      current.animate([{transform:start},{transform:'none'}],timing);
    }
  }
  window.addEventListener('resize',()=>frameDrawers());
  function open(button, prop) {
    origin = button;
    current = prop;
    layer.hidden = prop.hidden = false;
    $('#back').focus({preventScroll:true});
    if (prop.classList.contains('chest')) return frameDrawers(true);
    if (!reduced.matches) prop.animate([{scale:'.92',opacity:.35},{scale:'1',opacity:1}],
      {duration:220,easing:'ease-out'});
  }
  function close() {
    if (!current) return;
    current.getAnimations().forEach(a=>a.cancel());
    layer.hidden = current.hidden = true;
    world.getAnimations().forEach(a=>a.cancel());
    world.style.transform = '';
    world.inert = false;
    current = null;
    chosen=-1;
    arrange();
    origin.focus({preventScroll:true});
  }
  $('#back').onclick = close;
  for (const [source, prop] of Object.entries({
    board:'tactics', 'fp-calculator':'machine', 'h-rack':'letters'
  })) {
    const trigger = $('#' + source);
    trigger.onclick = () => open(trigger, $('#' + prop));
  }
  const held = $('#held');
  let hand = '';
  function hold(id) {
    hand = id;
    for (const slot of bag.children) slot.setAttribute('aria-pressed', String(slot.dataset.item===id));
    held.hidden = !id;
    bag.classList.toggle('carrying',Boolean(id));
    bag.dataset.hand=id;
    if (id) held.src=icons[id].src;
  }
  function release() {
    if (!hand) return false;
    hold('');
    return true;
  }
  function follow(e) {
    const size=held.offsetWidth;
    const x=e.clientX + (e.clientX+size+8>innerWidth ? -size-6 : 6);
    const y=e.clientY - (e.pointerType==='touch' ? size+15 : size*.38);
    held.style.transform='translate('+Math.max(0,x)+'px,'+Math.max(0,Math.min(innerHeight-size,y))+'px)';
  }
  let drag;
  document.addEventListener('pointerdown',e=>{
    if (!e.isPrimary || e.button!==0) return;
    const slot=e.target.closest('[data-item]');
    if (slot) {
      drag={slot,x:e.clientX,y:e.clientY,id:e.pointerId};
      slot.setPointerCapture(e.pointerId);
    }
  });
  document.addEventListener('pointermove', e => {
    if (drag?.id===e.pointerId && !drag.moved && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5) {
      drag.moved=true;
      hold(drag.slot.dataset.item);
    }
    if (hand) follow(e);
  });
  document.addEventListener('pointerup', e=>{
    if (drag?.id!==e.pointerId) return;
    const {moved,slot}=drag;
    drag=null;
    if (!moved) return;
    const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.scene button,[data-item],[data-place]');
    const skip=event=>{event.stopImmediatePropagation();};
    slot.addEventListener('click',skip,{capture:true,once:true});
    setTimeout(()=>slot.removeEventListener('click',skip,true),350);
    if (target && target!==slot) {
      if (target.dataset.place) interact(target.dataset.place);
      else if (!use(target.dataset.item || target.id) && items.includes(target.id)) interact(target.id);
    }
  });
  document.addEventListener('pointercancel',()=>{drag=null;});
  document.addEventListener('click',e=>{
    if (hand && e.detail) follow(e);
  });
  function use(id) {
    if (!hand) return false;
    const target = hand + ':' + id;
    const action = {
      'disk:monitor':()=>inspect('drawer0'),
      'gear:clock':()=>open(clock,dial),
      'compass:h-map':()=>map(true),
      'wax:h-card':()=>{post.stamp();inspect('h-card');},
      'key:fp-window':()=>windowOpen(true),
      'bottle:fp-contract':()=>policy(true),
      'book:monitor': () => inspect($('#room').classList.contains('off') ? 'monitor' : 'book'),
      'fp-lens:fp-contract': () => policy(true),
      'fp-lens:h-map': () => map(true),
      'h-passport:h-map': passport,
      'h-stamp:h-passport': () => { state.stamped=true; save(); passport(); },
      'h-passport:h-stamp': () => { state.stamped=true; save(); passport(); },
      'h-stamp:h-card': () => { post.stamp(); inspect('h-card'); },
      'h-card:h-stamp': () => { post.stamp(); inspect('h-card'); },
      'h-card:h-box': deliver
    }[target];
    if (action) {
      release();
      action();
    }
    return Boolean(action);
  }
  function passport() {
    inspect('h-passport');
    if (state.stamped) $('#text').textContent += '\n\n☂　RaineyMisty · Hall 邮戳';
  }
  document.querySelector('main').addEventListener('click', e => {
    const target = e.target.closest('.scene button');
    if (target && hand && !target.dataset.place && !target.hasAttribute('data-drawer')) {
      if (!use(target.id) && items.includes(target.id)) interact(target.id);
      e.stopPropagation();
    }
    else if (e.target.matches('main,#near')) release();
  },true);
  $('#take-card').onclick = () => {
    $('#take-card').closest('dialog').close();
    if (state.locations['h-card']!=='bag') pickup('h-card');
    hold('h-card');
  };
  function deliver() {
    open($('#h-box'), $('#mailbox'));
    const card = $('#h-card img').cloneNode();
    $('#slot').append(card);
    if (!reduced.matches) card.animate([{translate:'0 80%',rotate:'-9deg'},{translate:'0 0',rotate:'0deg'}],400);
    post.post();
    state.locations['h-card']='h-card';
    render();
    setTimeout(()=>card.remove(),900);
  }
  $('#slot').onclick = () => inspect('h-box');
  $('#h-box').onclick = () => open($('#h-box'),$('#mailbox'));
  $('#h-map').onclick = () => map(false);
  $('#fp-contract').onclick = () => policy(false);
  function policy(magnified) {
    $('#policy').classList.toggle('read',magnified);
    $('#policy img').hidden = !magnified;
    open($('#fp-contract'),$('#policy'));
  }
  const islands = $('#islands');
  function map(magnified) {
    islands.classList.toggle('zoom',magnified);
    open($('#h-map'),islands);
  }
  islands.addEventListener('click',e=>{
    if (islands.classList.contains('zoom')) e.preventDefault();
  });
  function pan(e) {
    if (!islands.classList.contains('zoom')) return;
    const r = islands.getBoundingClientRect();
    islands.querySelector('img').style.transformOrigin =
      (e.clientX-r.x)/r.width*100 + '% ' + (e.clientY-r.y)/r.height*100 + '%';
  }
  islands.onpointerdown = islands.onpointermove = pan;

  const pane = $('#fp-window');
  function windowOpen(value) {
    pane.setAttribute('aria-expanded', String(value));
    $('#counter-slip').hidden = !value || !state.waiting;
  }
  pane.onclick = () => windowOpen(pane.getAttribute('aria-expanded') !== 'true');
  $('#counter-slip').onclick = () => {
    state.waiting = false;
    windowOpen(true);
    inspect('receipt');
  };

  const cells = [];
  let chosen = -1;
  const mail = ['world','guest','play'];
  const rack = $('#letters');
  function arrange() {
    cells.forEach((cell,i)=>{
      const letter = state.mail[i];
      cell.setAttribute('aria-pressed',String(i===chosen));
      cell.setAttribute('aria-label',letter ? ['万象之书','风车岛','游戏室'][mail.indexOf(letter)]+'来信，再点一次阅读' : '空格 '+(i+1));
      if (letter) {
        cell.dataset.letter = letter;
        const icon = $('#h-'+letter);
        icon.style.left = (7+i%3*31)+'%';
        icon.style.top = (19+Math.floor(i/3)*29.4)+'%';
      } else delete cell.dataset.letter;
    });
  }
  for(let i=0;i<9;i++) {
    const cell = document.createElement('button');
    cell.style.left = (8+i%3*31)+'%';
    cell.style.bottom = [67.6,38,7][Math.floor(i/3)]+'%';
    cell.onclick = () => {
      if (chosen===i) {
        inspect('h-'+state.mail[i]);
        chosen=-1;
      } else if (chosen!==-1) {
        [state.mail[i],state.mail[chosen]]=[state.mail[chosen],state.mail[i]];
        chosen=-1;
        save();
      } else if (state.mail[i]) chosen=i;
      arrange();
    };
    cells.push(cell);
    rack.append(cell);
  }
  arrange();

  function slots(container,name) {
    for(let i=0;i<2;i++) {
      const spot=document.createElement('button');
      register(name+'-'+i,spot);
      container.append(spot);
    }
  }
  function chest(id,prefix) {
    const cabinet=$('#'+id);
    function pull(row) {
      for(const child of cabinet.children) {
        const opened=child===row && !child.classList.contains('open');
        child.classList.toggle('open',opened);
        child.querySelector('.front').setAttribute('aria-expanded',String(opened));
        child.querySelector('.tray').inert=!opened;
      }
    }
    for(let i=0;i<3;i++) {
      const trigger=$('#'+prefix+i);
      const row=document.createElement('div');
      const front=document.createElement('button');
      const tray=document.createElement('div');
      row.className='drawer';
      row.dataset.source=trigger.id;
      front.className='front';
      front.setAttribute('aria-label',['上层抽屉','中层抽屉','下层抽屉'][i]);
      trigger.dataset.drawer='';
      front.append(trigger.querySelector('img').cloneNode());
      tray.className='tray';
      slots(tray,id+'-'+i);
      front.onclick=()=>{pull(row);frameDrawers(true);};
      row.append(tray,front);
      cabinet.append(row);
      trigger.onclick=()=>{
        pull(null);
        open(trigger,cabinet);
      };
    }
  }
  chest('drawers','drawer');
  chest('postal','h-drawer');
  const files=$('#files');
  const door=files.querySelector('.door');
  files.dataset.source='fp-cabinet';
  $('#fp-cabinet').dataset.drawer='';
  for(let i=0;i<3;i++) {
    const shelf=document.createElement('div');
    shelf.className='shelf';
    shelf.style.top=[9,36,64][i]+'%';
    slots(shelf,'files-'+i);
    files.append(shelf);
  }
  function swing(opened) {
    door.setAttribute('aria-expanded',String(opened));
    for(const shelf of files.querySelectorAll('.shelf')) shelf.inert=!opened;
  }
  door.onclick=()=>swing(door.getAttribute('aria-expanded')!=='true');
  $('#fp-cabinet').onclick=()=>{
    swing(false);
    open($('#fp-cabinet'),files);
  };
  restore();

  // Both views use the same fixed sockets and five position symbols.
  const names = ['上单','打野','中单','射手','辅助'];
  const symbols = [
    'M4 19V4H19L15 8H8V15Z',
    'M12 20Q11 10 5 5M12 20Q13 10 19 5M12 13V3',
    'M5 19L19 5M5 11V5H11M13 19H19V13',
    'M4 5Q20 12 4 19L10 12ZM9 12H21M17 8L21 12L17 16',
    'M3 6L12 10L21 6L17 13H14L12 20L10 13H7ZM12 4V5'
  ];
  for(let i=0;i<10;i++) {
    const piece=document.createElement('button');
    const small=document.createElement('span');
    for (const el of [piece,small]) {
      el.className=i<5?'magnet blue':'magnet red';
      el.style.left=i<5?'20.5%':'79.5%';
      el.style.top=(35+i%5*11.6)+'%';
    }
    function paint() {
      const role=state.roles[i];
      piece.setAttribute('aria-label',(i<5?'蓝方':'红方')+names[role]+'，切换位置');
      piece.innerHTML=small.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+symbols[role]+'"/></svg>';
    }
    piece.onclick=()=>{ state.roles[i]=(state.roles[i]+1)%5; paint(); save(); };
    paint();
    $('#board').append(small);
    $('#tactics').append(piece);
  }

  const dial=$('#dial');
  const clock=$('#clock');
  // The carving in the lower drawer uses the same two arrow shapes.
  const combination=[8,2];
  function paintDial() {
    const aligned=combination.every((value,i)=>state.arrows[i]===value);
    if (aligned && !dial.classList.contains('aligned') && current===dial) chime();
    for(const face of [dial,clock]) {
      face.classList.toggle('aligned',aligned);
      face.querySelector('.hour').style.rotate=state.arrows[0]*30+'deg';
      face.querySelector('.minute').style.rotate=state.arrows[1]*30+'deg';
    }
    clock.setAttribute('aria-label','机关钟，指向'+state.arrows.map(n=>n||12).join('和'));
  }
  for(const face of [dial,clock]) {
    ['hour','minute'].forEach((kind,i)=>{
      const arrow=document.createElement(face===dial?'button':'i');
      arrow.className=kind;
      arrow.setAttribute('aria-label',i?'转动红箭头':'转动黑箭头');
      arrow.innerHTML='<svg viewBox="0 0 48 180" preserveAspectRatio="none" aria-hidden="true"><path d="M24 3L44 55 30 46 28 147 37 161 24 177 11 161 20 147 18 47 4 55Z"/></svg>';
      if (face===dial) arrow.onclick=()=>{
        state.arrows[i]=(state.arrows[i]+1)%12;
        paintDial();
        save();
      };
      face.append(arrow);
    });
  }
  const carving=document.createElement('div');
  carving.className='carving';
  for(const [i,arrow] of [...dial.children].entries()) {
    const mark=document.createElement('i');
    mark.className=arrow.className;
    mark.style.rotate=combination[i]*30+'deg';
    mark.append(arrow.firstChild.cloneNode(true));
    carving.append(mark);
  }
  $('#drawers .drawer:last-child .tray').prepend(carving);
  paintDial();
  clock.onclick=()=>open(clock,dial);

  const machine = $('#machine');
  const slip = $('#receipt');
  const crank = $('#crank');
  let digits = '', printed = '';
  function type(key) {
    if (key === 'C') digits = '';
    else if (key === '←') digits = digits.slice(0,-1);
    else if (digits.length < 6) digits = (digits + key).replace(/^0+(?=\d)/,'');
    machine.querySelector('output').textContent = '$' + (digits || '0');
  }
  for (const key of '789456123C0←') {
    const cap = document.createElement('button');
    cap.textContent = key;
    if (key==='←' || key==='C') cap.setAttribute('aria-label', key==='←' ? '退格' : '清空');
    cap.onclick = () => type(key);
    machine.querySelector('.keys').append(cap);
  }
  crank.onclick = () => {
    printed = digits;
    slip.querySelector('strong').textContent = '$' + (printed || '120');
    slip.disabled = false;
    type('C');
    if (!reduced.matches) {
      crank.querySelector('svg').animate([{transform:'scaleY(1)'},{transform:'scaleY(-.75)'},{transform:'scaleY(1)'}],430);
      slip.animate([{clipPath:'inset(95% 0 0)',translate:'0 24%'},{clipPath:'inset(0)',translate:'0 0'}],440);
    }
  };
  slip.onclick = () => inspect('receipt', printed ?
    ['账单　$' + printed, 'fp-calculator', 'Fineprint · 模拟账单\n\n手动录入金额　$' + printed] : null);
  return {
    get active() { return Boolean(current); },
    close, release,
    ring() { state.waiting = true; windowOpen(true); },
    keydown(e) {
      if (current !== machine) return;
      if (/^\d$/.test(e.key)) {
        type(e.key);
        crank.focus({preventScroll:true});
      } else if (e.key==='Backspace') type('←');
      else if (e.key==='Delete') type('C');
      else return;
      e.preventDefault();
    }
  };
}
