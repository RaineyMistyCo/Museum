const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const read = file => fs.readFileSync(file,'utf8').replaceAll('\r','');
const original = file => execFileSync('git',['show','fee122f:'+file],{encoding:'utf8'}).replaceAll('\r','');
const catalogue = html => html.match(/<details class="catalogue"[^]*?(?=<\/main>)/)[0].trimEnd();
assert.equal(read('collection/catalogue.html.txt').trimEnd(),catalogue(original('index.html')));
function load(code) {
  const window = {};
  vm.runInNewContext(read('collection/collection.js')+'\n'+code,{window});
  return window.RaineyMuseum;
}
const old = load(original('assets/js/geometry.js'));
const current = load(['config','geometry'].map(name=>read('modules/gallery/motion/'+name+'.js')).join('\n'));
let samples = 0;
for (const [width,height] of [[1440,900],[390,844],[844,390]]) {
  const metrics = {width,height,padding:315};
  for(let frame=0;frame<=1000;frame++) {
    for(let index=0;index<12;index++) {
      const args = [index,frame/100,metrics];
      assert.equal(JSON.stringify(current.spiralPosition(...args)),JSON.stringify(old.spiralPosition(...args)));
      samples++;
    }
  }
}
console.log('Catalogue unchanged and '+samples+' spiral positions match fee122f.');
