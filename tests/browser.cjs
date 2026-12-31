const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
(async () => {
  const browser = await chromium.launch({channel:'msedge'});
  try {
    for (const [width,height] of [[1440,900],[390,844],[844,390],[320,568],[1672,941]]) {
      const page = await browser.newPage({ viewport:{width,height}, hasTouch:width<1000, reducedMotion:width===1440?'no-preference':'reduce' });
      page.setDefaultTimeout(4000);
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route('https://estate.raineymisty.com/member.js', route=>route.abort());
      await page.goto(pathToFileURL('gamecoach.html').href);
      await page.waitForURL('**/index.html#room');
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
          const parts = [...scene.querySelectorAll(':scope > :is([id],img):not([hidden])')].map(el=>el.getBoundingClientRect());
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
        const foot = id === '#museum' ? 767 : 712;
        assert(Math.abs(bounds.top-206)<1 && Math.abs(bounds.foot-foot)<2, id+' vertical frame');
      }
      await checkStage('#room');
      await snap('wall');
      const visible = selector => page.locator(selector).isVisible();
      const value = selector => page.locator(selector).textContent();
      const card = 'dialog:not(#menu)';
      const dismiss = () => press(card + ' form button');
      const inspect = async (selector, title) => {
        await press(selector);
        assert(await visible(card),selector);
        assert.match(await value('#title'),title);
      };
      const near = async (trigger,id) => {
        await press(trigger);
        assert(await visible(id),id);
        assert(!await visible('#next'));
        assert(!await visible(card));
        await page.keyboard.press('ArrowRight');
        assert(await visible(id));
        const back = await page.locator('#back').boundingBox();
        const prop = await page.locator(id).boundingBox();
        assert(prop.y>=0 && prop.y+prop.height<back.y+10, id+' fits above return');
      };
      const pickup = async id => {
        await press('#'+id);
        assert(!await visible('#'+id));
        assert(await visible('[data-item="'+id+'"]'));
        assert(!await visible(card));
      };
      async function drawers(id,trigger,item) {
        await near(trigger+'0',id);
        assert.equal(await page.locator(id+' .open').count(),0);
        await snap(id.slice(1));
        for(let i=0;i<3;i++) {
          const row = id+' .drawer:nth-child('+(i+1)+')';
          const before = await page.locator('.world').boundingBox();
          await press(row+' .front');
          assert.deepEqual(await page.locator('.world').boundingBox(),before);
          const face = await page.locator(row+' .front').boundingBox();
          const back = await page.locator('#back').boundingBox();
          assert(face.y+face.height < back.y, id+' bottom drawer fits');
          assert.equal(await page.locator(id+' .open').count(),1);
          if (id==='#drawers' && i===2) {
            await snap('bottom');
            await press('[data-occupant=key]');
          }
          if (i===0) {
            const place='[data-place='+id.slice(1)+'-0-0]';
            await snap(id.slice(1)+'-open');
            await press(place);
            await press('[data-item='+item+']');
            await press(place);
            assert.equal(await page.locator(place).getAttribute('data-occupant'),item);
          }
          await press(row+' .front');
          assert.equal(await page.locator(row+' .front').getAttribute('aria-expanded'),'false');
        }
        await press('#back');
      }
      assert(!await visible('#inventory'));
      await near('#board','#tactics');
      assert.equal(await page.locator('#tactics .magnet').count(),10);
      await snap('tactics');
      const piece = page.locator('#tactics .blue').first();
      const original = await piece.getAttribute('aria-label');
      await piece.click();
      const role = await piece.getAttribute('aria-label');
      assert.notEqual(original,role);
      await press('#back');
      await near('#clock','#dial');
      await press('#dial .minute');
      await snap('dial');
      await press('#dial .minute');
      for(let i=0;i<10;i++) await press('#dial .hour');
      assert(await visible('#dial.aligned'));
      await snap('aligned');
      await press('#dial .clock-key');
      assert(await visible('[data-item=winder]'));
      assert(!await visible('#dial .clock-key'));
      await press('#back');
      await drawers('#drawers','#drawer','disk');
      await inspect('#monitor',/GameCoach/);
      assert.equal(await page.locator('#links a:visible').count(),2);
      await dismiss();
      await inspect('#headset',/Coach/);
      await dismiss();
      await pickup('book');
      await press('[data-item=book]');
      await inspect('#monitor',/训练笔记/);
      await page.locator('#notes textarea').fill('小龙团');
      await dismiss();
      await press('#tower');
      await inspect('#monitor',/电源已关闭/);
      await page.keyboard.press('Escape');
      await press('#next');
      await page.locator('#fineprint').evaluate(el => Promise.all(el.getAnimations().map(a=>a.finished)));
      await checkStage('#fineprint');
      await snap('fineprint');
      await inspect('#fp-sign',/Fineprint/);
      assert.equal(await page.locator('#fine-links a:visible').count(),2);
      await dismiss();
      for (const key of ['eob','bill']) {
        await inspect('#fp-'+key, /合同|结算|账单/);
        await dismiss();
      }
      await pickup('fp-lens');
      await press('[data-item=fp-lens]');
      await near('#fp-contract','#policy.read');
      await snap('policy');
      await press('#back');
      await press('#fp-bell');
      assert.equal(await page.locator('#fp-window').getAttribute('aria-expanded'),'false');
      await snap('bell');
      assert(!await visible(card));
      await inspect('#counter-slip',/120/);
      await dismiss();
      await press('#fp-window');
      assert(await visible('#fp-grille'));
      await near('#fp-calculator','#machine');
      assert(await visible('#inventory'));
      assert(!await visible('#receipt'));
      await press('#crank');
      await snap('machine');
      await inspect('#receipt',/120/);
      await dismiss();
      for(const key of '5C389←5') await press('.keys button:text-is("'+key+'")');
      assert.equal(await value('#machine output'),'$385');
      await press('#crank');
      await inspect('#receipt',/385/);
      await dismiss();
      await press('#back');
      await near('#fp-cabinet','#files');
      const door=i=>'#files .door:nth-of-type('+i+')';
      assert.equal(await page.locator('#files .door').count(),4);
      await press(door(1));
      await press(door(2));
      await press(door(3));
      await press(door(4));
      for (let i=1;i<=4;i++) assert.equal(await page.locator(door(i)).getAttribute('aria-expanded'),String(i<=2));
      await press('[data-item=key]');
      await press(door(4));
      assert.equal(await page.locator(door(4)).getAttribute('aria-expanded'),'false');
      await press(door(3));
      await press('[data-occupant=silver]');
      await press('[data-item=silver]');
      await press(door(4));
      assert(await visible('[data-occupant=coin]'));
      await snap('files-open');
      for (const [item,place] of [['key','files-2-1'],['silver','files-2-0']]) {
        await press('[data-item='+item+']');
        await press('[data-place='+place+']');
      }
      await press('#back');
      await press('#next');
      await page.locator('#hall').evaluate(el => Promise.all(el.getAnimations().map(a=>a.finished)));
      await checkStage('#hall');
      await snap('hall');
      for (const key of ['sign','cards']) {
        await inspect('#h-'+key,/Rainey|Tingxu|明信片/);
        await dismiss();
      }
      await pickup('h-card');
      await near('[data-item=h-card]','#postcard');
      const message = page.locator('#postcard textarea');
      await message.fill('湖边见');
      await press('#back');
      assert(await visible('[data-item=h-card][aria-pressed=true]'));
      await near('#h-box','#mailbox');
      assert.match(await value('#mailbox [role=status]'),/还没盖/);
      assert.equal(await message.inputValue(),'湖边见');
      await press('#back');
      await pickup('h-stamp');
      await near('[data-item=h-card]','#postcard');
      await press('[data-item=h-stamp]');
      await press('#apply-stamp');
      assert(await visible('#postcard img'));
      await snap('postcard');
      await press('#back');
      await press('[data-place=h-card]');
      await pickup('h-passport');
      await press('[data-item=h-stamp]');
      await inspect('[data-item=h-passport]',/护照/);
      assert.match(await value('#text'),/邮戳/);
      await dismiss();
      await press('[data-item=h-passport]');
      await inspect('#h-map',/护照/);
      assert.match(await value('#text'),/GameCoach.*Fineprint.*Hall/);
      await dismiss();
      await snap('items');
      await near('#h-map','#islands');
      assert.equal(await page.locator('#islands a:visible').count(),5);
      await snap('map');
      await press('#back');
      await near('#h-rack','#letters');
      await snap('letters');
      for(const letter of ['world','guest','play']) {
        await press('[data-letter='+letter+']');
        await inspect('[data-letter='+letter+']',/来自/);
        assert.equal(await page.locator('#post-links a').getAttribute('href'),'https://'+letter+'.raineymisty.com/');
        await dismiss();
      }
      await press('#back');
      await press('[data-item=fp-lens]');
      await near('#h-map','#islands.zoom');
      await press('#back');
      await drawers('#postal','#h-drawer','wax');
      await press('#prev');
      assert(await page.locator('#fineprint').isVisible());
      await page.keyboard.press('ArrowRight');
      assert(await page.locator('#hall').isVisible());
      await press('#next');
      await page.locator('#dusk').evaluate(el => Promise.all(el.getAnimations().map(a=>a.finished)));
      await checkStage('#dusk');
      await press('#sconce');
      assert.equal(await value('#hours span'),'CLOSED');
      assert(!await visible('#quill'));
      await near('#inspect-lake','#lake-view');
      assert(await visible('#perched'));
      assert.equal(await page.locator('#cage-door').getAttribute('aria-expanded'),'false');
      await press('#cage-door');
      assert(!await visible('#perched'));
      if (width===1440) {
        assert(await visible('#flying'));
        assert(await visible('#drifting'));
      }
      await press('#back');
      assert.equal(await page.locator('#cage-door').getAttribute('aria-expanded'),'true');
      await press('#next');
      assert(await visible('main.night #museum'));
      await press('#prev');
      await page.waitForSelector('#quill:visible');
      await page.waitForSelector('#flying',{state:'hidden'});
      await press('#sconce');
      assert(await visible('#quill'));
      assert.equal(await page.locator('#cage-door').getAttribute('aria-expanded'),'true');
      await press('#cage-door');
      assert(!await visible('#perched'));
      await press('#sconce');
      assert(!await visible('#perched'));
      await press('#sconce');
      assert(!await visible('#perched'));
      assert(await visible('#quill'));
      await press('#next');
      assert(await page.locator('#museum').isVisible());
      await page.locator('#museum').evaluate(el => Promise.all(el.getAnimations().map(a=>a.finished)));
      await checkStage('#museum');
      await snap('museum');
      await inspect('#plaque', /Museum/);
      await dismiss();
      const painting=await page.locator('#island').boundingBox();
      await page.mouse.click(painting.x+painting.width/2,painting.y+painting.height/2);
      assert(await visible('#museum'));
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
      assert.equal(await page.locator('#inventory button').count(),5);
      assert.equal(await page.locator('#files .door[data-locked=false]').count(),4);
      for (const id of ['#files','#fp-cabinet']) {
        assert.equal(await page.locator(id+' .door[data-lock=key]').count(),1);
        assert.equal(await page.locator(id+' .door[data-lock=silver]').count(),1);
      }
      await press('#menu-toggle');
      await press('#reset-locks');
      await page.reload();
      assert.equal(await page.locator('#files .door[data-locked=true]').count(),2);
      assert.equal(await page.locator('[data-place=drawers-2-0]').getAttribute('data-occupant'),'key');
      assert.equal(await page.locator('[data-place=files-2-0]').getAttribute('data-occupant'),'silver');
      await press('[data-item=h-stamp]');
      await press('[data-place=book]');
      await page.reload();
      assert.equal(await page.locator('[data-place=book]').getAttribute('data-occupant'),'h-stamp');
      await press('[data-place=book]');
      await press('[data-item=h-stamp]');
      await press('#drawer2');
      await press('#drawers .drawer:last-child .front');
      await press('[data-place=drawers-2-1]');
      assert.equal(await page.locator('[data-place=drawers-2-1]').getAttribute('data-occupant'),'h-stamp');
      await press('#back');
      assert.equal(await piece.getAttribute('aria-label'),role);
      await press('[data-item=book]');
      await press('#monitor');
      assert.equal(await page.locator('#notes textarea').inputValue(),'小龙团');
      await page.goto(pathToFileURL('fineprint.html').href);
      await page.waitForURL('**/index.html#fineprint');
      assert(await page.locator('#fineprint').isVisible());
      await press('#menu-toggle');
      await press('#menu [aria-controls=hall]');
      assert(await page.locator('#hall').isVisible());
      await page.goto(pathToFileURL('hall.html').href);
      await page.waitForURL('**/index.html#hall');
      await pickup('h-card');
      await press('[data-item=h-card]');
      assert.equal(await page.locator('#postcard textarea').inputValue(),'湖边见');
      assert(await page.locator('#postcard img').isVisible());
      await press('#back');
      await press('[data-place=h-card]');
      assert(await visible('#h-card'));
      await pickup('h-card');
      await press('[data-item=h-card]');
      await press('#back');
      await press('#h-box');
      assert.match(await value('#mailbox [role=status]'),/已投进邮筒/);
      assert(!await visible('[data-item=h-card]'));
      assert.equal(await message.inputValue(),'');
      assert.match(await page.locator('#mailbox a').getAttribute('href'),/#museum-mail=/);
      await inspect('#slot',/邮筒/);
      assert.match(await value('#text'),/湖边见/);
      await dismiss();
      await press('#back');
      await press('#h-rack');
      await press('[data-letter=world]');
      await press('#letters button:nth-of-type(2)');
      assert.equal(await page.locator('#letters button:nth-of-type(2)').getAttribute('data-letter'),'world');
      assert.deepEqual(errors,[]);
      console.log(width,'passed');
      await page.close();
    }
  } finally {await browser.close();}
})();
