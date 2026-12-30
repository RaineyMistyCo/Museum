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
      assert.equal(await page.locator('button, [popover], #guide').count(), 0);
      assert.equal(await page.locator('main').innerHTML(), '');
      assert(await page.evaluate(() => {
        const main = document.querySelector('main');
        return getComputedStyle(document.documentElement).backgroundColor === 'rgb(25, 59, 54)'
          && getComputedStyle(main).backgroundImage === 'none'
          && getComputedStyle(main, '::after').content === 'none';
      }));
      assert.deepEqual(await page.locator('a').evaluateAll(links => links.map(a => a.href)),
        ['https://www.raineymisty.com/', 'https://profile.raineymisty.com/']);
      const brand = await page.locator('h1').boundingBox();
      const links = await page.locator('nav').boundingBox();
      assert(brand.x + brand.width < links.x);
      assert.equal(await page.locator('script').count(), 1);
      assert.equal(await page.locator('script').getAttribute('src'), script);
      assert.equal(await page.locator('[data-estate-member]').innerText(), 'Under Construction');
      assert(await page.locator('[data-estate-member]').isVisible());
      assert(await page.evaluate(() => document.documentElement.scrollHeight === innerHeight
        && document.documentElement.scrollWidth === innerWidth && document.images[0].naturalWidth > 0));
      if (process.argv[2]) await page.screenshot({path:path.join(process.argv[2], 'museum-'+width+'.png')});
    }
    console.log('Museum, external links and Estate fallback passed');
  } finally {
    await browser.close();
  }
})();
