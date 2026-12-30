function createCloseups(inspect, post) {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const layer = $('#near');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const storageKey = 'museum.props.v1';
  let saved;
  try { saved = JSON.parse(localStorage.getItem(storageKey)); } catch {}
  const bag = $('#inventory');
  const items = ['book', 'fp-lens', 'h-stamp', 'h-passport', 'h-card'];
  const collected = new Set();
  const state = {
    roles: Array.from({length:10},(_,i)=>[0,1,2,3,4].includes(saved?.roles?.[i])?saved.roles[i]:i%5),
    time: Number.isInteger(saved?.time) ? saved.time : 600,
    stamped: Boolean(saved?.stamped),
    sheet: saved?.sheet,
    mail: Array.isArray(saved?.mail) && saved.mail.length===9 &&
      saved.mail.filter(Boolean).sort().join(',')==='guest,play,world' ? saved.mail : ['world',null,null,null,'guest',null,null,null,'play']
  };
  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify({items:[...collected], ...state}));
    } catch { /* The current visit still works without storage. */ }
  }

  const bagClick = id => {
    if (hand===id) return release();
    if (hand && [hand,id].includes('h-stamp') && [hand,id].some(item=>['h-card','h-passport'].includes(item))) return use(id);
    hold(id);
  };
  function pickup(id, restoring) {
    const source = $('#' + id);
    const from = source.getBoundingClientRect();
    const slot = document.createElement('button');
    const icon = source.querySelector('img').cloneNode();
    icon.alt = icon.alt.replace('拾取','选中');
    slot.dataset.item = id;
    slot.append(icon);
    slot.onclick = () => bagClick(id);
    slot.setAttribute('aria-pressed','false');
    bag.append(slot);
    bag.hidden = false;
    source.hidden = true;
    collected.add(id);
    if (restoring) return;
    slot.focus({preventScroll:true});
    save();
    if (!reduced.matches) {
      const to = slot.getBoundingClientRect();
      const dx = from.left + (from.width - to.width) / 2 - to.left;
      const dy = from.top + (from.height - to.height) / 2 - to.top;
      icon.animate([{transform:'translate(' + dx + 'px,' + dy + 'px) scale(1.4)'},{transform:'none'}],
        {duration:410,easing:'ease-in-out'});
    }
  }
  for (const id of items.slice(0,4)) $('#' + id).onclick = () => pickup(id, false);
  if (Array.isArray(saved?.items)) {
    for (const id of new Set(saved.items)) if (items.includes(id)) pickup(id, true);
  }

  let origin, current;
  const world = $('.world');
  function frameDrawers(animate=false) {
    if (!current?.classList.contains('chest')) return;
    world.style.transform = '';
    const rows = [...current.children];
    const rects = rows.map(row => $('#'+row.querySelector('.sheet').dataset.source).getBoundingClientRect());
    const first = rects[0];
    const height = rects.at(-1).bottom - first.top;
    const bounds = layer.getBoundingClientRect();
    const zoom = Math.min(bounds.width*.73/first.width, bounds.height*.54/height);
    const left = (bounds.width-first.width*zoom)/2;
    const top = bounds.height*.45-height*zoom/2;
    const x = left-first.left*zoom, y = top-first.top*zoom;
    const transform = 'translate('+x+'px,'+y+'px) scale('+zoom+')';
    world.style.transform = transform;
    world.inert = true;
    Object.assign(current.style,{left:left+'px',top:top+'px',width:first.width*zoom+'px',height:height*zoom+'px'});
    rows.forEach((row,i)=>{
      row.style.top = (rects[i].top-first.top)*zoom+'px';
      row.style.height = rects[i].height*zoom+'px';
    });
    if (animate && !reduced.matches) {
      const timing={duration:320,easing:'ease-out'};
      world.animate([{transform:'none'},{transform}],timing);
      current.animate([{transform:'translate('+(first.left-left)+'px,'+(first.top-top)+'px) scale('+1/zoom+')'},{transform:'none'}],timing);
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
    if (id==='sheet') held.src='assets/fineprint/eob.png';
    else if (id) held.src = $('#' + id + ' img').src;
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
    const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.scene button,[data-item]');
    const skip=event=>{event.stopImmediatePropagation();};
    slot.addEventListener('click',skip,{capture:true,once:true});
    setTimeout(()=>slot.removeEventListener('click',skip,true),350);
    if (target && target!==slot) use(target.dataset.item || target.id);
  });
  document.addEventListener('pointercancel',()=>{drag=null;});
  document.addEventListener('click',e=>{
    if (hand && e.detail) follow(e);
  });
  function use(id) {
    if (!hand) return false;
    if (hand==='sheet') {
      const paper = papers.get(state.sheet);
      if (paper && (id===paper.destination || id===state.sheet)) {
        const source = state.sheet;
        release();
        storeSheet(null);
        if (id===source) inspect(source);
        else if (id==='monitor') inspect('book',['训练笔记','book',paper.sheet.textContent+' · 写下下一局的练习目标。','notes']);
        else if (id==='fp-window') {
          windowOpen(true);
          inspect(source==='fp-file0' ? 'receipt' : source);
        } else inspect('h-box');
      }
      return true;
    }
    const target = hand + ':' + id;
    const action = {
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
    return true;
  }
  function passport() {
    inspect('h-passport');
    if (state.stamped) $('#text').textContent += '\n\n☂　RaineyMisty · Hall 邮戳';
  }
  document.querySelector('main').addEventListener('click', e => {
    const target = e.target.closest('.scene button');
    if (target && use(target.id)) e.stopPropagation();
    else if (e.target.matches('main,#near')) release();
  },true);
  $('#take-card').onclick = () => {
    $('#take-card').closest('dialog').close();
    if (!collected.has('h-card')) pickup('h-card', false);
    hold('h-card');
  };
  function deliver() {
    open($('#h-box'), $('#mailbox'));
    const card = $('#h-card img').cloneNode();
    $('#slot').append(card);
    if (!reduced.matches) card.animate([{translate:'0 80%',rotate:'-9deg'},{translate:'0 0',rotate:'0deg'}],400);
    post.post();
    collected.delete('h-card');
    $('[data-item="h-card"]').remove();
    bag.hidden = !bag.childElementCount;
    $('#h-card').hidden = false;
    save();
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

  const papers = new Map();
  const paperSlot = document.createElement('button');
  paperSlot.dataset.item = 'sheet';
  paperSlot.innerHTML = '<img src="assets/fineprint/eob.png" alt="">';
  paperSlot.onclick = () => bagClick('sheet');
  function storeSheet(id) {
    state.sheet = id;
    const paper = papers.get(id);
    paperSlot.remove();
    for (const [key, entry] of papers) {
      entry.sheet.hidden = key===id || !entry.sheet.parentElement.classList.contains('open');
    }
    if (paper) {
      paperSlot.setAttribute('aria-label',paper.sheet.textContent);
      bag.append(paperSlot);
    }
    bag.hidden = !bag.childElementCount;
    save();
  }
  function offerSheet(id) {
    const button = $('#take-sheet');
    const paper = papers.get(id);
    button.hidden = !paper;
    if (!paper) return;
    button.textContent = '拿到' + ({monitor:'电脑', 'fp-window':'窗口', 'h-box':'邮筒'})[paper.destination] + '去';
    button.onclick = () => {
      button.closest('dialog').close();
      close();
      storeSheet(id);
      hold('sheet');
    };
  }
  // Each drawer reveals a separate sheet. Its handle always stays in reach.
  function chest(selector, prefix, labels) {
    const cabinet = $(selector);
    function pull(row) {
      const previous = cabinet.querySelector('.open');
      if (previous) {
        previous.classList.remove('open');
        previous.querySelector('.front').setAttribute('aria-expanded', 'false');
        previous.querySelector('.sheet').hidden = true;
      }
      if (row && row !== previous) {
        row.classList.add('open');
        row.querySelector('.front').setAttribute('aria-expanded', 'true');
        const sheet = row.querySelector('.sheet');
        sheet.hidden = sheet.dataset.source===state.sheet;
      }
    }
    labels.forEach((label, i) => {
      const trigger = $('#' + prefix + i);
      const row = document.createElement('div');
      const front = document.createElement('button');
      const sheet = document.createElement('button');
      row.className = 'drawer';
      front.className = 'front';
      front.setAttribute('aria-label', trigger.querySelector('img').alt);
      front.setAttribute('aria-expanded','false');
      trigger.dataset.drawer = '';
      front.append(trigger.querySelector('img').cloneNode());
      sheet.className = 'sheet';
      sheet.textContent = label;
      sheet.dataset.source = trigger.id;
      papers.set(trigger.id,{sheet, destination:prefix==='drawer'?'monitor':prefix==='fp-file'?'fp-window':'h-box'});
      sheet.hidden = true;
      front.onclick = () => pull(row);
      sheet.onclick = () => inspect(trigger.id);
      row.append(front, sheet);
      cabinet.append(row);
      trigger.onclick = () => {
        pull(null);
        open(trigger, cabinet);
        pull(row);
      };
    });
  }
  chest('#drawers', 'drawer', ['选人手记', '教练手记', '训练手记']);
  chest('#files', 'fp-file', ['Aurora', 'Mosaic', '治疗费用', '核算方法']);

  chest('#postal', 'h-drawer', ['名片','邮局手记','回程船票']);
  if (papers.has(state.sheet)) storeSheet(state.sheet);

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
  for (const face of [dial,clock]) {
    for(let i=1;i<=12;i++) {
      const n=document.createElement('span');
      n.textContent=i;
      n.style.left=(50+37*Math.sin(i*Math.PI/6))+'%';
      n.style.top=(50-37*Math.cos(i*Math.PI/6))+'%';
      face.append(n);
    }
    for(const kind of ['hour','minute']) {
      const hand=document.createElement(face===dial?'button':'i');
      hand.className=kind;
      hand.setAttribute('aria-label',kind==='hour'?'拨动时针':'拨动分针');
      face.append(hand);
    }
  }
  function showTime() {
    for(const face of [dial,clock]) {
      face.querySelector('.hour').style.rotate=state.time/2+'deg';
      face.querySelector('.minute').style.rotate=state.time*6+'deg';
    }
    clock.setAttribute('aria-label','时钟 '+(Math.floor(state.time/60)||12)+'时'+state.time%60+'分');
  }
  showTime();
  clock.onclick=()=>open(clock,dial);
  let moving;
  dial.onpointerdown=e=>{
    if (!e.target.matches('button')) return;
    delete e.target.dataset.drag;
    moving=e.target;
    moving.setPointerCapture(e.pointerId);
  };
  dial.onpointermove=e=>{
    if (!moving || !moving.hasPointerCapture(e.pointerId) || !e.buttons) return;
    const r=dial.getBoundingClientRect();
    const angle=Math.atan2(e.clientX-r.x-r.width/2,r.y+r.height/2-e.clientY)/(Math.PI*2)+1;
    state.time=moving.className==='hour' ? Math.round(angle*12)%12*60+state.time%60 :
      Math.floor(state.time/60)*60+Math.round(angle*60)%60;
    moving.dataset.drag='1';
    showTime();
  };
  dial.onpointerup=dial.onpointercancel=()=>{moving=null;save();};
  dial.onclick=e=>{
    if (!e.target.matches('button')) return;
    if (e.target.dataset.drag) { delete e.target.dataset.drag; return; }
    state.time=(state.time+(e.target.className==='hour'?60:5))%720;
    showTime();
    save();
  };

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
    close, release, offerSheet,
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
