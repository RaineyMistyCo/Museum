function createCloseups(inspect, post, chime, town) {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const layer = $('#near');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const storageKey = 'museum.props.v1';
  let saved;
  try { saved = JSON.parse(localStorage.getItem(storageKey)); } catch {}
  const bag = $('#inventory');
  const statue = $('#marble');
  const ink = $('#inkwell');
  const feather = $('#quill');
  const findScope = $('#hidden-scope');
  const bench = $('#workbench');
  const fitting = $('#fitting');
  const items = ['book','fp-lens','h-stamp','h-passport','h-card'];
  const props = {
    winder:['发条钥匙',null], disk:['软盘','drawers-0-0'], gear:['齿轮','drawers-1-1'],
    key:['黄铜钥匙','drawers-2-0'], silver:['银钥匙','files-2-0'],
    brass:['铜章','files-0-0'], coin:['雨云币','files-3-0'], bottle:['玻璃瓶','files-1-1'],
    wax:['封蜡','postal-0-0'], compass:['指南针','postal-2-1']
  };
  const icons = {};
  const places = new Map();
  const state = {
    roles: Array.from({length:10},(_,i)=>[0,1,2,3,4].includes(saved?.roles?.[i])?saved.roles[i]:i%5),
    arrows: [0,1].map(i=>Number.isInteger(saved?.arrows?.[i]) ? saved.arrows[i]%12 : [10,0][i]),
    stamped: Boolean(saved?.stamped),
    moved: Boolean(saved?.moved),
    // Earlier saves stored the whole magnifier in the telescope.
    assembled: Boolean(saved?.locations?.scope && (saved.assembled || saved.locations['fp-lens']==='scope')),
    unlocked: ['key','silver'].filter(id=>saved?.unlocked?.includes?.(id)),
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
      pickup(occupant);
    }
  }
  function render() {
    bag.replaceChildren();
    findScope.hidden = !state.moved || Boolean(state.locations.scope);
    const ready = state.assembled;
    icons['fp-lens'].src = ready ? 'assets/props/magnifier-frame.webp' : 'assets/props/magnifier.webp';
    icons['fp-lens'].alt = ready ? '空放大镜框' : '放大镜';
    const magnifier = $('#fp-lens img');
    magnifier.src = icons['fp-lens'].src;
    magnifier.alt = '拾取'+icons['fp-lens'].alt;
    icons.scope.src = ready ? 'assets/props/spyglass-full.webp?v=2' : 'assets/props/spyglass.webp?v=2';
    icons.scope.alt = ready ? '使用望远镜' : '查看缺少镜片的望远镜';
    bench.querySelector('img').src = icons.scope.src;
    bench.querySelector('img').alt = icons.scope.alt;
    bench.classList.toggle('assembled',ready);
    $('#raise').hidden = !ready;
    $('#socket').hidden = ready;
    const dipped = state.locations.feather === 'inkwell';
    ink.classList.toggle('full',dipped);
    ink.querySelector('img').src = dipped ? 'assets/props/inkwell-full.webp' : 'assets/props/inkwell.webp?v=2';
    ink.disabled = !dipped && hand !== 'feather';
    ink.setAttribute('aria-label', dipped ? '取出黑羽毛' : '墨水瓶');
    feather.hidden = state.locations.feather !== 'bench' || !$('#drifting').hidden;
    for(const [place,button] of places) {
      button.replaceChildren();
      button.removeAttribute('data-occupant');
      button.setAttribute('aria-label','放下道具');
      if (items.includes(place)) button.hidden=true;
    }
    for(const [id,place] of Object.entries(state.locations)) {
      if (place==='inkwell' || place==='bench') continue;
      const icon=icons[id].cloneNode();
      const original=items.includes(id) && place===id;
      if (items.includes(id)) $('#'+id).hidden=!original;
      if (original) continue;
      if (place==='bag') {
        const slot=document.createElement('button');
        slot.dataset.item=id;
        slot.setAttribute('aria-pressed',String(hand===id));
        slot.onclick=event=>{
          if (hand && use(id)) return;
          if (id==='scope') return viewScope(slot,event);
          if (id==='h-card') return editCard();
          if (hand===id) return release();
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
    state.locations[id]='bag';
    render();
    const slot=$('[data-item="'+id+'"]');
    slot.focus({preventScroll:true});

  }
  function restore() {
    for(const id of items) {
      const source=$('#'+id);
      icons[id]=source.querySelector('img').cloneNode();
      icons[id].alt=icons[id].alt.replace('拾取','');
      source.onclick=()=>interact(id);
      const spot=document.createElement('button');
      spot.className='table-spot';
      const style=getComputedStyle(source);
      for(const name of ['--x','--y','--w']) spot.style.setProperty(name,style.getPropertyValue(name));
      spot.style.aspectRatio={book:1.55,'h-card':2,'fp-lens':1.55,'h-stamp':.85,'h-passport':1.25}[id];
      source.after(spot);
      register(id,spot);
    }
    for(const [id,[name]] of Object.entries(props)) {
      const img=new Image();
      img.src='assets/props/'+id+'.webp';
      img.alt=name;
      icons[id]=img;
    }
    icons.feather = feather.querySelector('img').cloneNode();
    icons.scope = findScope.querySelector('img').cloneNode();
    findScope.onclick = () => pickup('scope');
    icons.feather.alt = '黑羽毛';
    feather.onclick = () => pickup('feather');
    ink.onclick = () => {
      if (state.locations.feather==='inkwell') pickup('feather');
    };
    statue.classList.toggle('moved',state.moved);
    const used=new Set();
    for(const id of Object.keys(icons)) {
      if (['winder','feather','scope'].includes(id) && !saved?.locations?.[id]) continue;
      const fallback=props[id]?.[1] || id;
      let place=saved?.locations?.[id] ?? (saved?.items?.includes?.(id)?'bag':fallback);
      // Old saves could have stored the only key behind a newly locked door.
      if (id==='key' && !state.unlocked.includes(id) && /^files-[23]-/.test(place)) place='bag';
      if (id==='key' && saved?.unlocked===undefined && place==='files-0-0') place=fallback;
      const featherSpot = id==='feather' && (place==='inkwell' || place==='bench');
      if (id==='fp-lens' && place==='scope') place='bag';
      if (place!=='bag' && !featherSpot && (used.has(place) || (!places.has(place) || (place==='h-card' && id!=='h-card')))) place='bag';
      state.locations[id]=place;
      used.add(place);
    }
    render();
  }

  let origin, current;
  const world = $('.world');
  function frameDrawers() {
    if (!current?.classList.contains('chest')) return;
    const cupboard=current.id==='files';
    const rows=cupboard ? [current] : [...current.children];
    world.style.transform='';
    const rects=rows.map(row=>$('#'+row.dataset.source).getBoundingClientRect());
    const first=rects[0];
    const height=rects.at(-1).bottom-first.top;
    const bounds=layer.getBoundingClientRect();
    // Frame the full extension of the bottom drawer once. Pulling a handle never moves the camera.
    const extent=height+(cupboard?0:rects.at(-1).height*2.12);
    const zoom=Math.min(bounds.width*(cupboard ? .52:.65)/first.width,bounds.height*.66/extent);
    const width=first.width*zoom;
    const left=(bounds.width-width)/2-(cupboard?width*.32:0);
    const top=Math.min(bounds.height*(cupboard ? .49 : .516)-extent*zoom/2,
      $('#back').getBoundingClientRect().top-extent*zoom-7);
    const x=left-first.left*zoom, y=top-first.top*zoom;
    const transform='translate('+x+'px,'+y+'px) scale('+zoom+')';
    world.style.transform=transform;
    world.inert=true;
    Object.assign(current.style,{left:left+'px',top:top+'px',width:width+'px',height:height*zoom+'px'});
    if (!cupboard) rows.forEach((row,i)=>{
      row.style.top=(rects[i].top-first.top)*zoom+'px';
      row.style.height=rects[i].height*zoom+'px';
    });
  }
  window.addEventListener('resize',()=>frameDrawers());
  function open(button, prop) {
    origin = button;
    current = prop;
    layer.hidden = prop.hidden = false;
    $('#back').focus({preventScroll:true});
    if (prop.classList.contains('chest')) return frameDrawers();
  }
  function close() {
    if (!current) return;
    if (current===bench) finishMount();
    if (current.id === 'lake-view') $('#lake').append($('#painting'));
    current.getAnimations().forEach(a=>a.cancel());
    layer.hidden = current.hidden = true;
    world.getAnimations().forEach(a=>a.cancel());
    world.style.transform = '';
    world.inert = false;
    const editing=current.id==='postcard';
    current = null;
    chosen=-1;
    arrange();
    origin.focus({preventScroll:true});
    if (editing) hold('h-card');
  }
  $('#back').onclick = close;
  function viewScope(slot,event) {
    if (current) close();
    release();
    if (state.assembled) town.look(event.pointerType || (event.sourceCapabilities?.firesTouchEvents ? 'touch' : 'mouse'));
    else open(slot,bench);
  }
  function fitLens() {
    if (current!==bench || state.assembled || state.locations['fp-lens']!=='bag') return;
    state.assembled=true;
    render();
    origin=$('[data-item=scope]');
    if (!reduced.matches) {
      bench.querySelector('img').src=findScope.querySelector('img').src;
      fitting.hidden=false;
    }
  }
  function finishMount() {
    fitting.hidden=true;
    bench.querySelector('img').src=icons.scope.src;
  }
  fitting.onanimationend=e=>{ if (e.animationName==='mount') finishMount(); };
  $('#raise').onclick=event=>viewScope(origin,event);
  $('#socket').onclick=()=>use('socket');
  $('#inspect-lake').onclick = () => {
    $('#lake-view').append($('#painting'));
    open($('#inspect-lake'), $('#lake-view'));
  };
  for (const [source, prop] of Object.entries({
    board:'tactics', 'h-rack':'letters'
  })) {
    const trigger = $('#' + source);
    trigger.onclick = () => open(trigger, $('#' + prop));
  }
  const held = $('#held');
  let hand = '';
  function hold(id) {
    hand = id;
    $('#nose').disabled = id!=='feather' || state.moved;
    ink.disabled = id!=='feather' && state.locations.feather!=='inkwell';
    for (const slot of bag.children) slot.setAttribute('aria-pressed', String(slot.dataset.item===id));
    held.hidden = !id;
    bag.classList.toggle('carrying',Boolean(id));
    bag.dataset.hand=id;
    $('#postcard').classList.toggle('inking',id==='h-stamp');
    if (id) {
      held.firstElementChild.src=icons[id].src;
      held.classList.toggle('postmarked',id==='h-card' && post.sealed);
    }
  }
  function release() {
    if (!hand) return false;
    hold('');
    return true;
  }
  function follow(e) {
    held.style.transform='translate('+e.clientX+'px,'+e.clientY+'px) translate(-50%,-50%)';
  }
  let drag;
  document.addEventListener('pointerdown',e=>{
    if (!e.isPrimary || e.button!==0) return;
    const slot=e.target.closest('[data-item]');
    if (slot && (slot.dataset.item!=='scope' || state.assembled)) {
      drag={slot,x:e.clientX,y:e.clientY,id:e.pointerId};
      slot.setPointerCapture(e.pointerId);
    }
  });
  document.addEventListener('pointermove', e => {
    if (drag?.id===e.pointerId && !drag.moved && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5) {
      // A small slip within the telescope button is still a request to look.
      if (drag.slot.dataset.item==='scope') {
        const box=drag.slot.getBoundingClientRect();
        if (e.clientX>=box.left && e.clientX<=box.right && e.clientY>=box.top && e.clientY<=box.bottom) return;
      }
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
    const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.scene button,[data-item],[data-place],#files .door,#postcard,#socket');
    if (target===slot && slot.dataset.item==='scope') {
      release();
      return;
    }
    const skip=event=>{event.stopImmediatePropagation();};
    slot.addEventListener('click',skip,{capture:true,once:true});
    setTimeout(()=>slot.removeEventListener('click',skip,true),350);
    if (target && target!==slot) {
      if (target.matches('#files .door')) target.click();
      else if (target.id==='postcard' && hand==='h-stamp') stampCard();
      else if (target.dataset.place) interact(target.dataset.place);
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
      'fp-lens:socket': fitLens,
      'scope:fp-contract': state.assembled ? ()=>policy(true) : null,
      'scope:h-map': state.assembled ? ()=>map(true) : null,
      'feather:nose': sneeze,
      'feather:inkwell': () => {
        state.locations.feather='inkwell';
        render();
      },
      'disk:monitor':()=>inspect('drawer0'),
      'gear:clock':()=>open(clock,dial),
      'winder:clock':()=>{open(clock,dial);chime();},
      'compass:h-map':()=>map(true),
      'bottle:fp-contract':()=>policy(true),
      'book:monitor': () => inspect($('#room').classList.contains('off') ? 'monitor' : 'book'),
      'fp-lens:fp-contract': state.assembled ? null : () => policy(true),
      'fp-lens:h-map': state.assembled ? null : () => map(true),
      'h-passport:h-map': passport,
      'h-stamp:h-passport': () => { state.stamped=true; save(); passport(); },
      'h-passport:h-stamp': () => { state.stamped=true; save(); passport(); },
      'h-stamp:h-card': stampCard,
      'h-card:h-stamp': stampCard,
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
  function sneeze() {
    if (state.moved) return;
    state.moved = true;
    findScope.hidden = false;
    save();
    if (!reduced.matches) {
      statue.classList.add('sneezing');
      statue.onanimationend = statue.onanimationcancel = event => {
        if (event.target===statue) statue.classList.remove('sneezing');
      };
    }
    statue.classList.add('moved');
  }
  document.querySelector('main').addEventListener('click', e => {
    if (hand==='h-stamp' && e.target.closest('#postcard')) {
      e.preventDefault();
      e.stopPropagation();
      stampCard();
      return;
    }
    const target = e.target.closest('.scene button');
    if (target && hand && !target.dataset.place && !target.hasAttribute('data-drawer')) {
      if (!use(target.id) && items.includes(target.id)) interact(target.id);
      e.stopPropagation();
    }
    else if (e.target.matches('main,#near')) release();
  },true);
  function editCard() {
    release();
    if (current===$('#postcard')) return close();
    if (current) close();
    if (state.locations['h-card']!=='bag') pickup('h-card');
    open($('[data-item=h-card]'),$('#postcard'));
  }
  function stampCard() {
    release();
    post.stamp();
    if (current!==$('#postcard')) editCard();
  }
  const notice=$('#mailbox [role=status]');
  function mailbox(message='') {
    notice.textContent=message;
    $('#mailbox a').hidden=!postOffice.pending();
    open($('#h-box'),$('#mailbox'));
  }
  function deliver() {
    const error=post.post();
    if (error) return mailbox(error);
    mailbox('已投进邮筒');
    const card = document.createElement('span');
    card.className='postmarked';
    card.append(icons['h-card'].cloneNode());
    $('#slot').append(card);
    if (!reduced.matches) {
      card.animate([
        {translate:'0 0',clipPath:'inset(0)'},
        {translate:'0 -100%',clipPath:'inset(100% 0 0)'}
      ],{delay:250,duration:400,fill:'forwards',easing:'ease-in'});
    }
    state.locations['h-card']='h-card';
    render();
    setTimeout(()=>card.remove(),900);
  }
  $('#slot').onclick = () => inspect('h-box');
  $('#h-box').onclick = () => mailbox();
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
  pane.onclick=()=>pane.setAttribute('aria-expanded',String(pane.getAttribute('aria-expanded')!=='true'));
  $('#counter-slip').onclick=()=>{
    $('#counter-slip').hidden=true;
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
      front.onclick=()=>pull(row);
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
  const cabinet=$('#fp-cabinet');
  files.dataset.source=cabinet.id;
  cabinet.dataset.drawer='';
  const locks=[null,null,'key','silver'];
  const resetLocks=$('#reset-locks');
  const doors=locks.map((key,i)=>{
    const door=document.createElement('button');
    const shelf=document.createElement('div');
    const miniature=document.createElement('span');
    door.className=miniature.className='door';
    door.innerHTML='<img src="assets/props/locker-door.webp" alt="">';
    miniature.append(door.firstChild.cloneNode());
    shelf.className='shelf';
    for (const part of [door,shelf,miniature]) part.style.top=[6,28,48.8,69.5][i]+'%';
    slots(shelf,'files-'+i);
    cabinet.append(miniature);
    files.append(shelf,door);
    function show(open) {
      const locked=key && !state.unlocked.includes(key);
      for (const panel of [door,miniature]) {
        panel.dataset.lock=key || '';
        panel.dataset.locked=String(Boolean(locked));
      }
      resetLocks.hidden=!state.unlocked.length;
      door.setAttribute('aria-expanded',String(open));
      door.setAttribute('aria-label','第'+(i+1)+'格'+(locked?'，需要'+props[key][0]:open?'，关门':key?'，已解锁，开门':'，开门'));
      shelf.hidden=!open;
    }
    door.onclick=()=>{
      if (key && !state.unlocked.includes(key)) {
        if (hand!==key) return;
        state.unlocked.push(key);
        release();
        save();
      }
      show(door.getAttribute('aria-expanded')!=='true');
    };
    show(false);
    return show;
  });
  resetLocks.onclick=()=>{
    $('#menu').close();
    release();
    state.unlocked=[];
    for (const key of locks.filter(Boolean)) {
      const home=props[key][1];
      const other=Object.keys(state.locations).find(id=>state.locations[id]===home);
      if (other && other!==key) state.locations[other]='bag';
      state.locations[key]=home;
    }
    doors.forEach(show=>show(false));
    render();
  };
  cabinet.onclick=()=>{
    doors.forEach(show=>show(false));
    open(cabinet,files);
  };
  restore();
  // Any saved feather, including one in an older inventory, means the bird has flown.
  const restoreDusk = createDusk(Boolean(state.locations.feather), () => {
    state.locations.feather = 'bench';
    save();
  }, town.restorePainting);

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
  const combination=[8,2];
  const arrows=['hour','minute'];
  const reward=document.createElement('button');
  reward.className='clock-key';
  reward.append(icons.winder.cloneNode());
  reward.setAttribute('aria-label','拾取发条钥匙');
  reward.onclick=()=>{
    reward.hidden=true;
    pickup('winder');
  };
  function paintDial() {
    const aligned=combination.every((n,i)=>state.arrows[i]===n);
    reward.hidden=!aligned || Boolean(state.locations.winder);
    if (aligned && !dial.classList.contains('aligned') && current===dial) chime();
    for(const face of [dial,clock]) {
      face.classList.toggle('aligned',aligned);
      arrows.forEach((kind,i)=>{
        const angle=state.arrows[i]*30;
        face.querySelector('.needle-'+kind).setAttribute('transform','rotate('+angle+' 100 100)');
        if (face===dial) {
          const tip=face.querySelector('.'+kind);
          const radius=i?32:19;
          tip.style.left=50+radius*Math.sin(angle*Math.PI/180)+'%';
          tip.style.top=50-radius*Math.cos(angle*Math.PI/180)+'%';
        }
      });
    }
    clock.setAttribute('aria-label','机关钟，指向'+state.arrows.map(n=>n||12).join('和'));
  }
  for (const face of [dial,clock]) {
    face.innerHTML=`<svg viewBox="0 0 200 200" aria-hidden="true" stroke="#21140c" stroke-linejoin="round">
      <circle cx="60" cy="123" r="2.4" fill="#241d15"/>
      <circle cx="140" cy="77" r="2.4" fill="#9e3d27"/>
      <path class="needle-minute" fill="#a44a31" d="M100 33L106 52 101.5 48 102 100H98L98.5 48 94 52Z"/>
      <path class="needle-hour" fill="#30261b" d="M100 55L108 72 102 69 103 100H97L98 69 92 72Z"/>
      <circle cx="100" cy="100" r="5.4" fill="#b28949"/>
    </svg>`;
  }
  arrows.forEach((kind,i)=>{
    const button=document.createElement('button');
    button.className=kind;
    button.setAttribute('aria-label',i?'转动红箭头':'转动黑箭头');
    button.onclick=()=>{
      state.arrows[i]=(state.arrows[i]+1)%12;
      paintDial();
      save();
    };
    dial.append(button);
  });
  dial.append(reward);
  paintDial();
  clock.onclick=()=>open(clock,dial);

  const machine = $('#machine');
  const slip = $('#receipt');
  const crank = $('#crank');
  let digits = '', printed = '';
  $('#fp-calculator').onclick=()=>{
    slip.disabled=true;
    open($('#fp-calculator'),machine);
  };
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
    ['账单　$' + printed, 'counter-slip', 'Fineprint · 模拟账单\n\n手动录入金额　$' + printed] : null);
  return {
    get active() { return Boolean(current); },
    view() {
      const view = {
        night:$('main').classList.contains('night'),
        cage:$('#cage-door').getAttribute('aria-expanded')==='true'
      };
      if (!current) return view;
      view.prop=current.id;
      view.zoom=current.classList.contains('read') || current.classList.contains('zoom');
      if (current.classList.contains('chest')) {
        view.opened=[...current.querySelectorAll('[aria-expanded]')].map(el=>el.getAttribute('aria-expanded')==='true');
      }
      if (current===machine && !slip.disabled) view.printed=printed;
      return view;
    },
    restoreView(view) {
      restoreDusk(view);
      // Restore presentation only. Never repeat a pickup, stamp, unlock or delivery.
      const sources = {
        tactics:'board', letters:'h-rack', dial:'clock', machine:'fp-calculator',
        drawers:'drawer0', postal:'h-drawer0', files:'fp-cabinet',
        mailbox:'h-box', 'lake-view':'inspect-lake', islands:'h-map', policy:'fp-contract'
      };
      const id=view.prop;
      if (id==='workbench' || id==='postcard') {
        const slot=$(id==='workbench'?'[data-item=scope]':'[data-item=h-card]');
        if (slot) open(slot,document.getElementById(id));
        return;
      }
      if (!Object.hasOwn(sources,id)) return;
      const source=document.getElementById(sources[id]);
      if (source.closest('.scene').hidden) return;
      if (id==='policy') policy(Boolean(view.zoom));
      else if (id==='islands') map(Boolean(view.zoom));
      else source.onclick();
      if (id==='machine' && typeof view.printed==='string') {
        printed=view.printed;
        slip.querySelector('strong').textContent='$'+(printed || '120');
        slip.disabled=false;
      }
      if (id==='files') doors.forEach((show,i)=>show(Boolean(view.opened?.[i]) && (!locks[i] || state.unlocked.includes(locks[i]))));
      if (id==='drawers' || id==='postal') {
        const row=current.children[view.opened?.indexOf(true)];
        if (row) row.querySelector('.front').click();
      }
    },
    close, release,
    ring() { $('#counter-slip').hidden=false; },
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
