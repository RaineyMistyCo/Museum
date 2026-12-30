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
      await snap('wall');
      for(const key of ['board','monitor','mouse','keyboard','headset','book','clock','drawer0','drawer1','drawer2']){
        await press('#'+key);
        assert(await page.locator('dialog:not(#menu)').isVisible());
        if(key==='board') {
          assert.equal(await page.locator('#teams span').count(),15);
          await snap('bp');
        }
        if(key==='monitor') assert.equal(await page.locator('#links a:visible').count(),2);
        if(key==='book') await page.locator('textarea').fill('小龙团');
        await press('dialog:not(#menu) button');
      }
      await press('#tower');
      await press('#monitor');
      assert.equal(await page.locator('#title').textContent(),'电源已关闭');
      await page.keyboard.press('Escape');
      await press('#next');
      assert(await page.locator('#fineprint').isVisible());
      await page.locator('#fineprint').evaluate(el => Promise.all(el.getAnimations().map(a=>a.finished)));
      await snap('fineprint');
      for (const key of ['sign','contract','window','grille','lens','eob','bill','calculator','file0','file1','file2','file3']) {
        if (key === 'window') await page.locator('#fp-window').click({position:{x:22,y:22}});
        else await press('#fp-'+key);
        assert(await page.locator('dialog:not(#menu)').isVisible(),key);
        if (key==='window') assert.equal(await page.locator('#fine-links a:visible').count(),2);
        await press('dialog:not(#menu) button');
      }
      await press('#fp-bell');
      await press('#receipt');
      assert.match(await page.locator('#title').textContent(),/120/);
      await press('dialog:not(#menu) button');
      await press('#next');
      assert(await page.locator('#room').isVisible());
      await press('#prev');
      assert(await page.locator('#fineprint').isVisible());
      await page.keyboard.press('ArrowRight');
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
      assert.equal(await page.locator('textarea').inputValue(),'小龙团');
      await page.goto(pathToFileURL('fineprint.html').href);
      await page.waitForURL('**/index.html#fineprint');
      assert(await page.locator('#fineprint').isVisible());
      assert.deepEqual(errors,[]);
      console.log(width,'passed');
      await page.close();
    }
  } finally {await browser.close();}
})();
