const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');

async function checkClosing(page) {
  const result = await page.locator('#scope-blink').evaluate(el=>{
    const rect=el.getBoundingClientRect();
    const frames=el.getAnimations()[0].effect.getKeyframes();
    return {
      covers:rect.left<=0 && rect.top<=0 && rect.right>=innerWidth && rect.bottom>=innerHeight,
      gradient:getComputedStyle(el).backgroundImage,
      radii:frames.map(f=>[f['--blink-x'],f['--blink-y']])
    };
  });
  assert(result.covers);
  assert.match(result.gradient,/radial-gradient/);
  assert.deepEqual(result.radii,[['42vmin','42vmin'],['26vmin','0px']]);
}

(async () => {
  const browser = await chromium.launch({channel:'msedge'});
  try {
    for (const [width,height] of [[1440,900],[390,844],[844,390],[320,568]]) {
      const touch = width < 1000;
      const page = await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'reduce'});
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.setDefaultTimeout(3500);
      await page.route('https://estate.raineymisty.com/member.js', route=>route.abort());
      await page.goto(pathToFileURL('index.html').href+'#dusk');
      const click = selector => page.locator(selector)[touch?'tap':'click']();
      async function checkDetail(name) {
        const dimensions = await page.evaluate(async () => {
          const layer = getComputedStyle(document.querySelector('.panorama'));
          const image = new Image();
          image.src = layer.backgroundImage.match(/^url\("([^"]+)"\)/)[1];
          await image.decode();
          return [image.src.split('/').pop(),image.naturalWidth,image.naturalHeight];
        });
        if (name==='threshold') return assert.deepEqual(dimensions,['island-threshold.webp',3840,1040]);
        assert.deepEqual(dimensions,['lakeside-panorama.webp',3128,768]);
        const position=await page.locator('.panorama').evaluate(el=>getComputedStyle(el).backgroundPositionX);
        const offset=Number(position.match(/([\d.]+)px/)?.[1] || 0);
        const px=await page.locator('.panorama').evaluate(el=>parseFloat(getComputedStyle(el).backgroundSize)/3128);
        const centre=1564+(position.includes('-') ? offset : -offset)/px;
        const target={left:840,forecourt:1564,right:2420}[name];
        assert(Math.abs(centre-target)<width*768/height*.2, name+' framing: '+position);
      }
      const scope = '[data-item=scope]';
      assert(!await page.isVisible('#hidden-scope'));
      for (const selector of ['#sconce','#cage-door','#quill','#sconce','[data-item=feather]','#nose']) await click(selector);
      await page.reload();
      await click('#hidden-scope');
      await click('#prev');
      await click('#prev');
      await click('#fp-lens');
      await click(scope);
      assert(!await page.isVisible('#fitting'));
      await click('#socket');
      assert(!await page.isVisible('#workbench.assembled'));
      await click('[data-item=fp-lens]');
      assert(await page.isVisible('[data-item=fp-lens][aria-pressed=true]'));
      assert(!await page.isVisible('#workbench.assembled'));
      await click('#socket');
      assert(await page.isVisible('#workbench.assembled'));
      assert(await page.isVisible('[data-item=fp-lens] img[src$="magnifier-frame.webp"]'));
      await click('#back');
      await page.reload();
      assert(await page.isVisible('#fineprint'));
      await click('#next');
      await click('#next');
      for (const id of ['dusk','hall','fineprint','room','museum']) {
        await click(scope);
        assert(await page.isVisible('#scope-view'));
        await page.keyboard.press('Enter');
        assert(!await page.isVisible('#town'));
        assert(await page.isVisible('#'+id));
        if (id!=='museum') await click('#prev');
      }
      // The same gold frame and painting must stay in place at both scales.
      const layers=()=>page.evaluate(()=>[...document.querySelectorAll('#island img')].map(img=>{
        const style=getComputedStyle(img);
        return [img.currentSrc,style.clipPath,style.maskImage,style.visibility,style.opacity,style.zIndex];
      }));
      const normal=await layers();
      assert(normal[0][0].endsWith('/lake-dome-cover.webp'));
      assert(normal[1][0].endsWith('/island-frame.webp'));
      assert.deepEqual(normal[1].slice(1),['none','none','visible','1','1']);
      assert.equal(normal[0][5],'0');
      const art=await page.locator('#painted-town').boundingBox();
      const rim=await page.locator('.island-frame').boundingBox();
      assert(art.x<rim.x+rim.width*.055 && art.x+art.width>rim.x+rim.width*.945);
      assert(art.y<rim.y+rim.height*.11 && art.y+art.height>rim.y+rim.height*.89);
      // The hillside beside the facade is outside the exit.
      await click(scope);
      assert.deepEqual(await layers(),normal);
      const checkArtScale = () => page.locator('#painted-town').evaluate(img=>{
        const rect=img.getBoundingClientRect();
        return Math.abs(img.offsetWidth-rect.width)<1 && Math.abs(img.offsetHeight-rect.height)<1;
      });
      assert(await checkArtScale(),'Lens painting must render at its final size');
      for (let i=0;i<4;i++) await page.keyboard.press('ArrowUp');
      for (let i=0;i<6;i++) await page.keyboard.press('ArrowRight');
      await page.keyboard.press('Enter');
      assert(!await page.isVisible('#town'));
      if (!touch) await page.evaluate(()=>{
        const lens=document.querySelector('#scope-view');
        const request=lens.requestPointerLock.bind(lens);
        lens.requestPointerLock=options=>{
          window.centeringLock= !options?.unadjustedMovement;
          return request(options);
        };
      });
      assert(await page.isVisible('#island-slot > #island'));
      if (touch) {
        const bag=await page.locator('#inventory').boundingBox();
        assert(Math.abs(bag.x+bag.width/2-width/2)<1 && bag.y+bag.height>height*.94);
      }
      const origin=await page.locator(scope).boundingBox();
      await click(scope);
      const offset = () => page.evaluate(()=>{
        const r = document.querySelector('#painted-town').getBoundingClientRect();
        return {x:r.left+r.width/2-innerWidth/2,y:r.top+r.height/2-innerHeight/2};
      });
      const checkFraming = async () => {
        const r=await page.locator('#painted-town').boundingBox();
        const side=Math.min(width,height);
        const pad=Math.min(width/2-r.x,r.x+r.width-width/2,height/2-r.y,r.y+r.height-height/2);
        assert(pad>side*.46 && pad<side*.50,'Centered lens needs clearance inside the frame');
      };
      if (touch) {
        const d = await offset();
        const session = await page.context().newCDPSession(page);
        for (const [type,t] of [['touchStart',0],['touchMove',.5],['touchMove',1],['touchEnd',1]]) {
          const point = {x:width/2-d.x*t,y:height*.2-d.y*t};
          await session.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[point]});
        }
        await page.waitForFunction(()=>{
          const r=document.querySelector('#painted-town').getBoundingClientRect();
          return Math.abs(r.top+r.height/2-innerHeight/2)<3;
        });
        await checkFraming();
        assert(await page.isVisible('#scope-view'));
        if (width < height) await page.emulateMedia({reducedMotion:'no-preference'});
        await page.touchscreen.tap(width/2,height/2);
        if (width < height) {
          await checkClosing(page);
          await page.waitForSelector('#town:not([inert]):visible');
          await page.emulateMedia({reducedMotion:'reduce'});
        }
      } else {
        await page.waitForFunction(()=>document.pointerLockElement?.id==='scope-view');
        assert.equal(await page.locator('#scope-view').evaluate(el=>getComputedStyle(el).cursor),'none');
        // Start beside the right edge, move right immediately, then keep going
        // well past the browser without having to move left first.
        const y=origin.y+origin.height/2;
        const initial=await offset();
        await page.mouse.move(width-6,y,{steps:6});
        const edge=await offset();
        assert(edge.x < initial.x);
        await page.mouse.move(width+100,y,{steps:10});
        assert((await offset()).x < edge.x-100);
        await page.mouse.move(width-6,y,{steps:10});
        const paused=await offset();
        await page.waitForTimeout(400);
        assert.deepEqual(await offset(),paused);
        await page.mouse.down();
        await page.mouse.move(width-106,y,{steps:5});
        await page.mouse.up();
        assert(await page.isVisible('#scope-view'));
        const pulled=await offset();
        assert(Math.abs(paused.x-pulled.x-100)<2);
        // A bounded mouse can reach both extremes in a single sweep each.
        await page.mouse.move(20,y,{steps:20});
        const farLeft=await offset();
        await page.mouse.move(width-20,y,{steps:22});
        const farRight=await offset();
        assert(farLeft.x>width && farRight.x < -width);
        // Move well past the window in both directions. The system pointer stays
        // locked while the view reaches each edge, then responds to a reversal.
        await page.evaluate(()=>{
          window.samples=[];
          document.addEventListener('mousemove',e=>samples.push([e.clientX,e.clientY]));
        });
        // Playwright input alone skips the OS cursor warp, so also check
        // the requested lock mode and every step across the painting.
        assert.equal(await page.evaluate(()=>window.centeringLock),true);
        const beforeWarp=await offset();
        await page.evaluate(()=>document.dispatchEvent(new PointerEvent('pointermove',{
          movementX:-innerWidth*.47, movementY:innerHeight*.28, pointerType:'mouse'
        })));
        assert.deepEqual(await offset(),beforeWarp);
        await page.mouse.move(4500,450,{steps:15});
        const right=await offset();
        assert(right.x < -width);
        await page.mouse.move(-4500,450,{steps:30});
        const left=await offset();
        assert(left.x > width);
        assert.equal(await page.evaluate(()=>new Set(samples.map(String)).size),1);
        const gain=(left.x-right.x)/(width*.9);
        const d=await offset();
        const cx=Math.round(-4500+d.x/gain), cy=Math.round(450+d.y/gain);
        await page.mouse.move(cx,cy,{steps:22});
        for (const direction of [1,-1]) {
          for (let dx=-80;dx<=80;dx+=8) {
            await page.mouse.move(cx+direction*dx,cy);
            const target=await offset();
            assert(Math.abs(target.x+direction*dx*gain)<4 && Math.abs(target.y)<4,
              'Unexpected displacement crossing the center at '+dx);
          }
        }
        await page.mouse.move(cx,cy);
        await checkFraming();
        await page.mouse.down();
        await page.mouse.up();
      }
      await page.waitForSelector('#town:visible');
      assert.deepEqual(await page.locator('.vista img').evaluate(async img=>{
        await img.decode();
        return [img.naturalWidth,img.naturalHeight];
      }),[5451,2598]);
      if (process.argv[2]) await page.screenshot({path:process.argv[2]+'/lake-dome'+width+'.png'});
      async function reloadOutside(step=null,facing=null) {
        if (width!==390 && width!==1440) return;
        const props=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('museum.props.v1')));
        const saved=await props();
        assert(saved.assembled);
        await page.reload();
        assert(await page.isVisible('#town'));
        assert.equal(await page.getAttribute('#town','data-step'),step);
        assert.equal(await page.getAttribute('#town','data-facing'),facing);
        assert(await page.evaluate(()=>document.querySelector('main').inert));
        assert.deepEqual(await props(),saved);
      }
      await reloadOutside();
      const landscape=await page.locator('.vista img').boundingBox();
      assert(Math.abs(landscape.height-Math.min(width,height)*.96)<1);
      assert.equal(await page.getAttribute('.vista img','src'),'assets/museum/lake-dome-hd.webp');
      assert.equal(await page.locator('#town button:visible').count(),1);
      await click('#enter-museum');
      assert.equal(await page.getAttribute('#town','data-step'),'court');
      await checkDetail('forecourt');
      await click('#town-back');
      assert.equal(await page.getAttribute('#town','data-step'),null);
      assert(!await page.isVisible('#town-back'));
      await click('#enter-museum');
      assert.equal(await page.getAttribute('#town','data-step'),'court');
      await reloadOutside('court');
      const court = await page.locator('#enter-museum').boundingBox();
      if (height>width) assert(court.width<width && court.width>width*.9,'Both wings fit on a phone');
      assert(court.height>Math.min(width,height)*.5 && court.y>0 && court.y+court.height<height);
      if (process.argv[2]) await page.screenshot({path:process.argv[2]+'/court-front'+width+'.png'});
      await click('#court-left');
      assert.equal(await page.getAttribute('#town','data-facing'),'left');
      await reloadOutside('court','left');
      await checkDetail('left');
      if (process.argv[2]) await page.screenshot({path:process.argv[2]+'/court-left'+width+'.png'});
      assert(!await page.isVisible('#enter-museum'));
      await click('#court-right');
      assert(await page.isVisible('#enter-museum'));
      await page.keyboard.press('ArrowRight');
      assert.equal(await page.getAttribute('#town','data-facing'),'right');
      await reloadOutside('court','right');
      await checkDetail('right');
      if (process.argv[2]) await page.screenshot({path:process.argv[2]+'/court-right'+width+'.png'});
      await page.keyboard.press('ArrowLeft');
      assert.equal(await page.getAttribute('#town','data-facing'),null);
      await click('#enter-museum');
      assert.equal(await page.getAttribute('#town','data-step'),'door');
      assert.equal(await page.locator('#town .arrow:visible').count(),1);
      await page.keyboard.press('ArrowDown');
      assert.equal(await page.getAttribute('#town','data-step'),'court');
      await click('#enter-museum');
      await reloadOutside('door');
      await checkDetail('threshold');
      if (process.argv[2]) await page.screenshot({path:process.argv[2]+'/hd-door'+width+'.png'});
      const gate = await page.locator('#enter-museum').boundingBox();
      assert(Math.abs(gate.x+gate.width/2-width/2)<1);
      assert(Math.abs(gate.y+gate.height/2-height/2)<1);
      assert(!await page.isVisible('#museum'));
      await page.mouse.click(gate.x-20,height/2);
      assert.equal(await page.getAttribute('#town','data-step'),'door');
      await click('#enter-museum');
      await reloadOutside('open');
      assert.equal(await page.getAttribute('#town','data-step'),'open');
      assert.equal(await page.getAttribute('#painted-town','src'),'assets/museum/lake-dome.webp');
      await click('#town-back');
      assert.equal(await page.getAttribute('#painted-town','src'),'assets/museum/lake-dome-cover.webp');
      assert.equal(await page.getAttribute('#town','data-step'),'door');
      await click('#enter-museum');
      if (process.argv[2]) await page.screenshot({path:process.argv[2]+'/hd-open'+width+'.png'});
      assert(await page.isVisible('#museum'));
      assert(await page.evaluate(()=>document.querySelector('main').inert));
      const frame = await page.locator('#island').boundingBox();
      assert(frame.x>gate.x && frame.x+frame.width<gate.x+gate.width);
      await page.mouse.click(gate.x-20,height/2);
      assert(await page.isVisible('#town'));
      await click('#enter-museum');
      assert(!await page.isVisible('#town'));
      assert.equal(await page.evaluate(()=>history.state?.museumOutside),undefined);
      assert.equal(await page.getAttribute('#town','data-step'),null);
      assert(!(await page.evaluate(()=>document.querySelector('main').inert)));
      assert(await page.isVisible('#museum'));
      assert.equal(await page.getAttribute('#painted-town','src'),'assets/museum/lake-dome.webp');
      assert.deepEqual(await page.locator('#painted-town').evaluate(async img=>{
        await img.decode();
        return [img.naturalWidth,img.naturalHeight];
      }),[1817,866]);
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('ArrowLeft');
      assert.equal(await page.getAttribute('#painted-town','src'),'assets/museum/lake-dome-spring.webp');
      assert.deepEqual(errors,[]);
      console.log(width,'passed');
      await page.close();
    }
    const gallery = await browser.newPage({reducedMotion:'reduce'});
    await gallery.route('https://estate.raineymisty.com/member.js',route=>route.abort());
    await gallery.goto(pathToFileURL('index.html').href);
    const checkPainting = async name => {
      const src = 'assets/museum/lake-dome-'+name+'.webp';
      assert.equal(await gallery.getAttribute('#painted-town','src'),src);
      assert.equal(await gallery.getAttribute('#menu [aria-controls=museum] img','src'),'assets/museum/menu-building.webp');
      assert.deepEqual(await gallery.locator('#painted-town').evaluate(async img=>{
        await img.decode();
        return [img.naturalWidth,img.naturalHeight];
      }),[1817,866]);
      if (process.argv[2]) await gallery.locator('#island').screenshot({path:process.argv[2]+'/gallery-'+name+'.png'});
    };
    await checkPainting('cover');
    const turn = key => gallery.keyboard.press(key);
    for (const name of ['spring','summer','autumn','winter','spring']) {
      for (let n=0;n<5;n++) await turn(name==='summer'?'ArrowLeft':'ArrowRight');
      await checkPainting(name);
    }
    for (const name of ['night','spring']) {
      await turn('ArrowLeft');
      await gallery.click('#sconce');
      await turn('ArrowRight');
      await checkPainting(name);
    }
    await gallery.clock.install();
    await turn('ArrowRight');
    await gallery.clock.fastForward(120001);
    await turn('ArrowLeft');
    await checkPainting('summer');
    await gallery.reload();
    await checkPainting('cover');
    await gallery.close();
    console.log('Cover, seasons, night and reload passed');
    // An embedded browser may not grant pointer lock. Start from a pre-frame save.
    const page = await browser.newPage({viewport:{width:1440,height:900}});
    await page.route('https://estate.raineymisty.com/member.js',route=>route.abort());
    await page.addInitScript(()=>{
      Element.prototype.requestPointerLock=()=>Promise.reject();
      localStorage.setItem('museum.props.v1', JSON.stringify({
        moved:true, locations:{scope:'bag','fp-lens':'scope'}
      }));
    });
    await page.goto(pathToFileURL('index.html').href);
    assert(await page.isVisible('[data-item=fp-lens] img[src$="magnifier-frame.webp"]'));
    await page.reload();
    const savedScope = await page.locator('[data-item=scope]').boundingBox();
    await page.mouse.move(savedScope.x+10,savedScope.y+10);
    await page.mouse.down();
    await page.mouse.move(savedScope.x+19,savedScope.y+10);
    await page.mouse.up();
    assert(await page.isVisible('#scope-view'));
    assert(!await page.isVisible('#held'));
    const position=()=>page.locator('#painted-town').boundingBox();
    const initial=await position();
    await page.mouse.move(1378,180);
    await page.mouse.move(1377,180);
    assert(Math.abs((await position()).x-initial.x)<2);
    await page.mouse.move(720,450);
    const stable=await position();
    assert(Math.abs(stable.x-initial.x)<2 && stable.y===initial.y);
    await page.waitForSelector('#scope-view.drag-only');
    for(let n=0;n<2;n++){
      await page.mouse.move(720,350);
      await page.mouse.down();
      await page.mouse.move(720,350+(450-stable.y-stable.height/2)/2,{steps:6});
      await page.mouse.up();
    }
    const aimed=await position();
    assert(Math.abs(aimed.y+aimed.height/2-450)<2);
    await page.waitForTimeout(250);
    assert.deepEqual(await position(),aimed);
    await page.mouse.down();
    await page.mouse.up();
    assert(await page.isVisible('#scope-blink'));
    await checkClosing(page);
    assert.equal(await page.locator('main').evaluate(el=>getComputedStyle(el).clipPath),'none');
    const waitForLake=()=>page.waitForSelector('#town:not([inert]):visible');
    await waitForLake();
    assert(!await page.isVisible('#scope-blink'));
    // Check each state synchronously with motion enabled, including backtracking.
    const still = async step => {
      const state = await page.locator('#town').evaluate(el=>[
        el.dataset.step || null, el.getAnimations({subtree:true}).length
      ]);
      assert.deepEqual(state,[step,0]);
    };
    await still(null);
    await page.click('#enter-museum');
    await still('court');
    for (const [key,step] of [['ArrowDown',null],['Enter','court'],['Enter','door'],['Enter','open']]) {
      await page.keyboard.press(key);
      await still(step);
    }
    assert(await page.isVisible('#museum'));
    await page.keyboard.press('Enter');
    await page.waitForSelector('#town',{state:'hidden'});
    await page.click('[data-item=scope]');
    for(let i=0;i<4;i++) await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowRight');
    const offCentre=await position();
    assert(offCentre.x+offCentre.width/2 < 700);
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await page.evaluate(async()=>{
      const align=document.querySelector('.world').getAnimations()[0];
      {
        const img=document.querySelector('#painted-town');
        if (Math.abs(img.offsetWidth-img.getBoundingClientRect().width)>1)
          throw Error('Blink must only translate the artwork');
      }
      await align.finished;
    });
    const centred=await position();
    assert(Math.abs(centred.x+centred.width/2-720)<1);
    assert(Math.abs(centred.y+centred.height/2-450)<1);
    await page.waitForSelector('#town[inert]:visible');
    await page.keyboard.press('Enter');
    await waitForLake();
    await still(null);
    const lake=await page.locator('.vista img').boundingBox();
    for (const key of ['x','y','width','height']) assert(Math.abs(lake[key]-centred[key])<2);
    await page.keyboard.press('Escape');
    await page.click('[data-item=scope]');
    for(let i=0;i<4;i++) await page.keyboard.press('ArrowUp');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    await page.waitForSelector('#scope-view',{state:'hidden'});
    assert(!await page.isVisible('#town'));
    assert(!await page.locator('main').evaluate(el=>el.inert));
    console.log('Blink alignment, cancellation, unlocked mouse and legacy inventory passed');
  } finally { await browser.close(); }
})();
