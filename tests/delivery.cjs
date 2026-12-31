// Use the real origins in an isolated context. By default serve both sibling checkouts.
const {chromium}=require('playwright');
const path=require('node:path');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const museum='https://museum.raineymisty.com/';
const hall='https://www.raineymisty.com/';
const live=process.argv.includes('--live');
(async()=>{
  const browser=await chromium.launch({channel:'msedge'});
  try {
    for(const [width,height] of [[1366,768],[390,844]]){
      const ctx=await browser.newContext({viewport:{width,height},hasTouch:width<600});
      ctx.setDefaultTimeout(live?30000:8500);
      const errors=[];
      ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
      if(!live)await ctx.route('**/*',route=>{
        const url=new URL(route.request().url());
        const repo=url.origin+'/'===hall?'Hall':url.origin+'/'===museum?'Museum':'';
        if (repo==='Hall' && process.argv.includes('--hall')) return route.continue();
        if(!repo)return route.abort();
        const file=path.resolve('..',repo,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
        if(!file.startsWith(path.resolve('..',repo)+path.sep)||!fs.existsSync(file))return route.abort();
        return route.fulfill({path:file});
      });
      const p=await ctx.newPage();
      const shot=(page,name)=>process.env.CARD_SHOTS? page.screenshot({path:path.join(process.env.CARD_SHOTS,name+'-'+width+'.png')}):null;
      await p.goto(museum);
      await p.click('#tower');
      await shot(p,'powered-off');
      await p.click('#prev');
      await p.waitForSelector('#hall:visible');
      await p.click('#h-box');
      await p.click('#slot');
      assert.doesNotMatch(await p.innerText('#text'),/已投|待取件/);
      await p.click('dialog[open] form button');
      await p.click('#back');
      await p.click('#h-stamp');
      await p.click('#h-card');
      await p.click('[data-item=h-card]');
      const message='傍晚之前，记得来湖边。\nSee you by the lake.';
      await p.fill('#postcard textarea',message);
      await p.click('[data-item=h-stamp]');
      await p.click('#apply-stamp');
      await p.waitForSelector('#postcard img');
      await p.evaluate(()=>document.fonts.ready);
      await shot(p,'letter');
      await p.click('#back');
      assert.equal(await p.getAttribute('#menu a','href'),hall);
      await p.click('#h-box');
      const url=await p.getAttribute('#mailbox a','href');
      assert.match(url,/^https:\/\/www\.raineymisty\.com\/#museum-mail=[a-f0-9-]{36}$/);
      assert.equal(await p.getAttribute('#menu a','href'),url);
      assert.equal(await p.getAttribute('#islands a:nth-of-type(2)','href'),url);
      const [q]=await Promise.all([ctx.waitForEvent('page'),p.click('#mailbox a')]);
      await q.waitForSelector('body.ready');
      const item=q.locator('.desk-pieces > div:has([data-entity="museum-mail"])');
      await item.waitFor({state:'visible'});
      assert.equal(q.url(),hall);
      await shot(q,'arrival');
      assert(await q.evaluate(message=>{
        const card=Hall.entities.get('museum-mail');
        const node=card.element.parentElement;
        return card.angle===0 && card.faceLabel().includes(message) &&
          [...Hall.entities.values()].every(i=>i===card||!i.element.parentElement||i.element.parentElement.hidden||Number(i.element.parentElement.style.zIndex)<Number(node.style.zIndex));
      },message));
      await q.mouse.click(width/2,height/2);
      assert(await q.evaluate(()=>Hall.entities.get('museum-mail').state.reverse));
      await q.waitForTimeout(400);
      await shot(q,'reverse');
      await p.waitForFunction(()=>!localStorage.getItem('museum.outbox.v1'));
      assert(!await q.evaluate(()=>JSON.stringify(localStorage).includes('museum-mail')));
      await q.reload();
      await q.waitForSelector('body.ready');
      assert(!await q.evaluate(()=>Hall.entities.has('museum-mail')));
      await q.goto(url);
      await q.reload();
      await q.waitForSelector('body.ready');
      assert(!await q.evaluate(()=>Hall.entities.has('museum-mail')));
      assert.deepEqual(errors,[]);
      console.log(live?'live':'local',width,'passed: stamp, delivery, top layer, flip, one use');
      await ctx.close();
    }
  } finally {await browser.close();}
})();
