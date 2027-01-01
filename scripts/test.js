/*
 * مصاريف — suite اختبارات دائمة (headless Chrome).
 *
 * التشغيل:  node scripts/test.js            (كل الاختبارات)
 *           node scripts/test.js layout i18n   (غير اللي سميتهم)
 *
 * كيحتاج puppeteer-core و Chrome. إلا ما لقاهش فـ node_modules، كيقلب فـ
 * PUPPETEER_CORE (متغير بيئة) ولا فـ /workspace/appwork/node_modules.
 * كيدير سيرفر محلي بوحدو على port عشوائي — ما كيحتاجش python ولا سيرفر خارجي.
 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');

let puppeteer;
try { puppeteer = require('puppeteer-core'); }
catch (e) { puppeteer = require(process.env.PUPPETEER_CORE || '/workspace/appwork/node_modules/puppeteer-core'); }

const ROOT = path.resolve(__dirname, '..');
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };

const state = { swVersion: null };   /* الاختبار كيبدلها باش يطلق تحديث للـ worker */

function serve() {
  return new Promise(function (resolve) {
    const s = http.createServer(function (req, res) {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p.slice(-1) === '/') p += 'index.html';
      const f = path.join(ROOT, p);
      fs.readFile(f, function (err, buf) {
        if (err) { res.writeHead(404); res.end('not found'); return; }
        if (p === '/sw.js' && state.swVersion) {
          buf = Buffer.from(buf.toString('utf8').replace(/masarif-v\d+/, state.swVersion), 'utf8');
        }
        res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
        res.end(buf);
      });
    });
    s.listen(0, '127.0.0.1', function () { resolve(s); });
  });
}

const results = [];
async function test(name, fn) {
  const started = Date.now();
  try { await fn(); results.push({ name: name, ok: true, ms: Date.now() - started }); console.log('PASS  ' + name); }
  catch (e) { results.push({ name: name, ok: false, err: String(e && e.message || e) }); console.log('FAIL  ' + name + '  →  ' + (e && e.message || e)); }
}
function assert(cond, msg) { if (!cond) throw new Error(msg); }

function data(over) {
  return Object.assign({ v: 2, lang: 'ar', country: 'MA', currency: 'MAD',
    cats: [{ id: 'food', key: 'food', icon: 'food', color: 'clay', budget: 2500 },
           { id: 'home', key: 'home', icon: 'home', color: 'green', budget: 1000 }],
    expenses: [], recurring: [], settings: { lastCat: 'food' } }, over || {});
}

