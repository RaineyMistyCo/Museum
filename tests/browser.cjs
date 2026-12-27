const {chromium}=require('playwright');
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({channel:'msedge'});
try{
const p=await browser.newPage(),errors=[];
p.on('pageerror',e=>errors.push(e.message));
const url=path.join(process.cwd(),'index.html');
for(const [width,height] of [[1440,900],[390,844],[844,390]]){
await p.setViewportSize({width,height});await p.goto(url);
await p.waitForSelector('.art-card:visible',{timeout:2500});
const mode=process.argv[2];
if(!mode) continue;
const shot=await p.screenshot(),file=path.resolve(process.argv[3],width+'.png');
if(mode==='capture') fs.writeFileSync(file,shot,{flag:'wx'});
else assert(shot.equals(fs.readFileSync(file)), 'Screenshot changed at '+width);
}
p.setDefaultTimeout(2500);
await p.setViewportSize({width:1440,height:900});
await p.goto(url);
await p.keyboard.press('PageDown');
await p.waitForFunction(()=>document.querySelector('[data-gallery-count]').textContent.startsWith('02'));
await p.locator('.art-card[tabindex="0"]').click();
await p.waitForSelector('[data-exhibit-dialog][open]');
await p.keyboard.press('Escape');
await p.locator('[data-open-catalogue]').click();
await p.locator('[data-filter="engineering"]').click();
await p.waitForSelector('.art-card[data-collection="engineering"]');
await p.goto(url+'#p1-proposal');
await p.waitForSelector('[data-exhibit-dialog][open]');
await p.keyboard.press('Escape');
await p.emulateMedia({reducedMotion:'reduce'});
await p.mouse.move(640,400);
await p.mouse.wheel(0,700);
await p.waitForFunction(()=>document.querySelector('[data-gallery-count]').textContent.startsWith('02'));
assert.equal(await p.locator('.art-card:visible').count(),1);
await p.mouse.down();await p.mouse.move(640,220,{steps:5});await p.mouse.up();
await p.waitForFunction(()=>document.querySelector('[data-gallery-count]').textContent.startsWith('03'));
await p.emulateMedia({reducedMotion:'no-preference'});
for(const name of ['gallery','card','motion','catalogue']){
await p.goto(path.resolve('previews',name+'.html'));
if(name==='catalogue'){
await p.locator('[data-filter="archive"]').click();
await p.waitForSelector('#archive:visible');
}else{
await p.locator('#next').click();
await p.waitForFunction(()=>document.querySelector('output').value.startsWith('2'));
if(name==='motion'){
await p.locator('#play').click();
await p.waitForFunction(()=>document.querySelector('output').value.startsWith('6'));
await p.locator('#reset').click();
}
}
}
const plain=await browser.newPage({javaScriptEnabled:false});
await plain.goto(url);
assert(await plain.locator('#p1-proposal').isVisible());
console.log('interaction checks passed');
assert.deepEqual(errors,[])
}finally{await browser.close()}
})();
