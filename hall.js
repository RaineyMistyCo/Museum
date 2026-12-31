function createHallPost() {
  const $ = selector => document.querySelector(selector);
  const writing = $('#postcard textarea');
  const mark = $('#postcard img');
  const status = $('#postcard [role=status]');
  const key = 'museum.hall.v1';
  let saved;
  try { saved = JSON.parse(localStorage.getItem(key)); } catch {}
  const visits = new Set(Array.isArray(saved?.visits) ? saved.visits : []);
  writing.value = saved?.text || '';
  mark.hidden = !saved?.sealed;
  function refresh() {
    const href=postOffice.address();
    document.querySelectorAll(':is(#menu,#islands,#mailbox,#post-links) a[href^="https://www.raineymisty.com/"]').forEach(a=>a.href=href);
    if (href===postOffice.hall+'/') {
      if (!$('#mailbox a').hidden) $('#mailbox [role=status]').textContent='';
      $('#mailbox a').hidden=true;
    }
  }
  refresh();
  window.addEventListener('pageshow',refresh);
  window.addEventListener('storage',e=>{ if (e.key===postOffice.key) refresh(); });
  document.addEventListener('visibilitychange',()=>{ if (!document.hidden) refresh(); });
  const routes = {
    Hall: 'www', Profile: 'profile', World: 'world', Guest: 'guest', Play: 'play'
  };
  const entries = {
    sign: ['RaineyMisty & Co.', 'sign', 'Hall 是 Tingxu Chen 的私人书桌。桌上的纸张可以翻面，地图可以摊开，雨云章也能在纸上留下印记。', ['Hall']],
    world: ['来自万象之书', 'world', '王都西门外的钟还在走。等你回来，告诉我这一路见到了谁。', ['World']],
    guest: ['来自风车岛', 'guest', '风车又转起来了。我把最后一张空白明信片留在了你的桌上。', ['Guest']],
    play: ['来自游戏室', 'play', '上次的游戏还没打完。卡带留给你，下一局你先。', ['Play']],
    cards: ['Tingxu Chen', 'cards', 'RaineyMisty & Co.', ['Profile']],
    box: ['红色邮筒','box','邮筒里没有待取的明信片。', ['Hall']],
    passport: ['旅行护照', 'passport', '', []]
  };
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify({visits:[...visits], text:writing.value, sealed:!mark.hidden}));
      status.textContent = '';
    } catch { status.textContent = '当前浏览器无法保存，刷新后会丢失'; }
  }
  function showSeal() {
    document.querySelector('main').classList.toggle('sealed', !mark.hidden);
  }
  writing.oninput = save;
  showSeal();
  return {
    get sealed() { return !mark.hidden; },
    stamp() {
      mark.hidden = false;
      showSeal();
      save();
    },
    post() {
      if (mark.hidden) return '还没盖邮戳，先用雨云章盖一下。';
      const failure=postOffice.send(writing.value);
      if (failure) return failure;
      writing.value = '';
      mark.hidden = true;
      showSeal();
      save();
      refresh();
    },
    visit(wall) {
      visits.add(wall.getAttribute('aria-label'));
      save();
    },
    open(id) {
      const [title, art, text, links] = entries[id];
      $('#post-links').replaceChildren(...links.map(name => {
        const a = document.createElement('a');
        a.href = name==='Hall' ? postOffice.address() : 'https://' + routes[name] + '.raineymisty.com/';
        a.textContent = name + ' ↗';
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        return a;
      }));
      const posted=postOffice.pending();
      const record = id === 'passport' ? '已到访的作品墙\n' + [...visits].join('　·　') :
        id === 'box' && posted ? '待取件 · 请在本浏览器内前往 Hall' + '\n\n' + posted.text : text;
      return [title, 'h-' + art, record, 'post'];
    }
  };
}
