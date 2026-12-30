function createHallPost() {
  const $ = selector => document.querySelector('#post ' + selector);
  const writing = $('textarea');
  const mark = $('#postcard img');
  const status = $('[role=status]');
  const key = 'museum.hall.v1';
  let saved;
  try { saved = JSON.parse(localStorage.getItem(key)); } catch {}
  const visits = new Set(Array.isArray(saved?.visits) ? saved.visits : []);
  writing.value = saved?.text || '';
  mark.hidden = !saved?.sealed;
  let posted = saved?.posted || null;
  const routes = {
    Hall: 'www', Profile: 'profile', World: 'world', Guest: 'guest', Play: 'play'
  };
  const letter = ['岛上的明信片', 'card', 'Hall 的书桌上可以写明信片、盖邮戳。这一张留给以后的自己。', ['Hall']];
  const entries = {
    sign: ['RaineyMisty & Co.', 'sign', 'Hall 是 Tingxu Chen 的私人书桌。桌上的纸张可以翻面，地图可以摊开，雨云章也能在纸上留下印记。', ['Hall']],
    world: ['来自万象之书', 'world', '王都西门外的钟还在走。等你回来，告诉我这一路见到了谁。', ['World']],
    guest: ['来自风车岛', 'guest', '风车又转起来了。我把最后一张空白明信片留在了你的桌上。', ['Guest']],
    play: ['来自游戏室', 'play', '上次的游戏还没打完。卡带留给你，下一局你先。', ['Play']],
    cards: ['Tingxu Chen', 'cards', 'RaineyMisty & Co.', ['Profile']],
    card: letter,
    drawer0: ['名片','cards','Tingxu Chen · RaineyMisty & Co.', ['Profile']],
    drawer1: ['邮局手记','card','桌上的明信片可以写字。拿起木柄印章，盖在明信片上，再把它投入红色邮筒。', []],
    drawer2: ['回程船票','map','目的地　Hall', ['Hall']],
    box: ['红色邮筒','box','投入的明信片只留在这台设备。', ['Hall']],
    passport: ['旅行护照', 'passport', '', []]
  };
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify({posted, visits:[...visits], text:writing.value, sealed:!mark.hidden}));
      status.textContent = '仅保存在此浏览器';
    } catch { status.textContent = '当前浏览器无法保存，刷新后会丢失'; }
  }
  function showSeal() {
    document.querySelector('#h-card').classList.toggle('sealed', !mark.hidden);
  }
  writing.oninput = save;
  showSeal();
  return {
    stamp() {
      mark.hidden = false;
      showSeal();
      save();
    },
    post() {
      posted = {text:writing.value, sealed:!mark.hidden};
      writing.value = '';
      mark.hidden = true;
      showSeal();
      save();
    },
    visit(wall) {
      visits.add(wall.getAttribute('aria-label'));
      save();
    },
    open(id) {
      const [title, art, text, links] = entries[id];
      $('#postcard').hidden = entries[id] !== letter;

      $('#post-links').replaceChildren(...links.map(name => {
        const a = document.createElement('a');
        a.href = 'https://' + routes[name] + '.raineymisty.com/';
        a.textContent = name + ' ↗';
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        return a;
      }));
      const record = id === 'passport' ? '已到访的作品墙\n' + [...visits].join('　·　') :
        id === 'box' && posted ? '已投递 · 仅保存在此浏览器' + (posted.sealed ? ' · 雨云章' : '') + '\n\n' + posted.text : text;
      return [title, 'h-' + art, record, 'post'];
    }
  };
}
