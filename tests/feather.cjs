const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');

(async () => {
  const browser = await chromium.launch({channel:'msedge'});
  try {
    for (const [width,height] of [[1440,900],[390,844],[320,568],[844,390]]) {
      const touch = width < 1000;
      const page = await browser.newPage({ viewport:{width,height}, hasTouch:touch, reducedMotion:'reduce' });
      page.setDefaultTimeout(3500);
      await page.route('https://estate.raineymisty.com/member.js', route=>route.abort());
      await page.goto(pathToFileURL('index.html').href+'#dusk');
      const click = selector => page.locator(selector)[touch?'tap':'click']();
      const feather = '[data-item=feather]';
      const use = async target => {
        if (touch) {
          await click(feather);
          await click(target);
        } else {
          const from = await page.locator(feather).boundingBox();
          const to = await page.locator(target).boundingBox();
          await page.mouse.move(from.x+from.width/2,from.y+from.height/2);
          await page.mouse.down();
          await page.mouse.move(to.x+to.width/2,to.y+to.height/2,{steps:12});
          await page.mouse.up();
        }
      };
      if (touch) {
        await click('#sconce');
        await click('#next');
        await page.emulateMedia({reducedMotion:'no-preference'});
        const positions=await page.evaluate(async()=>{
          document.querySelector('#prev').click();
          const frames=[];
          const start=performance.now();
          do {
            await new Promise(requestAnimationFrame);
            frames.push(['#painting','#painting > svg','#cage-door'].map(selector=>
              document.querySelector(selector).getBoundingClientRect().top));
          } while (performance.now()-start<500);
          return frames;
        });
        assert(positions.length>1);
        for (const frame of positions) assert.deepEqual(frame,positions[0]);
        await page.emulateMedia({reducedMotion:'reduce'});
        await click('#sconce');
        await click('#inspect-lake');
        assert(await page.isVisible('#lake-view #painting'));
        await click('#back');
        assert.equal((await page.locator('#painting').boundingBox()).y,positions[0][0]);
      }
      await click('#cage-door');
      await click('#sconce');
      await click('#sconce');
      assert(await page.isVisible('#quill'));
      assert(!await page.isVisible('#perched'));
      await page.reload();
      assert(await page.isVisible('#quill'));
      assert(!await page.isVisible('#perched'));
      assert(await page.isDisabled('#nose'));
      assert(!await page.isVisible('#marble.moved'));
      const statue = page.locator('#marble');
      const scope = page.locator('#hidden-scope');
      const before = await statue.boundingBox();
      assert(!await scope.isVisible());
      // The scope becomes visible under the pedestal before recoil starts.
      await scope.evaluate(el => { el.hidden = false; });
      const prop = await scope.boundingBox();
      assert(prop.x > before.x + before.width*.17);
      assert(prop.x + prop.width < before.x + before.width*.81);
      assert(prop.y > before.y + before.height*.62);
      assert(prop.y + prop.height < before.y + before.height*.98);
      if (process.argv[2]) await page.screenshot({path:process.argv[2]+'/covered-'+width+'.png'});
      await scope.evaluate(el => { el.hidden = true; });
      await click('#quill');
      if (touch) await use('#nose');
      await click('#prev');
      await use('#inkwell');
      assert(!await page.isVisible(feather));
      await page.reload();
      assert(!await page.isVisible('#perched'));
      assert(!await page.isVisible('#quill'));
      assert(await page.isVisible('#hall'));
      assert.equal(await page.locator('#inkwell img').count(),1);
      await click('#inkwell.full');
      assert.equal(await page.locator(feather+' img').getAttribute('alt'),'黑羽毛');
      assert.equal(await page.locator(feather+' img').getAttribute('src'),'assets/dusk/feather.webp');
      assert(!await page.isVisible('#inkwell.full'));
      await page.reload();
      assert(await page.isVisible('#hall'));
      await click('#next');
      if (!touch) {
        await page.emulateMedia({reducedMotion:'no-preference'});
        await use('#nose');
        await page.waitForSelector('#marble.moved:not(.sneezing)',{timeout:5000});
      }
      assert(await page.isVisible('#marble.moved'));
      assert(await scope.isVisible());
      const after = await statue.boundingBox();
      assert(after.x > prop.x + prop.width);
      if (process.argv[2]) await page.screenshot({path:process.argv[2]+'/revealed-'+width+'.png'});
      await click('#cage-door');
      await click('#sconce');
      assert(!await page.isVisible('#perched'));
      assert(!await page.isVisible('#quill'));
      assert.equal(await page.locator(feather).count(),1);
      console.log(width,'passed');
      await page.close();
    }
  } finally { await browser.close(); }
})();
