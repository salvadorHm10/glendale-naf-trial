// Proposed CI guard (R2, not installed in repo): fail on merge-conflict
// markers anywhere in the tree and on JS syntax errors in inline classic
// scripts / sw.js (the class of error behind "Unexpected token '<<'").
// Usage: node ci-check-proposed.mjs [repoRoot]
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.argv[2] || '/home/hatch/workspace/projects/glendale-naf-v2/trial-pages';
const MARKER = /^(<{7}|={7}|>{7}|\|{7})( |$)/m;
let bad = 0, files = 0, scripts = 0;
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === '.git') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.isFile()) {
      files++;
      const buf = fs.readFileSync(p);
      if (buf.includes(0)) continue; // binary asset
      const text = buf.toString('utf8');
      if (MARKER.test(text) || text.includes('<'.repeat(7)) || text.includes('>'.repeat(7))) {
        console.error('MERGE MARKER:', path.relative(ROOT, p)); bad++;
      }
      if (/\.html?$/.test(e.name)) {
        for (const m of text.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)) {
          const attrs = m[1] || '';
          if (/type\s*=\s*["'](module|application\/json|application\/ld\+json)["']/i.test(attrs)) continue;
          if (/\bsrc\s*=/.test(attrs)) continue;
          scripts++;
          try { new vm.Script(m[2], { filename: path.relative(ROOT, p) }); }
          catch (err) { console.error('INLINE JS SYNTAX:', path.relative(ROOT, p), '-', String(err.message).split('\n')[0]); bad++; }
        }
      }
      if (e.name === 'sw.js') {
        scripts++;
        try { new vm.Script(text, { filename: 'sw.js' }); }
        catch (err) { console.error('SW JS SYNTAX:', String(err.message).split('\n')[0]); bad++; }
      }
    }
  }
}
walk(ROOT);
console.log(`ci-check: files=${files} classic-scripts-parsed=${scripts} failures=${bad}`);
process.exit(bad ? 1 : 0);
