const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({channel:'msedge'});
  try {
    for (const touch of [false,true]) {
      const viewport = touch ? {width:390,height:844} : {width:1280,height:800};
      const page = await browser.newPage({viewport, hasTouch:touch, reducedMotion:'reduce'});
      page.setDefaultTimeout(3000);
      await page.route('https://estate.raineymisty.com/member.js',route=>route.abort());
      await page.goto(pathToFileURL('index.html').href);
      const center = async selector => {
        const r = await page.locator(selector).boundingBox();
        return {x:r.x+r.width/2,y:r.y+r.height/2};
      };
      const tap = selector=>page.locator(selector)[touch?'tap':'click']();
      await tap('#island');
      await tap('#book');
      const from = await center('[data-item=book]');
      const to = await center('#monitor');
      const cdp = await page.context().newCDPSession(page);
      const send = (type,p)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:p?[p]:[]});
      if (touch) await send('touchStart',from);
      else {
        await page.mouse.move(from.x,from.y);
        await page.mouse.down();
      }
      for (const t of [.4,.7,1]) {
        const x = from.x+(to.x-from.x)*t, y = from.y+(to.y-from.y)*t;
        if(touch) await send('touchMove',{x,y});
        else await page.mouse.move(x,y);
        await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
        const item = await page.locator('#held').boundingBox();
        assert(item && item.width>=76 && Math.abs(item.x+item.width/2-x)<1);
        assert(Math.abs(item.y+item.height/2-y)<1,JSON.stringify({item,x,y}));
      }
      if (touch) await send('touchEnd');
      else await page.mouse.up();
      await page.waitForSelector('#notes textarea');
      await tap('dialog:not(#menu) form button');
      for (const [source,prop] of [['drawer0','drawers'],['fp-cabinet','files'],['h-drawer0','postal']]) {
        await tap('#'+source);
        if (touch) await page.setViewportSize({width:844,height:390});
        await page.waitForFunction(([id,prop])=>{
          const r=document.getElementById(id).getBoundingClientRect();
          const p=document.getElementById(prop).getBoundingClientRect();
          const bg=document.querySelector('.backdrop').getBoundingClientRect();
          return Math.abs(r.left-p.left)<1 && Math.abs(r.width-p.width)<1 &&
            bg.left<=0 && bg.right>=innerWidth;
        },[source,prop]);
        if(prop!=='files') assert.equal(await page.locator('#'+prop+' .front img').first().getAttribute('src'),
          await page.locator('#'+source+' img').getAttribute('src'));
        await tap('#back');
        await page.setViewportSize(viewport);
        await tap('#next');
      }
      console.log(touch?'touch passed':'mouse passed');
      await page.close();
    }
  } finally {await browser.close();}
})();
