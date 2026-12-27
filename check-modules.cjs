// Run from Museum/. Node 22+, no package dependencies.
const fs = require('node:fs');
const { createHash } = require('node:crypto');
const args = process.argv.slice(2);
const init = args[0] === '--init';
const allow = new Set(args.filter(x => x.startsWith('--allow=')).map(x => x.slice(8)));
const read = f => fs.readFileSync(f, 'utf8').replaceAll('\r\n', '\n');
const hash = s => createHash('sha256').update(s).digest('hex');
const manifest = 'modules.json';
const files = fs.globSync(['modules/**/*','collection/**/*','shared/**/*','layout/**/*','assets/**/*','*.css','app.js','adaptive-motion.js','index.html'])
  .filter(f => fs.statSync(f).isFile()).map(f => f.replaceAll('\\','/')).sort();
const snapshot = {};
for (const f of files) {
  const group = f.startsWith('modules/') ? f.slice(8, f.lastIndexOf('/')) : f.split('/')[0];
  const data = /\.(css|js|html)$/.test(f) ? read(f) : fs.readFileSync(f);
  (snapshot[group] ??= {})[f] = hash(data);
}
if (init) {
  const modules = {};
  for (const [name, files] of Object.entries(snapshot)) {
    const status = name === 'gallery/motion' ? 'locked' :
      ['gallery/card','backdrop','collection','adaptive-motion.js'].includes(name) ? 'preserve' : 'editable';
    modules[name] = { status, version: '1.0.0', files };
  }
  fs.writeFileSync(manifest, JSON.stringify(modules, null, 2)+'\n', {flag:'wx'});
}
const modules = JSON.parse(read(manifest));
const changed = [];
for (const name of new Set([...Object.keys(snapshot), ...Object.keys(modules)])) {
  const baseline = modules[name]?.files || {};
  const now = snapshot[name] || {};
  for (const file of new Set([...Object.keys(now), ...Object.keys(baseline)])) {
    if (now[file] === baseline[file]) continue;
    console.log(name, modules[name]?.status || 'new', file);
    changed.push(name);
    if (!allow.has(name)) process.exitCode = 1;
  }
}
if (!changed.length) console.log('Museum matches the module baseline.');
if (args.includes('--record')) {
  const version = args.find(x => x.startsWith('--version='))?.slice(10);
  if (process.exitCode || !version || !changed.length) throw Error('Specify approved changes and a new version.');
  for (const name of new Set(changed)) {
    if (!modules[name] || !snapshot[name] || modules[name].version === version)
      throw Error('Review module additions/removals or choose a new version: '+name);
    modules[name] = { status: modules[name].status, version, files: snapshot[name] };
  }
  fs.writeFileSync(manifest, JSON.stringify(modules, null, 2)+'\n');
}
