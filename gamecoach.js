(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const room = $('#room');
  const museum = $('#museum');
  const dialog = $('dialog');
  const note = $('textarea');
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
  const objects = {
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
    const [title, art, text, panel] = objects[button.id];
    active = button;
    if (button.id.startsWith('drawer')) button.classList.add('pulled');
    const off = panel === 'links' && room.classList.contains('off');
    $('#detail').src = $('#' + (off ? 'tower' : art) + ' img').src;
    $('#title').textContent = off ? '电源已关闭' : title;
    $('#text').textContent = off ? '按下桌下主机的电源键。' : text;
    for (const section of ['teams','links','notes']) {
      $('#' + section).hidden = off || panel !== section;
    }
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  for (const key of Object.keys(objects)) {
    const button = $('#' + key);
    button.onclick = () => inspect(button);
  }
  $('#tower').onclick = () => {
    const off = room.classList.toggle('off');
    $('#tower').setAttribute('aria-pressed', String(!off));
  };
  dialog.onclose = () => active?.classList.remove('pulled');
  dialog.onclick = event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) dialog.close();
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

  const walls = [room, museum];
  let current = 0;
  function turn(delta) {
    if (dialog.open) return;
    walls[current].hidden = true;
    current = (current + delta + walls.length) % walls.length;
    const next = walls[current];
    next.hidden = false;
    document.title = current ? 'RaineyMisty Museum' : 'GameCoach · RaineyMisty Museum';
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      next.animate([{opacity:0, transform:'translateX(' + delta * 8 + 'vw)'}, {opacity:1,transform:'none'}],
        {duration:300,easing:'ease-out'});
    }
  }
  $('#prev').onclick = () => turn(-1);
  $('#next').onclick = () => turn(1);
  document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || dialog.open) return;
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
