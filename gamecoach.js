(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const room = $('#room');
  if (new URLSearchParams(location.search).has('guides')) $('main').classList.add('show-guides');
  const menu = $('#menu');
  const dialog = $('dialog[aria-labelledby=title]');
  const note = $('#notes textarea');
  const noteKey = 'museum.gamecoach.note';
  let active;
  const lineups = [
    ['奥恩','上路','鳄鱼'], ['蔚','打野','盲僧'], ['阿狸','中路','辛德拉'],
    ['金克丝','下路','卡莎'], ['锤石','辅助','芮尔']
  ];
  for (const row of lineups) {
    const line = document.createElement('div');
    for (const name of row) {
      const cell = document.createElement('span');
      cell.textContent = name;
      line.append(cell);
    }
    $('#teams').append(line);
  }
  const terminal = ['GameCoach', 'monitor', '', 'links'];
  const project = ['Fineprint', 'fp-sign', '从保单条款出发，核对保险公司的计算和医院账单。', 'fine-links'];
  const objects = {
    'fp-sign': project, 'fp-window': project,
    'fp-grille': ['核对顺序', 'fp-grille', '先看左边墙上的保单，再对照柜台上的两张单据。转动计算器，最后按铃取回核对单。'],
    'fp-contract': ['保险合同', 'fp-contract', 'Aurora · 虚构案例\n\n网络内年度免赔额为 $1,000。本年度已经计入 $800。MRI 在扣除剩余免赔额后，由患者承担余下费用的 20%。'],
    'fp-lens': ['条款 D-in', 'fp-lens', 'Aurora · 虚构案例\n\n年度免赔额还剩 $200。保险公司却按 $300 计入这次 MRI，连带改变了后续分摊的金额。'],
    'fp-eob': ['保险结算说明', 'fp-eob', 'Aurora · 虚构案例\n\n门诊　$25\nMRI 免赔额　$300\nMRI 共同保险　$140\n患者责任合计　$465'],
    'fp-bill': ['医院账单', 'fp-bill', 'Aurora · 虚构案例\n\n医院列出的个人承担额　$505\n保险结算说明　$465\n两张单据相差　$40'],
    'fp-calculator': ['重新计算', 'fp-calculator', 'Aurora · 虚构案例\n\nMRI 协议价　$1,000\n剩余免赔额　$200\n共同保险　$800 × 20% = $160\n加上门诊　$25\n\n按保单计算　$385'],
    receipt: ['核对单　$120', 'fp-bell', 'Aurora · 虚构案例\n\n保险结算与独立计算相差 $80。医院账单又多列了 $40。\n\n$505 − $385 = $120\n这是需要核实的差额。'],
    'fp-file0': ['01　Aurora', 'fp-eob', '模拟档案 · 免赔额\n\n保险公司和医院分别列出了 $465 和 $505。柜台上的合同与单据能解释两笔差额。'],
    'fp-file1': ['02　Mosaic', 'fp-bill', '模拟档案 · 自付上限\n\n核对年度自付上限后，这份模拟结算出现了 $150 的差额。'],
    'fp-file2': ['03　治疗费用', 'fp-contract', '模拟档案 · 条款歧义\n\n确认就诊网络、协议价和既往支出后，仍有两种条款解释。最低估算不能当作确定的应付金额。'],
    'fp-file3': ['核算方法', 'fp-calculator', '先从保单中提取规则并保留对应原文，再由程序独立计算金额。最后才与保险结算和医院账单逐项对照。', 'fine-links'],
    monitor: terminal, keyboard: terminal, mouse: terminal,
    board: ['蓝方　·　红方', 'board', '英雄联盟　／　示例阵容', 'teams'],
    book: ['训练笔记','book','','notes'],
    clock: ['Quick', 'clock', '小龙快刷新了，锤石现在去哪？\n\n等蔚靠过来，一起去下河道做视野。'],
    headset: ['Coach', 'headset', '小龙快刷新了，锤石现在去哪？\n\n先看下路线和蔚的位置。金克丝如果还在塔下收兵，你先走，她就得独自面对两个人。\n\n帮她把线推出去，再跟蔚一起进下河道。如果盲僧已经消失，别独自探草。'],
    drawer0: ['选人手记', 'board', '阵容里谁能先手？谁能跟上？\n\n试着在战术板上找出两位可以配合进场的蓝方队员。'],
    drawer1: ['教练手记', 'headset', '同一个问题，我写了两份回答。\n\n赶时间就看钟。想知道原因，就戴上耳机。'],
    drawer2: ['训练手记', 'book', '今天只练一件事。\n\n回看第一次小龙团，记下对方打野最后出现的位置，再看看自己什么时候离开了下路。']
  };
  function inspect(button) {
    const hallItem = button.closest('#hall');
    const [title, art, text, panel] = hallItem ? hallPost.open(button) : objects[button.id];
    active = button;
    if (button.id.startsWith('h-drawer') || button.id.startsWith('drawer') || button.id.startsWith('fp-file')) button.classList.add('pulled');
    const off = panel === 'links' && room.classList.contains('off');
    $('#detail').src = $('#' + (off ? 'tower' : art) + ' img').src;
    $('#title').textContent = off ? '电源已关闭' : title;
    $('#text').textContent = off ? '按下桌下主机的电源键。' : text;
    for (const section of ['teams','links','notes','fine-links','post']) {
      $('#' + section).hidden = off || panel !== section;
    }
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  const hallPost = createHallPost();
  for (const button of document.querySelectorAll('#hall button')) button.onclick = () => inspect(button);
  for (const key of Object.keys(objects)) {
    const button = $('#' + key);
    button.onclick = () => inspect(button);
  }
  $('#tower').onclick = () => {
    const off = room.classList.toggle('off');
    $('#tower').setAttribute('aria-pressed', String(!off));
  };
  dialog.onclose = () => {
    active?.classList.remove('pulled');
    if (active === slip) {
      slip.hidden = true;
      $('#fp-bell').focus({preventScroll:true});
    }
  };
  for (const panel of [dialog, menu]) panel.onclick = event => {
    if (event.target !== panel) return;
    const box = panel.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) panel.close();
  };
  try { note.value = localStorage.getItem(noteKey) || ''; } catch {}
  note.oninput = () => {
    try {
      localStorage.setItem(noteKey, note.value);
      $('#notes small').textContent = '已保存在此浏览器';
    } catch {
      $('#notes small').textContent = '无法保存，关闭页面后笔记会丢失';
    }
  };

  const fineprint = $('#fineprint');
  const slip = $('#receipt');
  $('#fp-bell').onclick = () => {
    if (!slip.hidden) return inspect(slip);
    slip.hidden = false;
    slip.focus({preventScroll:true});
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      slip.animate([{clipPath:'inset(0 0 100%)'},{clipPath:'inset(0)'}],{duration:480});
  };
  const choices = [...menu.querySelectorAll('button[aria-controls]')];
  const walls = choices.map(choice => document.getElementById(choice.getAttribute('aria-controls')));
  $('#menu-toggle').onclick = () => menu.showModal();
  choices.forEach((choice,index) => {
    choice.onclick = () => {
      menu.close();
      if (current !== index) turn(index - current);
    };
  });
  let current = 0;
  function turn(delta) {
    if (dialog.open || menu.open) return;
    walls[current].hidden = true;
    current = (current + delta + walls.length) % walls.length;
    const next = walls[current];
    next.hidden = false;
    menu.querySelector('[aria-current]').removeAttribute('aria-current');
    choices[current].setAttribute('aria-current','page');
    document.title = next.getAttribute('aria-label') + ' · RaineyMisty Museum';
    hallPost.visit(next);
    const folder = next === room ? 'gamecoach' : next.id;
    $('#prev img').src = 'assets/' + folder + (next !== room ? '/left.png' : '/prev.png');
    $('#next img').src = 'assets/' + folder + (next !== room ? '/right.png' : '/next.png');
    if (next !== fineprint) slip.hidden = true;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      next.animate([{opacity:0, transform:'translateX(' + delta * 8 + 'vw)'}, {opacity:1,transform:'none'}],
        {duration:300,easing:'ease-out'});
    }
  }
  const entry = walls.findIndex(wall => '#' + wall.id === location.hash);
  if (entry > 0) turn(entry);
  else hallPost.visit(room);
  $('#prev').onclick = () => turn(-1);
  $('#next').onclick = () => turn(1);
  document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || menu.open || dialog.open) return;
    if (event.key === 'ArrowLeft') turn(-1);
    if (event.key === 'ArrowRight') turn(1);
  });
  let start;
  $('main').addEventListener('touchstart', e => { start = e.touches.length === 1 ? e.touches[0] : null; });
  $('main').addEventListener('touchend', e => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > Math.max(50, Math.abs(dy) * 1.5)) turn(dx < 0 ? 1 : -1);
    start = null;
  });
})();
