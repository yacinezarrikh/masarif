/*
 * قياس الداتا فـ زيارة باردة: الصفحة + تثبيت عامل الخدمة.
 * البروفيل: 400kbps / 400ms latency / معالج 4× / كاش مقفول / بروفيل متصفح جديد.
 * كيسنا 8 ثواني من بعد load باش تكمّل تثبيت الـ worker، من بعد كيجمع كل البايتات.
 *
 * التشغيل: node scripts/perf-data.js <url> [عدد التكرارات]
 */
let puppeteer;
try { puppeteer = require('puppeteer-core'); }
catch (e) { puppeteer = require(process.env.PUPPETEER_CORE || '/workspace/appwork/node_modules/puppeteer-core'); }
const os = require('os'), fs = require('fs'), path = require('path');

const URL_ = process.argv[2] || 'https://yacinezarrikh.github.io/masarif/';
const RUNS = Number(process.argv[3] || 3);

async function once() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'data-'));
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--user-data-dir=' + dir] });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
  const cdp = await page.target().createCDPSession();
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 400, downloadThroughput: 400 * 1024 / 8, uploadThroughput: 400 * 1024 / 8 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });

  const seen = new Set(); let bytes = 0, n = 0;
  cdp.on('Network.responseReceived', function (e) { seen.add(e.requestId); });
  cdp.on('Network.loadingFinished', function (e) { if (seen.has(e.requestId)) { bytes += e.encodedDataLength || 0; n++; } });

  await page.evaluateOnNewDocument(function () {
    localStorage.setItem('masarif.data.v2', JSON.stringify({ v: 2, lang: 'ar', country: 'MA', currency: 'MAD',
      cats: [{ id: 'food', key: 'food', icon: 'food', color: 'clay', budget: 2500 }], expenses: [], recurring: [], settings: { lastCat: 'food' } }));
  });
  await page.goto(URL_, { waitUntil: 'load' });
  await new Promise(function (r) { setTimeout(r, 25000); });
  const m = await page.evaluate(function () {
    const nav = performance.getEntriesByType('navigation')[0];
    const fcp = performance.getEntriesByName('first-contentful-paint')[0];
    return { fcp: Math.round(fcp ? fcp.startTime : 0), load: Math.round(nav.loadEventEnd) };
  });
  m.kb = Math.round(bytes / 1024);
  m.requests = n;
  await browser.close();
  fs.rmSync(dir, { recursive: true, force: true });
  return m;
}

(async function () {
  const runs = [];
  for (let i = 0; i < RUNS; i++) runs.push(await once());
  const med = function (k) { return runs.map(function (r) { return r[k]; }).sort(function (a, b) { return a - b; })[Math.floor(runs.length / 2)]; };
  console.log(JSON.stringify(runs, null, 1));
  console.log('MEDIAN ' + JSON.stringify({ fcp: med('fcp'), load: med('load'), kb: med('kb'), requests: med('requests') }));
})();
