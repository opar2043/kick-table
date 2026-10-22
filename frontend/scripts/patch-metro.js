const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const nm = path.join(rootDir, 'node_modules');

if (!fs.existsSync(nm)) {
  process.exit(0);
}

// Walk through all metro packages in node_modules and map all src files
fs.readdirSync(nm).filter(d => d.startsWith('metro')).forEach(pkg => {
  const pPath = path.join(nm, pkg, 'package.json');
  if (fs.existsSync(pPath)) {
    try {
      const json = JSON.parse(fs.readFileSync(pPath, 'utf8'));
      let main = json.main || './src/index.js';
      if (!main.startsWith('./')) main = './' + main;

      const exportsObj = {};
      exportsObj['.'] = main;
      exportsObj['./package.json'] = './package.json';
      exportsObj['./private/*'] = './src/*.js';

      const srcDir = path.join(nm, pkg, 'src');
      if (fs.existsSync(srcDir)) {
        function walk(dir) {
          fs.readdirSync(dir, { withFileTypes: true }).forEach(entry => {
            const full = path.join(dir, entry.name);
            if (entry.isDirectory()) {
              walk(full);
            } else if (entry.isFile() && entry.name.endsWith('.js')) {
              const rel = path.relative(path.join(nm, pkg), full);
              const subpath = './' + rel;
              const subpathNoExt = subpath.slice(0, -3);
              exportsObj[subpath] = subpath;
              exportsObj[subpathNoExt] = subpath;
            }
          });
        }
        walk(srcDir);
      }
      exportsObj['./*'] = './*';
      json.exports = exportsObj;
      fs.writeFileSync(pPath, JSON.stringify(json, null, 2));
    } catch (e) {}
  }
});

// Patch sourceMapString.js to ensure default export
const sms = path.join(nm, 'metro', 'src', 'DeltaBundler', 'Serializers', 'sourceMapString.js');
if (fs.existsSync(sms)) {
  try {
    let sContent = fs.readFileSync(sms, 'utf8');
    if (!sContent.includes('exports.default = sourceMapString')) {
      sContent += '\nexports.default = sourceMapString;\n';
      fs.writeFileSync(sms, sContent);
    }
  } catch (e) {}
}

// Patch JsFileWrapping.js to ensure default export
const jsfw = path.join(nm, 'metro', 'src', 'ModuleGraph', 'worker', 'JsFileWrapping.js');
if (fs.existsSync(jsfw)) {
  try {
    let jContent = fs.readFileSync(jsfw, 'utf8');
    if (!jContent.includes('exports.default =')) {
      jContent += '\nexports.default = module.exports;\n';
      fs.writeFileSync(jsfw, jContent);
    }
  } catch (e) {}
}

console.log('Successfully patched all metro packages for Node 25!');
