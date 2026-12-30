function createCloseups(inspect) {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const layer = $('#near');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const storageKey = 'museum.props.v1';
  let saved;
  try { saved = JSON.parse(localStorage.getItem(storageKey)); } catch {}
  const bag = $('#inventory');
  const items = ['book', 'fp-lens', 'h-stamp', 'h-passport'];
  const collected = new Set();
  const positions = [];
  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify({items:[...collected], positions}));
    } catch { /* The current visit still works without storage. */ }
  }

  function pickup(id, restoring) {
    const source = $('#' + id);
    const from = source.getBoundingClientRect();
    const slot = document.createElement('button');
    const icon = source.querySelector('img').cloneNode();
    icon.alt = icon.alt.replace('拾取','查看');
    slot.dataset.item = id;
    slot.append(icon);
    slot.onclick = () => inspect(id);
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
  for (const id of items) $('#' + id).onclick = () => pickup(id, false);
  if (Array.isArray(saved?.items)) {
    for (const id of new Set(saved.items)) if (items.includes(id)) pickup(id, true);
  }

  let origin, current;
  function open(button, prop) {
    origin = button;
    current = prop;
    layer.hidden = prop.hidden = false;
    $('#back').focus({preventScroll:true});
    if (!reduced.matches) prop.animate([{scale:'.92',opacity:.35},{scale:'1',opacity:1}],
      {duration:220,easing:'ease-out'});
  }
  function close() {
    if (!current) return;
    layer.hidden = current.hidden = true;
    current = null;
    select(null);
    origin.focus({preventScroll:true});
  }
  $('#back').onclick = close;
  for (const [source, prop] of Object.entries({
    board:'tactics', 'fp-calculator':'machine', 'h-map':'islands', 'h-rack':'letters'
  })) {
    const trigger = $('#' + source);
    trigger.onclick = () => open(trigger, $('#' + prop));
  }
  for (const letter of layer.querySelectorAll('[data-letter]')) {
    letter.onclick = () => inspect('h-' + letter.dataset.letter);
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
        row.querySelector('.sheet').hidden = false;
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
      if (selector === '#files') {
        const number = document.createElement('span');
        number.textContent = '0' + (i + 1);
        front.append(number);
      }
      sheet.className = 'sheet';
      sheet.textContent = label;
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

  // Coordinates are fractions of the slate, shared by its two views.
  const board = $('#tactics');
  const moves = new Map();
  let selected;
  function select(piece) {
    selected?.setAttribute('aria-pressed','false');
    selected = piece;
    selected?.setAttribute('aria-pressed','true');
  }
  const limit = (n, min, max) => Math.max(min, Math.min(max, n));
  for (let i=0; i<10; i++) {
    const piece = document.createElement('button');
    const small = document.createElement('span');
    small.className = piece.className = i<5 ? 'magnet blue' : 'magnet red';
    piece.setAttribute('aria-label', (i<5 ? '蓝方' : '红方') + (i%5+1) + '，拖动或按方向键移动');
    piece.setAttribute('aria-pressed','false');
    board.append(piece);
    $('#board').append(small);
    function place(x,y) {
      positions[i] = [limit(x,.112,.888),limit(y,.339,.837)];
      for (const el of [piece, small]) {
        el.style.left = positions[i][0]*100 + '%';
        el.style.top = positions[i][1]*100 + '%';
      }
    }
    const point = saved?.positions?.[i];
    if (Array.isArray(point) && point.length===2 && point.every(Number.isFinite)) place(...point);
    else place(i<5 ? .205 : .795, .35 + i%5 * .116);
    function moveTo(event) {
      const rect = board.getBoundingClientRect();
      place((event.clientX-rect.left)/rect.width, (event.clientY-rect.top)/rect.height);
    }
    let start;
    piece.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0) return;
      start = {x:e.clientX,y:e.clientY,selected:selected===piece};
      select(piece);
      piece.setPointerCapture(e.pointerId);
    };
    piece.onpointermove = e => {
      if (!start || !piece.hasPointerCapture(e.pointerId)) return;
      if (Math.hypot(e.clientX-start.x,e.clientY-start.y)>3) start.drag = true;
      if (start.drag) moveTo(e);
    };
    piece.onlostpointercapture = () => {
      if (start?.drag || start?.selected) select(null);
      start = null;
      save();
    };
    piece.onclick = e => {
      if (!e.detail) select(selected===piece ? null : piece);
    };
    piece.onkeydown = e => {
      const delta = {ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
      if (!delta) return;
      e.preventDefault();
      place(positions[i][0] + .03*delta[0], positions[i][1] + .043*delta[1]);
      save();
    };
    moves.set(piece, moveTo);
  }
  board.onclick = e => {
    if (!selected || e.target.closest('button')) return;
    moves.get(selected)(e);
    select(null);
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
    close,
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
