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
    'fp-sign': project,
    'fp-contract': ['保险合同', 'fp-contract', 'Aurora · 虚构案例\n\n网络内年度免赔额为 $1,000。本年度已经计入 $800。MRI 在扣除剩余免赔额后，由患者承担余下费用的 20%。'],
    'fp-lens': ['条款 D-in', 'fp-lens', 'Aurora · 虚构案例\n\n年度免赔额还剩 $200。保险公司却按 $300 计入这次 MRI，连带改变了后续分摊的金额。'],
    'fp-eob': ['保险结算说明', 'fp-eob', 'Aurora · 虚构案例\n\n门诊　$25\nMRI 免赔额　$300\nMRI 共同保险　$140\n患者责任合计　$465'],
    'fp-bill': ['医院账单', 'fp-bill', 'Aurora · 虚构案例\n\n医院列出的个人承担额　$505\n保险结算说明　$465\n两张单据相差　$40'],
    receipt: ['核对单　$120', 'fp-calculator', 'Aurora · 虚构案例\n\nMRI 协议价 $1,000，剩余免赔额 $200，另付 $800 的 20% 和 $25 门诊费。按保单应付 $385。\n\n结算说明多列 $80，医院又多列 $40。\n$505 − $385 = $120'],
    'fp-file0': ['01　Aurora', 'fp-eob', '模拟档案 · 免赔额\n\n保险公司和医院分别列出了 $465 和 $505。柜台上的合同与单据能解释两笔差额。'],
    'fp-file1': ['02　Mosaic', 'fp-bill', '模拟档案 · 自付上限\n\n核对年度自付上限后，这份模拟结算出现了 $150 的差额。'],
    'fp-file2': ['03　治疗费用', 'fp-contract', '模拟档案 · 条款歧义\n\n确认就诊网络、协议价和既往支出后，仍有两种条款解释。最低估算不能当作确定的应付金额。'],
    'fp-file3': ['核算方法', 'fp-calculator', '先从保单中提取规则并保留对应原文，再由程序独立计算金额。最后才与保险结算和医院账单逐项对照。', 'fine-links'],
    monitor: ['GameCoach', 'monitor', '英雄联盟选人和对局助手。把双方阵容和你的问题交给教练，听一句临场建议，或看看背后的理由。', 'links'],
    book: ['训练笔记','book','','notes'],
    headset: ['Coach', 'headset', '小龙快刷新了，锤石现在去哪？\n\n先看下路线和蔚的位置。金克丝如果还在塔下收兵，你先走，她就得独自面对两个人。\n\n帮她把线推出去，再跟蔚一起进下河道。如果盲僧已经消失，别独自探草。'],
    drawer0: ['选人手记', 'board', '蓝方　　位置　　红方\n奥恩　　上路　　鳄鱼\n蔚　　　打野　　盲僧\n阿狸　　中路　　辛德拉\n金克丝　下路　　卡莎\n锤石　　辅助　　芮尔'],
    drawer1: ['教练手记', 'headset', '小龙快刷新了，锤石现在去哪？\n\nQuick　等蔚靠过来，一起去下河道做视野。\n\n耳机里还有教练的详细分析。'],
    drawer2: ['训练手记', 'book', '今天只练一件事。\n\n回看第一次小龙团，记下对方打野最后出现的位置，再看看自己什么时候离开了下路。']
  };
  function inspect(id, detail) {
    const [title, art, text, panel] = detail || (id.startsWith('h-') ? hallPost.open(id.slice(2)) : objects[id]);
    const off = panel === 'links' && room.classList.contains('off');
    $('#detail').src = $('#' + (off ? 'tower' : art)).querySelector('img')?.src || $('#' + art).src;
    $('#title').textContent = off ? '电源已关闭' : title;
    $('#text').textContent = off ? '按下桌下主机的电源键。' : text;
    for (const section of ['links','notes','fine-links','post']) {
      $('#' + section).hidden = off || panel !== section;
    }
    near.offerSheet(id);
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  const hallPost = createHallPost();
  const near = createCloseups(inspect, hallPost);
  for (const id of ['monitor','headset','fp-sign','fp-eob','fp-bill','h-sign','h-cards','h-card']) {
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
  };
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
  function turn(delta) {
    if (dialog.open || menu.open || near.active) return;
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
