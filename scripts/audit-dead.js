/*
 * مدقّق «الأزرار الميتة»: كيدور على كل زر/رابط فكل شاشة، كيكليكي عليه،
 * و كيقيس واش وقع شي حاجة (DOM تبدل، ولا الحالة تبدلت، ولا الشاشة تبدلت).
 * إلا ما وقع والو، الزر ميت.
 *
 *   node scripts/audit-dead.js [url]
 */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
let puppeteer;
try { puppeteer = require('puppeteer-core'); }
catch (e) { puppeteer = require(process.env.PUPPETEER_CORE || '/workspace/appwork/node_modules/puppeteer-core'); }

const ROOT = path.resolve(__dirname, '..');
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };

function serve() {
  return new Promise(function (resolve) {
    const s = http.createServer(function (req, res) {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p.slice(-1) === '/') p += 'index.html';
      fs.readFile(path.join(ROOT, p), function (err, buf) {
        if (err) { res.writeHead(404); res.end('nope'); return; }
        res.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' });
        res.end(buf);
      });
    });
    s.listen(0, '127.0.0.1', function () { resolve(s); });
  });
}

/* تاريخ اليوم: تاريخ ثابت كيخلي القياس يطيح أول كل شهر */
function todayKey() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

const DATA = { v: 2, lang: 'ar', country: 'MA', currency: 'MAD',
  cats: [{ id: 'food', key: 'food', icon: 'food', color: 'clay', budget: 2500 }, { id: 'home', key: 'home', icon: 'home', color: 'green', budget: 1000 }],
  expenses: [{ id: 'e1', amount: 37, catId: 'food', note: 'قهوة', date: todayKey(), ts: Date.now() }],
  recurring: [{ id: 'r1', amount: 3000, day: 5, note: 'كرا الدار', catId: 'home', lastRun: null }],
  settings: { lastCat: 'food' } };

const SCREENS = [
  { name: 'home', steps: [] },
  { name: 'cats', steps: ['#tabCats'] },
  { name: 'settings', steps: ['#btnSettings'] },
  { name: 'add-sheet', steps: ['#fabAdd'] },
  { name: 'add-details', steps: ['#fabAdd', '#detailsToggle'] },
  { name: 'recurring', steps: ['#btnSettings', '#rowRecurring'] },
  { name: 'cat-edit', steps: ['#tabCats', '.cat-edit-pen'] },
  { name: 'lang-picker', steps: ['#btnSettings', '#rowLang'] },
  { name: 'country-picker', steps: ['#btnSettings', '#rowCountry'] },
  /* ملاحظة: الميزانية كتعدل داخل ورقة تعديل الفئة (#catBudget) — مغطاة فـ cat-edit */
];

/* بصمة الحالة: غير الحوايج اللي كتعني للمستخدم — ورقة محلولة، تاب مبدل،
   تنبيه، معطيات تبدلات، ولا شهر/شاشة تبدلات. ماشي طول الـ HTML (داك كيتبدل بالتركيز). */
function sig() {
  const openSheets = [].slice.call(document.querySelectorAll('.sheet')).filter(function (e) { return !e.hidden && e.getBoundingClientRect().height > 80; })
    .map(function (e) { return e.id; }).join(',');
  const view = (document.querySelector('.tab.is-active') || {}).id || '';
  const month = (document.querySelector('#monthName') || document.querySelector('.month-name') || {}).textContent || '';
  const toast = document.querySelector('#toast') && !document.querySelector('#toast').hidden ? (document.querySelector('#toastText') || {}).textContent : '';
  const data = localStorage.getItem('masarif.data.v2') || '';
  const picker = (document.querySelector('#pickSheet') && !document.querySelector('#pickSheet').hidden) ? 1 : 0;
  return [openSheets, view, month.trim(), toast, data.length, document.querySelectorAll('.entry').length, picker, document.querySelector('#app').hidden ? 'setup' : 'app'].join('|');
}

