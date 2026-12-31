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
      await click('#quill');
      if (touch) await use('#nose');
      await click('#prev');
      await use('#inkwell');
      assert(!await page.isVisible(feather));
      await page.reload();
      assert(!await page.isVisible('#perched'));
      assert(!await page.isVisible('#quill'));
      await click('#prev');
      assert.equal(await page.locator('#inkwell img').count(),1);
      await click('#inkwell.full');
      assert.equal(await page.locator(feather+' img').getAttribute('alt'),'黑羽毛');
      assert.equal(await page.locator(feather+' img').getAttribute('src'),'assets/dusk/feather.webp');
      assert(!await page.isVisible('#inkwell.full'));
      await page.reload();
      if (!touch) await use('#nose');
      assert(await page.isVisible('#marble.moved'));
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
