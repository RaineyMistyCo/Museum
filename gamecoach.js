(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const room = $('#room');
  if (new URLSearchParams(location.search).has('guides')) $('main').classList.add('show-guides');
  const menu = $('#menu');
  const dialog = $('dialog[aria-labelledby=title]');
  const note = $('#notes textarea');
  const noteKey = 'museum.gamecoach.note';
  const project = ['Fineprint', 'fp-sign', '从保单条款出发，核对保险公司的计算和医院账单。', 'fine-links'];
  const objects = {
    plaque: ['Museum', 'island', '我把自己做过的东西，一件一件搬进了这座博物馆。\n\n有的作品可以用，有的可以玩。也许有一天，转过墙角，你会走进我写的一本小说。', 'museum-links'],
    'fp-sign': project,
    'fp-contract': ['保险合同', 'fp-contract', 'Aurora · 虚构案例\n\n网络内年度免赔额为 $1,000。本年度已经计入 $800。MRI 在扣除剩余免赔额后，由患者承担余下费用的 20%。'],
    'fp-lens': ['条款 D-in', 'fp-lens', 'Aurora · 虚构案例\n\n年度免赔额还剩 $200。保险公司却按 $300 计入这次 MRI，连带改变了后续分摊的金额。'],
    'fp-eob': ['保险结算说明', 'fp-eob', 'Aurora · 虚构案例\n\n门诊　$25\nMRI 免赔额　$300\nMRI 共同保险　$140\n患者责任合计　$465'],
    'fp-bill': ['医院账单', 'fp-bill', 'Aurora · 虚构案例\n\n医院列出的个人承担额　$505\n保险结算说明　$465\n两张单据相差　$40'],
    receipt: ['核对单　$120', 'counter-slip', 'Aurora · 虚构案例\n\nMRI 协议价 $1,000，剩余免赔额 $200，另付 $800 的 20% 和 $25 门诊费。按保单应付 $385。\n\n结算说明多列 $80，医院又多列 $40。\n$505 − $385 = $120'],
    monitor: ['GameCoach', 'monitor', '英雄联盟选人和对局助手。把双方阵容和你的问题交给教练，听一句临场建议，或看看背后的理由。', 'links'],
    book: ['训练笔记','book','','notes'],
    headset: ['Coach', 'headset', '小龙快刷新了，锤石现在去哪？\n\n先看下路线和蔚的位置。金克丝如果还在塔下收兵，你先走，她就得独自面对两个人。\n\n帮她把线推出去，再跟蔚一起进下河道。如果盲僧已经消失，别独自探草。'],
    drawer0: ['软盘里的阵容', 'board', '蓝方　　位置　　红方\n奥恩　　上路　　鳄鱼\n蔚　　　打野　　盲僧\n阿狸　　中路　　辛德拉\n金克丝　下路　　卡莎\n锤石　　辅助　　芮尔'],
  };
  function inspect(id, detail) {
    dialog.dataset.detail = id;
    const [title, art, text, panel] = detail || (id.startsWith('h-') ? hallPost.open(id.slice(2)) : objects[id]);
    const off = panel === 'links' && room.classList.contains('off');
    $('#detail').src = $('#' + (off ? 'tower' : art)).querySelector('img')?.src || $('#' + art).src;
    $('#title').textContent = off ? '电源已关闭' : title;
    $('#text').textContent = off ? '按下桌下主机的电源键。' : text;
    for (const section of ['links','notes','fine-links','museum-links','post']) {
      $('#' + section).hidden = off || panel !== section;
    }
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  const hallPost = createHallPost();
  const town = createTown();
  const near = createCloseups(inspect, hallPost, chime, town);
  for (const id of ['plaque','monitor','headset','fp-sign','fp-eob','fp-bill','h-sign','h-cards']) {
    $('#' + id).onclick = () => inspect(id);
  }
  $('#tower').onclick = () => {
    const off = room.classList.toggle('off');
    $('#tower').setAttribute('aria-pressed', String(!off));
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
  let audio;
  $('#fp-bell').onclick = event => {
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      event.currentTarget.animate([{transform:'translateY(8%) rotate(4deg)'},{transform:'rotate(-3deg)'},{transform:'none'}], 300);
    near.ring();
    chime();
  };
  function chime() {
    if (!window.AudioContext) return;
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume();
    const now = audio.currentTime;
    for (const [hz, volume, length] of [[1120,.11,1.4],[1677,.04,.7],[3015,.025,.45]]) {
      const tone = audio.createOscillator();
      const gain = audio.createGain();
      tone.frequency.value = hz;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(volume, now + .006);
      gain.gain.exponentialRampToValueAtTime(.0001, now + length);
      tone.connect(gain).connect(audio.destination);
      tone.start(now);
      tone.stop(now + length);
    }
  }
  const choices = [...menu.querySelectorAll('button[aria-controls]')];
  const walls = choices.map(choice => document.getElementById(choice.getAttribute('aria-controls')));
  $('#menu-toggle').onclick = () => menu.showModal();
  choices.forEach((choice,index) => {
    choice.onclick = () => {
      menu.close();
      near.close();
      if (current !== index) turn(index - current);
    };
  });
  let current = 0;
  function turn(delta, initial=false) {
    if (dialog.open || menu.open || near.active || town.active) return;
    walls[current].hidden = true;
    current = (current + delta + walls.length) % walls.length;
    const next = walls[current];
    if (seenMuseum) town.visitWall(next, walls.length);
    if (next.id === 'museum') seenMuseum = true;
    next.hidden = false;
    menu.querySelector('[aria-current]').removeAttribute('aria-current');
    choices[current].setAttribute('aria-current','page');
    const cover = next.id === 'museum';
    document.title = (cover ? '' : next.getAttribute('aria-label') + ' · ') + 'RaineyMisty Museum';
    hallPost.visit(next);
    const folder = next === room || cover || next.id === 'dusk' ? 'gamecoach' : next.id;
    $('#prev img').src = 'assets/' + folder + (folder === 'gamecoach' ? '/prev.png' : '/left.png');
    $('#next img').src = 'assets/' + folder + (folder === 'gamecoach' ? '/next.png' : '/right.png');
    if (!initial && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      next.animate([{opacity:0, transform:'translateX(' + delta * 8 + 'vw)'}, {opacity:1,transform:'none'}],
        {duration:300,easing:'ease-out'});
    }
  }
  // A fresh link uses its fragment. A reload belongs to the existing history entry.
  const saved = history.state?.museumView;
  const entry = town.restoreOutside() ? 0 : walls.findIndex(wall => wall.id === (saved?.wall ?? location.hash.slice(1)));
  let seenMuseum = entry <= 0;
  if (entry > 0) turn(entry,Boolean(saved));
  else hallPost.visit(walls[0]);
  if (saved && !town.active && saved.wall === walls[current].id) {
    if (saved.off) $('#tower').click();
    if (saved.blind) $('#fp-window').click();
    near.restoreView(saved);
    if (saved.detail === 'receipt' && saved.prop === 'machine') $('#receipt').click();
    else if (Object.hasOwn(objects,saved.detail) || ['h-sign','h-world','h-guest','h-play','h-cards','h-box','h-passport'].includes(saved.detail)) {
      inspect(saved.detail);
    }
    if (saved.menu) menu.showModal();
  }
  function rememberView() {
    if (town.active) return;
    const museumView = {
      wall:walls[current].id, off:room.classList.contains('off'),
      blind:$('#fp-window').getAttribute('aria-expanded')==='true',
      detail:dialog.open ? dialog.dataset.detail : null, menu:menu.open,
      ...near.view()
    };
    try { history.replaceState({...history.state,museumView},''); } catch {}
  }
  const changes = new MutationObserver(rememberView);
  for (const el of [...walls,menu,dialog,$('#tower'),$('#sconce'),$('#cage-door'),$('#fp-window')]) {
    changes.observe(el,{attributes:true,attributeFilter:['hidden','open','aria-pressed','aria-expanded']});
  }
  changes.observe($('#near'),{subtree:true,attributes:true,attributeFilter:['hidden','aria-expanded','disabled']});
  $('#prev').onclick = () => turn(-1);
  $('#next').onclick = () => turn(1);
  document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || menu.open || dialog.open) return;
    if (town.active) return;
    if (event.key==='Escape' && near.release()) return;
    if (near.active) {
      if (event.key === 'Escape') near.close();
      else near.keydown(event);
      return;
    }
    if (event.key === 'ArrowLeft') turn(-1);
    if (event.key === 'ArrowRight') turn(1);
  });
  let start;
  $('main').addEventListener('touchstart', e => { start = !near.active && !e.target.closest('#inventory') && e.touches.length === 1 ? e.touches[0] : null; });
  $('main').addEventListener('touchend', e => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > Math.max(50, Math.abs(dy) * 1.5)) turn(dx < 0 ? 1 : -1);
    start = null;
  });
})();