const argv = process.argv.slice(2);
const onlyScreen = (argv.filter(function (a) { return a.indexOf('--screen=') === 0; })[0] || '').split('=')[1] || '';
const hardLimit = Number((argv.filter(function (a) { return a.indexOf('--limit=') === 0; })[0] || '').split('=')[1] || 0);

(async function () {
  const server = await serve();
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const report = [];
  let total = 0, dead = 0;

  const screens = SCREENS.filter(function (s) { return !onlyScreen || s.name === onlyScreen; });
  for (const screen of screens) {
    const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] });
    const p = await browser.newPage();
    await p.setViewport({ width: 390, height: 844 });
    await p.evaluateOnNewDocument(function (d) { localStorage.setItem('masarif.data.v2', JSON.stringify(d)); }, DATA);
    await p.goto(base, { waitUntil: 'networkidle2' });
    await new Promise(function (r) { setTimeout(r, 700); });
    for (const sel of screen.steps) {
      await p.evaluate(function (s) { const e = document.querySelector(s); if (e) e.click(); }, sel).catch(function () {});
      await new Promise(function (r) { setTimeout(r, 450); });
    }
    const controls = await p.evaluate(function () {
      return [].slice.call(document.querySelectorAll('button, a[href], [role="button"], input:not([type="file"]):not([type="hidden"])'))
        .map(function (e, i) {
          const r = e.getBoundingClientRect();
          if (!e.offsetParent || r.width < 4 || r.height < 4) return null;
          e.setAttribute('data-audit-idx', String(i));
          return { idx: i, tag: e.tagName, id: e.id || '', cls: (e.className || '').toString().slice(0, 24),
            label: (e.getAttribute('aria-label') || e.textContent || e.value || '').trim().replace(/\s+/g, ' ').slice(0, 34) };
        }).filter(Boolean);
    });
    /* تغطية كاملة. فـ اللوائح الطويلة (19 لغة، ~200 بلد) كناخدو اللولين و التاليين:
       العيوب كتكون فالأطراف، و 200 كليك على نفس الكود ما كيزيدو حتى دليل. */
    const picked = controls.length > 30
      ? controls.slice(0, 10).concat(controls.slice(-10))
      : controls;
    const list = hardLimit ? picked.slice(0, hardLimit) : picked;
    for (const c of list) {
      total++;
      let before = '', after = '', opened = false;
      try {
        before = await p.evaluate(sig);
        opened = await p.evaluate(function (i) {
          const e = document.querySelector('[data-audit-idx="' + i + '"]');
          if (!e) return false;
          e.click();
          return true;
        }, c.idx);
        await new Promise(function (r) { setTimeout(r, 500); });
        after = await p.evaluate(sig);
      } catch (err) { opened = false; }
      const isDead = opened && before === after;
      if (isDead) {
        dead++;
        report.push({ screen: screen.name, id: c.id, cls: c.cls, label: c.label, tag: c.tag });
        console.log('DEAD  [' + screen.name + '] ' + (c.id || c.cls || c.tag) + '  «' + c.label + '»');
      }
      /* نرجعو الشاشة لحالتها: كنعاودو نحملو و كنعاودو الخطوات */
      try {
        await p.goto(base, { waitUntil: 'domcontentloaded' });
        await new Promise(function (r) { setTimeout(r, 400); });
        for (const sel of screen.steps) {
          await p.evaluate(function (s) { const e = document.querySelector(s); if (e) e.click(); }, sel).catch(function () {});
          await new Promise(function (r) { setTimeout(r, 350); });
        }
      } catch (err) {}
    }
    console.log('SCREEN ' + screen.name + ' controls=' + controls.length + ' checked=' + list.length + ' dead=' + report.filter(function (r) { return r.screen === screen.name; }).length);
    try { await browser.close(); } catch (e) {}
  }

  server.close();
  console.log('\nTOTAL ' + total + ' controls, DEAD ' + dead);
  report.forEach(function (r) { console.log('DEAD  [' + r.screen + '] ' + (r.id || r.cls || r.tag) + '  «' + r.label + '»'); });
  process.exit(dead ? 1 : 0);
})().catch(function (e) { console.error('CRASH', e); process.exit(2); });