let browser, base;
async function open(d, opts) {
  opts = opts || {};
  const page = await browser.newPage();
  page._errs = [];
  page.on('pageerror', function (e) { page._errs.push(String(e)); });
  page.on('response', function (r) { if (r.status() >= 400) page._errs.push('HTTP' + r.status() + ' ' + r.url().split('/').pop()); });
  await page.setViewport({ width: opts.w || 390, height: 844, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(function (dd) { localStorage.setItem('masarif.data.v2', JSON.stringify(dd)); }, d);
  await page.goto(base, { waitUntil: 'networkidle2' });
  await page.waitForFunction(function () { return document.querySelector('#heroLabel') && document.querySelector('#heroLabel').textContent.trim().length > 1; }, { timeout: 8000 });
  await new Promise(function (r) { setTimeout(r, 250); });
  return page;
}
const click = function (page, sel) { return page.evaluate(function (s) { const e = document.querySelector(s); if (!e) throw new Error('missing ' + s); e.click(); }, sel); };
const sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

(async function main() {
  const only = process.argv.slice(2);
  const run = function (name) { return !only.length || only.some(function (k) { return name.indexOf(k) !== -1; }); };
  const server = await serve();
  base = 'http://127.0.0.1:' + server.address().port + '/';
  browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] });

  /* 1. التطبيق كيحل و كيرسم بلا أخطاء */
  if (run('boot')) await test('boot: يرسم بلا أخطاء console (ar)', async function () {
    const p = await open(data());
    const hero = await p.evaluate(function () { return document.querySelector('#heroLabel').textContent.trim(); });
    assert(hero.length > 1, 'hero label خاوي');
    assert(p._errs.length === 0, 'أخطاء: ' + p._errs.join(' | '));
    await p.close();
  });

  /* 2. ورقة المصاريف الثابتة: عمودية، كل خانة داخل الورقة، بلا فيض أفقي */
  if (run('layout')) await test('layout: المصاريف الثابتة عمودية داخل الورقة (360/390, ar/de)', async function () {
    for (const [w, lang] of [[360, 'ar'], [390, 'ar'], [360, 'de'], [390, 'de']]) {
      const p = await open(data({ lang: lang }), { w: w });
      await click(p, '#btnSettings'); await sleep(500);
      await click(p, '#rowRecurring'); await sleep(500);
      const m = await p.evaluate(function () {
        const sheet = document.querySelector('.sheet-rec') || document.querySelector('#recSheet');
        const sr = sheet.getBoundingClientRect();
        const g = function (s) { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.x, right: r.right, w: r.width, y: r.y }; };
        return { sheet: { x: sr.x, right: sr.right, w: sr.width }, a: g('#recAmount'), d: g('#recDay'), n: g('#recNote'),
          overflow: document.documentElement.scrollWidth - window.innerWidth };
      });
      const label = w + '/' + lang + ': ';
      assert(m.overflow === 0, label + 'فيض أفقي ' + m.overflow);
      for (const k of ['a', 'd', 'n']) {
        assert(m[k].x >= m.sheet.x - 1 && m[k].right <= m.sheet.right + 1, label + k + ' خارج الورقة (' + m[k].x + '→' + m[k].right + ')');
        assert(m[k].w >= m.sheet.w - 40, label + k + ' ماشي عرض كامل (' + Math.round(m[k].w) + ')');
      }
      assert(m.a.y < m.d.y && m.d.y < m.n.y, label + 'ماشي تحت بعضهم');
      await p.close();
    }
  });

  /* 3. 0 د.م. ما كيتسجلش */
  if (run('zero')) await test('zero: زر الحفظ مسدود على 0', async function () {
    const p = await open(data());
    await click(p, '#fabAdd'); await sleep(500);
    await click(p, '#saveBtn'); await sleep(500);
    const r = await p.evaluate(function () { const d = JSON.parse(localStorage.getItem('masarif.data.v2')); return { n: d.expenses.length, open: !document.querySelector('#sheet').hidden }; });
    assert(r.n === 0, 'تسجل مصروف خاوي');
    assert(r.open, 'الورقة تسدت بلا حفظ');
    assert(p._errs.length === 0, 'أخطاء: ' + p._errs.join(' | '));
    await p.close();
  });

  /* 4. الملاحظة: 120 + عداد */
  if (run('note')) await test('note: الحد 120 و العداد كيبان', async function () {
    const p = await open(data());
    await click(p, '#fabAdd'); await sleep(400);
    await click(p, '#detailsToggle'); await sleep(400);
    await p.evaluate(function () { ['2', '5'].forEach(function (k) { document.querySelector('[data-key="' + k + '"]').click(); }); });
    const long = 'قهوة مع خويا محمد فقهوة باب البحر، 25 درهم + طراكس، و من بعد مشينا للحرازة و شرينا حوايج للدار و رجعنا بالطاكسي';
    await p.evaluate(function (t) { const i = document.querySelector('#noteInput'); i.value = t; i.dispatchEvent(new Event('input', { bubbles: true })); i.focus(); }, long);
    await sleep(250);
    const f = await p.evaluate(function () {
      const i = document.querySelector('#noteInput'), c = document.querySelector('#noteCount');
      return { max: i.maxLength, len: i.value.length, counter: c.textContent, op: getComputedStyle(c).opacity };
    });
    assert(f.max === 120, 'maxlength = ' + f.max);
    assert(f.len === long.length, 'الملاحظة تقصت: ' + f.len + '/' + long.length);
    assert(/\/120$/.test(f.counter), 'العداد: ' + f.counter);
    assert(Number(f.op) === 1, 'العداد ما بانش و الخانة مركّزة');
    await click(p, '#saveBtn'); await sleep(600);
    const saved = await p.evaluate(function () { return JSON.parse(localStorage.getItem('masarif.data.v2')).expenses[0].note.length; });
    assert(saved === long.length, 'تخزن ' + saved + ' حرف');
    await p.close();
  });

  /* 5. التاريخ بالترتيب المغربي */
  if (run('date')) await test('date: «26 دجنبر 2026» ماشي 12/26/2026', async function () {
    const p = await open(data());
    await click(p, '#fabAdd'); await sleep(400);
    await click(p, '#detailsToggle'); await sleep(400);
    const txt = await p.evaluate(function () {
      const b = document.querySelector('#dateBtn') || document.querySelector('.date-btn');
      return b ? b.textContent.trim() : '';
    });
    assert(/\d/.test(txt) && !/\d\s*\/\s*\d/.test(txt), 'النص: ' + txt);
    assert(/[ء-ي]/.test(txt), 'ما كاينش اسم الشهر بالعربية: ' + txt);
    await p.close();
  });

  /* 6. حذف آخر فئة ما كيطيّحش التطبيق */
  if (run('lastcat')) await test('lastcat: حذف آخر فئة ما كيطيّحش', async function () {
    const p = await open(data({ cats: [{ id: 'food', key: 'food', icon: 'food', color: 'clay', budget: 2500 }] }));
    await click(p, '#tabCats'); await sleep(400);
    await p.evaluate(function () { const b = document.querySelector('.cat-edit-pen') || document.querySelector('[data-cat-edit]'); if (b) b.closest('button').click(); });
    await sleep(400);
    const del = await p.evaluate(function () { const b = document.querySelector('#catDelete'); if (b) { b.click(); return true; } return false; });
    await sleep(400);
    if (del) { await p.evaluate(function () { const ok = document.querySelector('#confirmDelete') || document.querySelector('#catDeleteOk'); if (ok) ok.click(); }); await sleep(500); }
    const cats = await p.evaluate(function () { return JSON.parse(localStorage.getItem('masarif.data.v2')).cats.length; });
    assert(cats >= 1, 'ما بقاتش حتى فئة');
    assert(p._errs.length === 0, 'أخطاء: ' + p._errs.join(' | '));
    await p.close();
  });

  /* 7. جوج تابات: الكتابة كتتزامن */
  if (run('tabs')) await test('tabs: جوج تابات كيتزامنو', async function () {
    const d = data();
    const a = await open(d);
    const b = await open(d);
    await a.bringToFront();
    await click(a, '#fabAdd'); await sleep(400);
    await a.evaluate(function () { ['7'].forEach(function (k) { document.querySelector('[data-key="' + k + '"]').click(); }); });
    await click(a, '#saveBtn'); await sleep(800);
    await b.bringToFront(); await sleep(600);
    const n = await b.evaluate(function () { return document.querySelectorAll('.entry').length; });
    assert(n === 1, 'التاب الثاني فيه ' + n + ' مصروف');
    await a.close(); await b.close();
  });

  /* 8. 19 لغة: كل واحدة كتحمّل ملفها و كترسم */
  if (run('i18n')) await test('i18n: 19 لغة، ملف لكل لغة', async function () {
    const LANGS = ['ar', 'fr', 'en', 'es', 'de', 'it', 'pt', 'nl', 'tr', 'ru', 'fa', 'ur', 'hi', 'bn', 'id', 'vi', 'zh', 'ja', 'ko'];
    for (const lang of LANGS) {
      /* كروم كيسالي الجلسة ملي كيكثر عدد التابات: متصفح جديد لكل لغة، مضمون */
      await browser.close();
      browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] });
      const p = await open(data({ lang: lang }));
      const r = await p.evaluate(function () {
        return { hero: document.querySelector('#heroLabel').textContent.trim(),
          files: [].slice.call(document.querySelectorAll('script[src*="i18n/"]')).map(function (s) { return s.src.split('/').pop(); }),
          dir: document.documentElement.dir };
      });
      assert(r.hero.length > 1, lang + ': النص خاوي');
      assert(r.files.length === 1 && r.files[0] === lang + '.js', lang + ': الملفات ' + JSON.stringify(r.files));
      assert(r.dir === (['ar', 'fa', 'ur'].indexOf(lang) !== -1 ? 'rtl' : 'ltr'), lang + ': dir = ' + r.dir);
      assert(p._errs.length === 0, lang + ': ' + p._errs.join(' | '));
      await p.close();
    }
  });

  /* 9. a11y: التركيز كيدخل للورقة، التاب كيدور فيها، Escape كيرجعو */
  if (run('a11y')) await test('a11y: التركيز داخل الورقة و كيرجع', async function () {
    const p = await open(data());
    await p.focus('#fabAdd'); await p.keyboard.press('Enter'); await sleep(500);
    const inside = await p.evaluate(function () { return document.activeElement.id; });
    assert(inside === 'sheet', 'التركيز على ' + inside);
    const seen = [];
    for (let i = 0; i < 5; i++) { await p.keyboard.press('Tab'); seen.push(await p.evaluate(function () { return !!document.activeElement.closest('.sheet'); })); }
    assert(seen.every(Boolean), 'التاب خرج من الورقة: ' + JSON.stringify(seen));
    await p.keyboard.press('Escape'); await sleep(500);
    const back = await p.evaluate(function () { return document.activeElement.id; });
    assert(back === 'fabAdd', 'التركيز رجع لـ ' + back);
    await p.close();
  });

  /* 10. صف المصروف عندو اسم مفهوم */
  if (run('label')) await test('a11y: اسم صف المصروف مفهوم', async function () {
    /* التاريخ ديال اليوم: تاريخ ثابت كيخلي الاختبار يطيح أول كل شهر */
    const todayKey = (function () { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();
    const p = await open(data({ expenses: [{ id: 'e1', amount: 37, catId: 'food', note: 'قهوة', date: todayKey, ts: Date.now() }] }));
    const l = await p.evaluate(function () { return document.querySelector('.entry').getAttribute('aria-label') || ''; });
    assert(l.indexOf('قهوة') !== -1, 'الملاحظة ماشي فـ الاسم: ' + l);
    assert(/37/.test(l), 'المبلغ ماشي فـ الاسم: ' + l);
    assert(/د\.م\./.test(l), 'العملة ماشي فـ الاسم: ' + l);
    await p.close();
  });

  /* 11. أهداف اللمس 44px */
  if (run('tap')) await test('tap: أهداف اللمس ≥ 44px', async function () {
    const p = await open(data());
    /* الأزرار اللي كتبان غير فـ شروط (تذكير النسخة، شوف كثر): كنوريها باش تتقاس */
    await p.evaluate(function () {
      var n = document.querySelector('#backupNudge');
      if (n) { n.hidden = false; n.textContent = 'x'; }
      var s = document.querySelector('#showMore');
      if (s) { s.hidden = false; s.textContent = 'x'; }
      var ta = document.querySelector('#toastAction');
      if (ta) { ta.hidden = false; ta.textContent = 'x'; }
      var tst = document.querySelector('#toast');
      if (tst) { tst.classList.add('is-open'); }
    });
    const small = await p.evaluate(function () {
      const out = [];
      [].slice.call(document.querySelectorAll('button, a[href]')).forEach(function (e) {
        if (!e.offsetParent) return;
        const r = e.getBoundingClientRect();
        if (r.width && r.height && (r.width < 44 || r.height < 44)) out.push((e.id || e.className.toString().slice(0, 18)) + ' ' + Math.round(r.width) + '×' + Math.round(r.height));
      });
      return out;
    });
    /* نفس القياس على شيت الإضافة و شيت الفئة */
    const scanMore = function () {
      return p.evaluate(function () {
        const out = [];
        [].slice.call(document.querySelectorAll('button, a[href]')).forEach(function (e) {
          if (!e.offsetParent) return;
          const r = e.getBoundingClientRect();
          if (r.width && r.height && (r.width < 44 || r.height < 44)) out.push((e.id || e.className.toString().slice(0, 18)) + ' ' + Math.round(r.width) + '×' + Math.round(r.height));
        });
        return out;
      });
    };
    await p.evaluate(function () { var f = document.querySelector('#fabAdd'); if (f) f.click(); });
    await new Promise(function (r) { setTimeout(r, 600); });
    small.push.apply(small, await scanMore());
    await p.evaluate(function () { var c = document.querySelector('#sheetCancel'); if (c) c.click(); });
    await new Promise(function (r) { setTimeout(r, 400); });
    await p.evaluate(function () { var t = document.querySelector('#tabCats'); if (t) t.click(); });
    await new Promise(function (r) { setTimeout(r, 600); });
    await p.evaluate(function () { var a = document.querySelector('#addCat'); if (a) a.click(); });
    await new Promise(function (r) { setTimeout(r, 600); });
    small.push.apply(small, await scanMore());
    assert(small.length === 0, 'صغار: ' + small.join(', '));
    await p.close();
  });

  /* 12. تباين النص الخافت */
  if (run('contrast')) await test('contrast: النص الخافت ≥ 4.5:1', async function () {
    const p = await open(data());
    const ratio = await p.evaluate(function () {
      const cs = getComputedStyle(document.documentElement);
      const hex = function (h) { h = h.trim().replace('#', ''); if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join(''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; };
      const lum = function (rgb) { const a = rgb.map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]; };
      const muted = hex(cs.getPropertyValue('--muted')), card = hex(cs.getPropertyValue('--card'));
      const l1 = lum(muted), l2 = lum(card);
      return Math.round(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)) * 100) / 100;
    });
    assert(ratio >= 4.5, 'التباين ' + ratio);
    await p.close();
  });

  /* 12b. الملف المصغّر مطابق للمصدر (بلا drift) */
  if (run('build')) await test('build: app.min.js مطابق لـ app.js', async function () {
    const crypto = require('crypto');
    const src = fs.readFileSync(path.join(ROOT, 'assets/js/app.js'));
    const min = fs.readFileSync(path.join(ROOT, 'assets/js/app.min.js'), 'utf8');
    const h = crypto.createHash('sha256').update(src).digest('hex').slice(0, 16);
    assert(min.indexOf('sha256:' + h) !== -1, 'app.min.js قديم — شغّل node scripts/build.js (متوقع sha256:' + h + ')');
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    assert(html.indexOf('assets/js/app.min.js') !== -1, 'index.html مازال كيستعمل app.js');
    assert(html.indexOf('assets/js/app.js"') === -1, 'index.html كيستعمل الملف غير المصغّر');
  });

  /* 13. الخدمة بلا أنترنت: الصفحة كتحل من الكاش */
  if (run('offline')) await test('offline: كتحل بلا أنترنت بعد زيارة وحدة', async function () {
    state.swVersion = null;
    const p = await browser.newPage();
    await p.setViewport({ width: 390, height: 844 });
    await p.evaluateOnNewDocument(function (d) { localStorage.setItem('masarif.data.v2', JSON.stringify(d)); }, data());
    await p.goto(base, { waitUntil: 'load' });
    await p.evaluate(function () { return navigator.serviceWorker.ready; });
    /* كنسناو التثبيت يكمّل (precache) */
    await sleep(2500);
    const cdp = await p.target().createCDPSession();
    await cdp.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
    await p.reload({ waitUntil: 'load' }).catch(function () {});
    await sleep(1200);
    const r = await p.evaluate(function () {
      const hero = document.querySelector('#heroLabel');
      return { hero: hero ? hero.textContent.trim() : '', offlinePage: document.body.innerText.indexOf('ما كاينش الأنترنت') !== -1 };
    });
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    assert(r.hero.length > 1 && !r.offlinePage, 'ما حلاتش بلا أنترنت: ' + JSON.stringify(r));
    await p.close();
  });

  /* 13. عامل الخدمة ما كيمسحش كاشات تطبيقات أخرى على نفس الدومين */
  if (run('swscope')) await test('sw-scope: ما كيمسحش كاش تطبيق آخر', async function () {
    state.swVersion = 'masarif-v101';
    const p = await browser.newPage();
    await p.setViewport({ width: 390, height: 844 });
    await p.goto(base, { waitUntil: 'load' });
    await p.evaluate(function () { return navigator.serviceWorker.ready; });
    /* كنصاوبو كاش أجنبي و كاش قديم ديال مصاريف */
    await p.evaluate(async function () {
      const mk = function (name) { return caches.open(name).then(function (c) { return c.put('/probe-' + name, new Response('x')); }); };
      await mk('foreign-app-v1');
      await mk('masarif-v999');
    });
    const before = await p.evaluate(function () { return caches.keys(); });
    assert(before.indexOf('foreign-app-v1') !== -1, 'ما تصاوبش الكاش الأجنبي');

    /* تحديث: نسخة جديدة من الـ worker */
    state.swVersion = 'masarif-v102';
    await p.evaluate(async function () { const r = await navigator.serviceWorker.getRegistration(); if (r) await r.update(); });
    /* التطبيق كيعاود يحمل الصفحة ملي كياخد الـ worker الجديد التحكم — كنسناو هادك التحميل */
    try { await p.waitForNavigation({ timeout: 8000 }); } catch (e) {}
    let keys = [];
    for (let i = 0; i < 30; i++) {
      await sleep(300);
      try { keys = await p.evaluate(function () { return caches.keys(); }); } catch (e) { continue; }
      if (keys.indexOf('masarif-v102') !== -1 && keys.indexOf('masarif-v999') === -1) break;
    }
    assert(keys.indexOf('foreign-app-v1') !== -1, 'الكاش الأجنبي تمسح: ' + JSON.stringify(keys));
    assert(keys.indexOf('masarif-v999') === -1, 'الكاش القديم ديال مصاريف ما تمسحش: ' + JSON.stringify(keys));
    assert(keys.indexOf('masarif-v102') !== -1, 'الكاش الجديد ما تصاوبش: ' + JSON.stringify(keys));
    state.swVersion = null;
    await p.close();
  });

  await browser.close();
  server.close();
  const failed = results.filter(function (r) { return !r.ok; });
  console.log('\n' + (results.length - failed.length) + '/' + results.length + ' نجحو' + (failed.length ? ' — طاحو: ' + failed.map(function (f) { return f.name; }).join(', ') : ''));
  process.exit(failed.length ? 1 : 0);
})().catch(function (e) { console.error('SUITE CRASH', e); process.exit(2); });
