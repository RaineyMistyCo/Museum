const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
(async () => {
  const browser = await chromium.launch({channel:'msedge'});
  try {
    for (const [width,height] of [[1440,900],[390,844],[844,390],[320,568],[1672,941]]) {
      const page = await browser.newPage({ viewport:{width,height}, hasTouch:width<1000 });
      page.setDefaultTimeout(2000);
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route('https://estate.raineymisty.com/member.js', route=>route.abort());
      await page.goto(pathToFileURL('gamecoach.html').href);
      await page.waitForURL('**/index.html');
      const press = selector => page.locator(selector)[width<1000?'tap':'click']();
      const snap = async name => {
        if (process.argv[2]) await page.screenshot({path:path.join(process.argv[2],name+'-'+width+'.png'),animations:'disabled'});
      };
      assert.equal(await page.locator('[data-estate-member]').innerText(),'Under Construction');
      assert(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth &&
        document.documentElement.scrollHeight===innerHeight &&
        [...document.images].every(img=>!img.src || img.naturalWidth)));
      async function checkStage(id) {
        const bounds = await page.locator(id).evaluate(scene => {
          const rect = scene.getBoundingClientRect();
          const floor = document.querySelector('.floor').getBoundingClientRect();
          const trim = document.querySelector('.skirting').getBoundingClientRect();
          const parts = [...scene.querySelectorAll(':scope > [id]:not([hidden])')].map(el=>el.getBoundingClientRect());
          return {
            floor:floor.top, trim:trim.bottom,
            left:(Math.min(...parts.map(r=>r.left))-rect.left)*1672/rect.width,
            right:(Math.max(...parts.map(r=>r.right))-rect.left)*1672/rect.width,
            top:(Math.min(...parts.map(r=>r.top))-rect.top)*941/rect.height,
            foot:(Math.max(...parts.map(r=>r.bottom))-rect.top)*941/rect.height
          };
        });
        assert(Math.abs(bounds.floor-height*.7333)<1 && Math.abs(bounds.trim-bounds.floor)<1, id);
        assert(bounds.left>=448 && bounds.right<=1224, id+' horizontal frame');
        assert(Math.abs(bounds.top-206)<1 && Math.abs(bounds.foot-712)<2, id+' vertical frame');
      }
      await checkStage('#room');
      await snap('wall');
      for(const key of ['board','monitor','mouse','keyboard','headset','book','clock','drawer0','drawer1','drawer2']){
        await press('#'+key);
        assert(await page.locator('dialog:not(#menu)').isVisible());
        if(key==='board') {
          assert.equal(await page.locator('#teams span').count(),15);
          await snap('bp');
        }
        if(key==='monitor') assert.equal(await page.locator('#links a:visible').count(),2);
        if(key==='book') await page.locator('#notes textarea').fill('小龙团');
        await press('dialog:not(#menu) form button');
      }
      await press('#tower');
      await press('#monitor');
      assert.equal(await page.locator('#title').textContent(),'电源已关闭');
      await page.keyboard.press('Escape');
      await press('#next');
      assert(await page.locator('#fineprint').isVisible());
      await page.locator('#fineprint').evaluate(el => Promise.all(el.getAnimations().map(a=>a.finished)));
      await checkStage('#fineprint');
      await snap('fineprint');
      for (const key of ['sign','contract','window','grille','lens','eob','bill','calculator','file0','file1','file2','file3']) {
        if (key === 'window') await page.locator('#fp-window').click({position:{x:22,y:22}});
        else await press('#fp-'+key);
        assert(await page.locator('dialog:not(#menu)').isVisible(),key);
        if (key==='window') assert.equal(await page.locator('#fine-links a:visible').count(),2);
        await press('dialog:not(#menu) form button');
      }
      await press('#fp-bell');
      await press('#receipt');
      assert.match(await page.locator('#title').textContent(),/120/);
      await press('dialog:not(#menu) form button');
      await press('#next');
      assert(await page.locator('#hall').isVisible());
      await page.locator('#hall').evaluate(el => Promise.all(el.getAnimations().map(a=>a.finished)));
      await checkStage('#hall');
      await snap('hall');
      for (const key of ['sign','map','world','guest','play','quill','stamp','card','passport','cards','box','drawer0','drawer1','drawer2']) {
        await press('#h-'+key);
        assert(await page.locator('dialog:not(#menu)').isVisible(),key);
        assert(await page.locator('#title').innerText());
        if (key==='map') assert.equal(await page.locator('#post-links a').count(),5);
        if (key==='quill') await page.locator('#postcard textarea').fill('湖边见');
        if (key==='stamp') {
          assert(await page.locator('#postcard img').isVisible());
          await snap('postcard');
        }
        if (key==='passport') assert.match(await page.locator('#text').textContent(),/GameCoach.*Fineprint.*Hall/);
        await press('dialog:not(#menu) form button');
      }
      await press('#prev');
      assert(await page.locator('#fineprint').isVisible());
      await page.keyboard.press('ArrowRight');
      assert(await page.locator('#hall').isVisible());
      await press('#next');
      assert(await page.locator('#room').isVisible());
      await press('#menu-toggle');
      assert.equal(await page.locator('#menu [aria-current]').textContent(),'GameCoach');
      await snap('menu');
      await page.keyboard.press('ArrowRight');
      assert(await page.locator('#room').isVisible());
      await press('#menu [aria-controls=fineprint]');
      assert(await page.locator('#fineprint').isVisible());
      await press('#menu-toggle');
      assert.equal(await page.locator('#menu [aria-current]').textContent(),'Fineprint');
      await page.keyboard.press('Escape');
      assert(!await page.locator('#menu').isVisible());
      await press('#menu-toggle');
      await press('#menu [aria-controls=room]');
      assert(await page.locator('#room').isVisible());
      await page.reload();
      await press('#book');
      assert.equal(await page.locator('#notes textarea').inputValue(),'小龙团');
      await page.goto(pathToFileURL('fineprint.html').href);
      await page.waitForURL('**/index.html#fineprint');
      assert(await page.locator('#fineprint').isVisible());
      await press('#menu-toggle');
      await press('#menu [aria-controls=hall]');
      assert(await page.locator('#hall').isVisible());
      await page.goto(pathToFileURL('hall.html').href);
      await page.waitForURL('**/index.html#hall');
      await press('#h-card');
      assert.equal(await page.locator('#postcard textarea').inputValue(),'湖边见');
      assert(await page.locator('#postcard img').isVisible());
      await press('#seal');
      assert(!await page.locator('#postcard img').isVisible());
      assert.deepEqual(errors,[]);
      console.log(width,'passed');
      await page.close();
    }
  } finally {await browser.close();}
})();
