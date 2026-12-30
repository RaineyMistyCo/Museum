(() => {
  'use strict';
  const museum = window.RaineyMuseum;
  const $ = selector => document.querySelector(selector);
  const entries = museum.readCatalogue(document);
  const byId = new Map(entries.map(entry => [entry.id, entry]));
  const drawer = museum.createCatalogue(document, $('[data-catalogue]'), choose);
  const details = museum.createDetails(document);
  const scene = $('.scene');
  const viewport = $('.panorama');
  const cabinet = $('.cabinet');
  // Object, centre x/y, width and height in scene percentages, stable exhibit IDs.
  const rooms = [
    ['engineering', '工程馆', [
      ['乌鸦与终端', 11.5, 55, 14, 59, ['k8s-pixel-field', 'networks-project-1', 'networks-project-2', 'networks-project-3', 'nixos-infrastructure', 'xv6-bigger-files', 'virtual-memory-simulator', 'myfs']],
      ['飞行图纸', 29, 44, 19, 36, ['gamecoach', 'katsuo-ropebound', 'fineprint', 'lol-bp-model', 'raineymisty-co']],
      ['机械臂', 70.5, 45, 15, 38, ['feagi-robotic-arm', 'motor-sweep-simulator', 'robotic-arm-toss-game', 'university-robomaster']],
      ['月相座钟', 88, 47, 14, 75, ['ghostgraph', 'continuum', 'lattice', 'cryptexpert']]
    ]],
    ['academic-portfolio', '课程馆', [
      ['地球仪', 11, 46, 18, 35, ['p1-proposal']], ['心脏图谱', 27, 40, 13, 34, ['p2-safety-document', 'p3-infographic']],
      ['打字机', 70, 52, 13, 18, ['p5-usability-study']], ['书柜', 88, 48, 21, 64, ['p4-gamecoach', 'p6-robotic-arm']]
    ]],
    ['playground', '游乐馆', [
      ['星空街机', 14, 52, 14, 56, ['play-pixel-field', 'play-gamecoach']], ['云海帆船', 31, 43, 14, 28, ['play-ropebound']],
      ['旋转木马', 69, 42, 14, 32, ['play-robot-simulator', 'play-other']], ['抓取机', 86, 49, 14, 62, ['play-arm-toss']]
    ]],
    ['literature', '文学馆', [
      ['月夜之窗', 10, 36, 16, 51, ['literature-poetry', 'literature-prose']], ['白天鹅', 32, 41, 15, 33, ['literature-fiction']],
      ['羽毛笔', 69, 45, 15, 21, ['literature-speeches', 'literature-graduation-speech']], ['望远镜', 89, 48, 17, 46, ['literature-essays', 'literature-philosophy']]
    ]],
    ['archive', '档案馆', [
      ['索引柜', 12, 55, 18, 48, ['archive-early-work', 'archive-course-experiments']], ['山间旧照', 31, 44, 15, 24, ['archive-abandoned-projects']],
      ['留声机', 70, 45, 14, 29, ['archive-unfinished-ideas']], ['老相机', 88, 44, 13, 22, ['archive-old-versions']]
    ]]
  ];
  let current = -1;
  function inspect(name, x, y, works) {
    $('#object-title').textContent = name;
    const crop = $('.closeup');
    crop.style.setProperty('--crop', 'url("' + $('.scene img').src + '")');
    crop.style.setProperty('--point', 'calc(' + x + '% + ' + (50-x) + 'cqw) calc(' + y + '% + ' + (50-y) + 'cqh)');
    $('.works').replaceChildren(...works.map(entry => {
      const link = document.createElement('a');
      link.href = '#' + entry.id;
      link.textContent = entry.title + (entry.slot ? ' · 待收录' : '');
      return link;
    }));
    cabinet.showModal();
  }
  function center() {
    viewport.scrollLeft = (viewport.scrollWidth - viewport.clientWidth) / 2;
  }
  function enter(index) {
    if (current === index) return;
    current = index;
    const [group, title, objects] = rooms[index];
    $('.tour small').textContent = 'ROOM  0' + (index + 1) + '  /  05';
    $('.tour strong').textContent = title;
    const img = $('.scene img');
    img.src = 'assets/' + group + '.webp';
    img.alt = title + '，中央的门通往下一馆';
    scene.replaceChildren(img);
    function hotspot(name, x, y, w, h, action) {
      const button = document.createElement('button');
      button.className = 'spot';
      button.style.cssText = 'left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%';
      const label = document.createElement('span');
      label.textContent = name;
      button.append(label);
      button.onclick = action;
      scene.append(button);
    }
    for (const [name,x,y,w,h,ids] of objects) {
      hotspot(name,x,y,w,h,() => inspect(name,x,y,ids.map(id => byId.get(id))));
    }
    hotspot('进入' + rooms[(index+1)%rooms.length][1],50,50,16,60,() => step(1));
    center();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      scene.animate([{opacity:0,transform:'scale(1.07)'},{opacity:1,transform:'none'}],{duration:450,easing:'ease-out'});
  }
  function choose(group) {
    drawer.close();
    cabinet.close();
    details.close();
    if (group === 'all') return catalogue();
    enter(rooms.findIndex(room => room[0] === group));
    history.replaceState(null,'','#'+group);
    viewport.focus({preventScroll:true});
  }
  function step(delta) {
    choose(rooms[(current+delta+rooms.length)%rooms.length][0]);
  }
  function catalogue() {
    drawer.update('all');
    drawer.open();
  }
  function openEntry(entry) {
    drawer.close();
    cabinet.close();
    enter(rooms.findIndex(room => room[0] === entry.group));
    details.open(entry);
    history.replaceState(null,'','#'+entry.id);
  }
  function route() {
    let hash;
    try { hash = decodeURIComponent(location.hash.slice(1)); } catch { return; }
    if (byId.has(hash)) openEntry(byId.get(hash));
    else if (Object.hasOwn(museum.collections,hash)) choose(hash);
    else if (hash === 'catalogue') catalogue();
    else choose(rooms[0][0]);
  }
  document.addEventListener('click', event => {
    if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const hash = link.hash.slice(1);
    if (byId.has(hash)) { event.preventDefault(); openEntry(byId.get(hash)); }
    if (hash === 'main') { event.preventDefault(); viewport.focus(); }
  });
  $('.cabinet button').onclick = () => cabinet.close();
  cabinet.onclick = event => { if (event.target === cabinet) cabinet.close(); };
  $('.tour button:first-child').onclick = () => step(-1);
  $('.tour button:last-child').onclick = () => step(1);
  document.addEventListener('keydown', event => {
    if ($('dialog[open]') || event.altKey || event.ctrlKey || event.metaKey) return;
    if (['ArrowLeft','ArrowRight'].includes(event.key)) {
      event.preventDefault();
      step(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  $('[data-exhibit-dialog]').onclose = () => {
    if (byId.has(location.hash.slice(1))) history.replaceState(null,'','#'+rooms[current][0]);
  };
  $('[data-gallery-shell]').hidden = false;
  document.body.classList.add('is-immersive');
  museum.enableNavigation(document,catalogue);
  window.addEventListener('resize', center);
  window.addEventListener('hashchange', route);
  if (location.hash) route();
  if (current < 0) enter(0);
})();
