function createHallPost() {
  const $ = selector => document.querySelector('#post ' + selector);
  const writing = $('textarea');
  const mark = $('#postcard img');
  const seal = $('#seal');
  const status = $('[role=status]');
  const key = 'museum.hall.v1';
  let saved;
  try { saved = JSON.parse(localStorage.getItem(key)); } catch {}
  const visits = new Set(Array.isArray(saved?.visits) ? saved.visits : []);
  writing.value = saved?.text || '';
  mark.hidden = !saved?.sealed;
  const routes = {
    Hall: 'www', Profile: 'profile', World: 'world', Guest: 'guest', Play: 'play'
  };
  const letter = ['岛上的明信片', 'card', '', []];
  const entries = {
    sign: ['RaineyMisty & Co.', 'sign', 'Hall 是 Tingxu Chen 的私人书桌。桌上的纸张可以翻面，地图可以摊开，雨云章也能在纸上留下印记。', ['Hall']],
    map: ['岛屿地图', 'map', '你在 Museum。沿着航线，可以去拜访这些地方。', Object.keys(routes)],
    world: ['来自万象之书', 'world', '王都西门外的钟还在走。等你回来，告诉我这一路见到了谁。', ['World']],
    guest: ['来自风车岛', 'guest', '风车又转起来了。我把最后一张空白明信片留在了你的桌上。', ['Guest']],
    play: ['来自游戏室', 'play', '上次的游戏还没打完。卡带留给你，下一局你先。', ['Play']],
    cards: ['Tingxu Chen', 'cards', 'RaineyMisty & Co.', ['Profile']],
    card: letter, quill: letter, stamp: letter,
    passport: ['旅行护照', 'passport', '', []],
    box: ['红色邮筒', 'box', '邮筒通往 Hall 的书桌。这里写的明信片只留在本机。', ['Hall']],
    drawer0: ['抽屉里的名片', 'cards', 'Tingxu Chen · RaineyMisty & Co.', ['Profile']],
    drawer1: ['备用明信片', 'card', '桌上的卡片可以写字。写完，试试旁边那枚木柄印章。', []],
    drawer2: ['回程船票', 'map', '目的地　Hall\n凭票返回最初的书桌。', ['Hall']]
  };
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify({visits:[...visits], text:writing.value, sealed:!mark.hidden}));
      status.textContent = '仅保存在此浏览器';
    } catch { status.textContent = '当前浏览器无法保存，刷新后会丢失'; }
  }
  function showSeal() {
    seal.textContent = mark.hidden ? '盖上雨云章' : '移除邮戳';
    document.querySelector('#h-card').classList.toggle('sealed', !mark.hidden);
  }
  seal.onclick = () => {
    mark.hidden = !mark.hidden;
    showSeal();
    save();
  };
  writing.oninput = save;
  showSeal();
  return {
    visit(wall) {
      visits.add(wall.getAttribute('aria-label'));
      save();
    },
    open(button) {
      const id = button.id.slice(2);
      const [title, art, text, links] = entries[id];
      $('#postcard').hidden = entries[id] !== letter;
      if (id === 'stamp' && mark.hidden) seal.click();
      $('#post-links').replaceChildren(...links.map(name => {
        const a = document.createElement('a');
        a.href = 'https://' + routes[name] + '.raineymisty.com/';
        a.textContent = name + ' ↗';
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        return a;
      }));
      const record = id === 'passport' ? '已到访的作品墙\n' + [...visits].join('　·　') : text;
      return [title, 'h-' + art, record, 'post'];
    }
  };
}
