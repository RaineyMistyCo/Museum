const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');

(async () => {
  const browser = await chromium.launch({channel: 'msedge'});
  try {
    const page = await browser.newPage();
    const script = 'https://estate.raineymisty.com/member.js';
    await page.route(script, route => route.abort());
    for (const [width,height] of [[1440,900],[390,844],[844,390],[320,568]]) {
      await page.setViewportSize({width,height});
      await page.goto(pathToFileURL('index.html').href + '#archive');
      const guide = page.locator('#guide');
      assert(!await guide.isVisible());
      assert.equal(await page.locator('main').innerHTML(), '');
      assert.equal(await page.locator('script').count(), 1);
      assert.equal(await page.locator('script').getAttribute('src'), script);
      assert.equal(await page.locator('[data-estate-member]').innerText(), 'Under Construction');
      assert(await page.locator('[data-estate-member]').isVisible());
      assert(await page.evaluate(() => document.documentElement.scrollHeight === innerHeight
        && document.documentElement.scrollWidth === innerWidth && document.images[0].naturalWidth > 0));
      if (process.argv[2]) await page.screenshot({path:path.join(process.argv[2], 'foyer-'+width+'.png')});
      await page.getByRole('button', {name:'展馆导览'}).click();
      assert(await guide.isVisible());
      assert.equal(await guide.locator('[aria-current]').count(),1);
      assert.equal(await guide.locator('a').count(),3);
      const box = await guide.boundingBox();
      assert(box.x >= 0 && box.y + box.height <= height);
      if (process.argv[2]) await page.screenshot({path:path.join(process.argv[2], 'nav-'+width+'.png')});
      await page.keyboard.press('Escape');
      assert(!await guide.isVisible());
      await page.locator('button').click();
      await page.mouse.click(10, height/2);
      assert(!await guide.isVisible());
    }
    console.log('Foyer, navigation and Estate fallback passed');
  } finally {
    await browser.close();
  }
})();
