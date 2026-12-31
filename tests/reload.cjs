const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');

(async()=>{
  const browser=await chromium.launch({channel:'msedge'});
  try {
    for (const [width,height] of [[1440,900],[390,844]]) {
      const page=await browser.newPage({viewport:{width,height},hasTouch:width<500,reducedMotion:'reduce'});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.setDefaultTimeout(4000);
      await page.route('https://estate.raineymisty.com/member.js',r=>r.abort());
      await page.goto(pathToFileURL('index.html').href+'#hall');
      const press=selector=>page.locator(selector)[width<500?'tap':'click']();
      const props=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('museum.props.v1')));
      async function check(selector) {
        assert(await page.isVisible(selector),selector);
        const before=await props();
        await page.reload();
        assert.deepEqual(errors,[]);
        assert(await page.isVisible(selector),'after reload '+selector);
        assert.deepEqual(await props(),before);
      }
      async function closeup(source,target) {
        await press(source);
        await check(target);
        await press('#back');
      }
      for (const [wall,views] of [
        ['hall',[['#h-map','#islands'],['#h-box','#mailbox'],['#h-rack','#letters'],['#h-drawer0','#postal']]],
        ['dusk',[['#inspect-lake','#lake-view #painting']]],
        ['museum',[]],
        ['room',[['#clock','#dial'],['#board','#tactics']]],
        ['fineprint',[['#fp-contract','#policy'],['#fp-calculator','#machine']]]
      ]) {
        await check('#'+wall);
        if (wall==='dusk') await press('#sconce');
        for (const pair of views) await closeup(...pair);
        if (wall==='dusk') {
          assert(await page.isVisible('main.night #dusk'));
          await press('#sconce');
        }
        if (wall==='room') {
          await press('#drawer1');
          await press('#drawers .drawer:nth-child(2) .front');
          await check('#drawers .drawer:nth-child(2).open');
          await press('#back');
          await press('#monitor');
          await check('dialog[open] #detail');
          await page.keyboard.press('Escape');
        }
        if (wall==='fineprint') {
          await press('#fp-cabinet');
          await press('#files .door[data-locked=false] >> nth=0');
          await check('#files .door[aria-expanded=true]');
          await press('#back');
        }
        await press('#next');
      }
      await check('#hall');
      await press('#menu-toggle');
      await check('#menu[open]');
      await page.keyboard.press('Escape');
      await page.goto(pathToFileURL('index.html').href+'?fresh');
      assert(await page.isVisible('#museum'));
      assert.deepEqual(errors,[]);
      console.log(width,'reload passed');
      await page.close();
    }
  } finally { await browser.close(); }
})();
