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
      await click('#fitting');
      assert(await page.isVisible('#workbench.assembled'));
      assert(!await page.isVisible('[data-item=fp-lens]'));
      await click('#socket');
      assert(await page.isVisible('[data-item=fp-lens]'));
      await click('[data-item=fp-lens]');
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
        const x = width-40, y = height/2;
        await page.mouse.move(x,y);
        const d = await offset();
        await page.mouse.move(x+d.x,y+d.y,{steps:6});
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
  } finally { await browser.close(); }
})();
