const fs = require('fs'), path = require('path'), vm = require('vm');
for (const f of ['data', 'world', 'sim', 'cosmos', 'missions']) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8'), { filename: f + '.js' });
module.exports = globalThis.NX;
