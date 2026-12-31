const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');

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

      for (const id of ['dusk','hall','fineprint','room','museum']) {
        await click(scope);
        assert(await page.isVisible('#scope-view'));
        await page.keyboard.press('Enter');
        assert(!await page.isVisible('#town'));
        assert(await page.isVisible('#'+id));
        if (id!=='museum') await click('#prev');
      }
      await click(scope);
      const offset = () => page.evaluate(()=>{
        const r = document.querySelector('#painted-town').getBoundingClientRect();
        return {x:r.left+r.width/2-innerWidth/2,y:r.top+r.height/2-innerHeight/2};
      });
      if (touch) {
        const d = await offset();
        const session = await page.context().newCDPSession(page);
        for (const [type,t] of [['touchStart',0],['touchMove',.5],['touchMove',1],['touchEnd',1]]) {
          const point = {x:width/2-d.x*t,y:height*.2-d.y*t};
          await session.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[point]});
        }
        await page.touchscreen.tap(width/2,height/2);
      } else {
        await page.waitForFunction(()=>document.pointerLockElement?.id==='scope-view');
        // Move well past the window in both directions. The system pointer stays
        // locked while the view reaches each edge, then responds to a reversal.
        await page.evaluate(()=>{
          window.samples=[];
          document.addEventListener('mousemove',e=>samples.push([e.clientX,e.clientY]));
        });
        const slot=await page.evaluate(()=>document.pointerLockElement.id);
        assert.equal(slot,'scope-view');
        await page.mouse.move(4500,450,{steps:15});
        const right=await offset();
        assert(right.x < -width);
        await page.mouse.move(-4500,450,{steps:30});
        const left=await offset();
        assert(left.x > width);
        assert.equal(await page.evaluate(()=>new Set(samples.map(String)).size),1);
        const d=await offset();
        await page.mouse.move(-4500+d.x/.8,450+d.y/.8,{steps:22});
        await page.mouse.down();
        await page.mouse.up();
      }
      await page.waitForSelector('#town:visible');
      for (const id of ['#hotel','#academy']) {
        const far = await page.locator(id).boundingBox();
        await click(id);
        const near = await page.locator(id).boundingBox();
        assert(near.height > far.height*2 && near.y>=0 && near.y+near.height<height);
        await click('#square-back');
      }
      await click('#enter-museum');
      assert(await page.isVisible('#museum'));
      assert.deepEqual(errors,[]);
      console.log(width,'passed');
      await page.close();
    }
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
    await page.click('[data-item=scope]');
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
      await page.mouse.move(720,350+stable.height*.25,{steps:6});
      await page.mouse.up();
    }
    const aimed=await position();
    assert(Math.abs(aimed.y+aimed.height/2-450)<2);
    await page.waitForTimeout(250);
    assert.deepEqual(await position(),aimed);
    await page.mouse.down();
    await page.mouse.up();
    assert(await page.isVisible('#town'));
    console.log('Unlocked mouse and legacy inventory passed');
  } finally { await browser.close(); }
})();
