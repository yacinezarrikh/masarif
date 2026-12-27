/*
 * قياس التحميل البارد (cold load) — نفس البروفيل فكل مرة باش الأرقام تتقارن.
 *
 * البروفيل (ثابت، ما تبدلوش):
 *   الشبكة:  400 kbps تحميل، 400 kbps رفع، 400ms latency  (CDP Network.emulateNetworkConditions)
 *   المعالج: 4× بطء                                       (CDP Emulation.setCPUThrottlingRate)
 *   الكاش:   مقفول                                        (CDP Network.setCacheDisabled)
 *   الشاشة:  390×844 @2x
 *   المتصفح: كل قياس فـ بروفيل جديد (--user-data-dir مؤقت) باش ما يكون لا كاش لا service worker
 *   المعطيات: localStorage فيه فئة واحدة و 0 مصروف، لغة ar، بلد MA، عملة MAD
 *
 * التشغيل:
 *   npm i puppeteer-core          # مرة وحدة
 *   node scripts/perf-cold.js https://yacinezarrikh.github.io/masarif/ [عدد_التكرارات]
 *
 * الخط الأساسي (baseline) المقاس فـ 26 دجنبر 2026 على https://yacinezarrikh.github.io/masarif/ :
 *   FCP 5.35s · DOMContentLoaded 5.16s · load 9.4s · 256KB · 13 طلب
 *   الخطوط 179KB (6 ملفات) · i18n.js 32KB · app.js 16.7KB · app.css 7.3KB · HTML 4.8KB
 */
let puppeteer;
try { puppeteer = require('puppeteer-core'); }
catch (e) { puppeteer = require(process.env.PUPPETEER_CORE || '/workspace/appwork/node_modules/puppeteer-core'); }
const os = require('os'), fs = require('fs'), path = require('path');

const URL_ = process.argv[2] || 'https://yacinezarrikh.github.io/masarif/';
const RUNS = Number(process.argv[3] || 3);

async function once() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'perf-'));
  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome',
    headless: 'new',
    args: ['--no-sandbox', '--user-data-dir=' + dir]
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  const cdp = await page.target().createCDPSession();
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false, latency: 400,
    downloadThroughput: 400 * 1024 / 8, uploadThroughput: 400 * 1024 / 8
  });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });

  const seen = new Map();
  let bytes = 0, count = 0;
  cdp.on('Network.responseReceived', e => seen.set(e.requestId, e.response.url));
  cdp.on('Network.loadingFinished', e => {
    if (!seen.has(e.requestId)) return;
    bytes += e.encodedDataLength || 0; count++;
  });

  await page.evaluateOnNewDocument(() => localStorage.setItem('masarif.data.v2', JSON.stringify({
    v: 2, lang: 'ar', country: 'MA', currency: 'MAD',
    cats: [{ id: 'food', key: 'food', icon: 'food', color: 'clay', budget: 2500 }],
    expenses: [], recurring: [], settings: { lastCat: 'food' }
  })));

  await page.goto(URL_, { waitUntil: 'load' });
  const m = await page.evaluate(() => {
    const n = performance.getEntriesByType('navigation')[0];
    const f = performance.getEntriesByName('first-contentful-paint')[0];
    return {
      fcp: Math.round(f ? f.startTime : 0),
      dcl: Math.round(n.domContentLoadedEventEnd),
      load: Math.round(n.loadEventEnd)
    };
  });
  m.kb = Math.round(bytes / 1024);
  m.requests = count;
  await browser.close();
  fs.rmSync(dir, { recursive: true, force: true });
  return m;
}

(async () => {
  const runs = [];
  for (let i = 0; i < RUNS; i++) runs.push(await once());
  const median = key => runs.map(r => r[key]).sort((a, b) => a - b)[Math.floor(runs.length / 2)];
  console.log(JSON.stringify(runs, null, 1));
  console.log('MEDIAN', JSON.stringify({ fcp: median('fcp'), dcl: median('dcl'), load: median('load'), kb: median('kb'), requests: median('requests') }));
})();
