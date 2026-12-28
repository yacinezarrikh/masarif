/*
 * بناء الملفات المصغّرة من المصدر.
 *
 *   node scripts/build.js        # كيصاوب assets/js/app.min.js من assets/js/app.js
 *
 * app.js هو المصدر الوحيد. app.min.js مولّد — ما تبدلوش بيدك.
 * فـ رأس app.min.js كاين بصمة sha256 ديال المصدر، و اختبار `build` فـ scripts/test.js
 * كيطيح إلا المصدر تبدل و الملف المصغّر ما تعاودش بناؤه.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

let terser;
try { terser = require('terser'); }
catch (e) { terser = require(process.env.TERSER_PATH || '/workspace/appwork/node_modules/terser'); }

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'assets/js/app.js');
const OUT = path.join(ROOT, 'assets/js/app.min.js');

function hash(buf) { return crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16); }

(async function () {
  const src = fs.readFileSync(SRC, 'utf8');
  const h = hash(Buffer.from(src, 'utf8'));
  const out = await terser.minify(src, {
    ecma: 2017,
    compress: { passes: 2 },
    mangle: true,
    format: { comments: false }
  });
  if (out.error) throw out.error;
  const banner = '/* مصاريف — ملف مبني من app.js · sha256:' + h + ' · ما تبدلوش بيدك، شغّل scripts/build.js */\n';
  fs.writeFileSync(OUT, banner + out.code + '\n', 'utf8');
  console.log('app.js ' + Buffer.byteLength(src) + 'B → app.min.js ' + fs.statSync(OUT).size + 'B  (sha256:' + h + ')');
})();
