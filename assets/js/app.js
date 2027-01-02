/* ============================================================
   مصاريف / Masarif — منطق التطبيق
   متعدد اللغات، كل المعطيات محلية (localStorage)، بلا شبكة.
   ============================================================ */
(function () {
  'use strict';

  var STORE = 'masarif.data.v2';
  /* الحد الأقصى لأي مبلغ: 10 ملايين. فوقو كنرفضو، ما كنسكتوش. */
  var MAX_AMOUNT = 10000000;
  /* شحال من سطر كنرسم فـ الشهر: بلا حد، ملف كبير كيجمّد الشاشة */
  var ROWS_STEP = 100;
  var rowsShown = ROWS_STEP;
  var rowsMonth = null;
  var LEGACY = 'masarif.data.v1';

  var CAT_KEY = { food: 'cFood', transport: 'cTransport', home: 'cHome', health: 'cHealth', edu: 'cEdu', other: 'cOther' };
  var V1_NAMES = { food: 'طعام', transport: 'نقل', home: 'بيت', health: 'صحة', edu: 'تعليم', other: 'أخرى' };
  var COLORS = ['clay', 'blue', 'green', 'plum', 'gold', 'stone', 'red', 'teal'];

  var ICONS = {
    food: '<path d="M4 11.5h16a8 8 0 0 1-16 0Z"/><path d="M7.6 8.6V6.2M12 8.6V5.4M16.4 8.6V6.2"/>',
    coffee: '<path d="M5 8.5h10.5v5.6a4 4 0 0 1-4 4h-2.5a4 4 0 0 1-4-4V8.5Z"/><path d="M15.5 9.5h1.6a2.4 2.4 0 0 1 0 4.8h-1.6"/><path d="M4 21h13"/>',
    bus: '<rect x="4" y="4" width="16" height="12" rx="3"/><path d="M4 10h16"/><circle cx="8" cy="18.6" r="1.4"/><circle cx="16" cy="18.6" r="1.4"/>',
    car: '<path d="M5.6 15.5l1.5-5.2h9.8l1.5 5.2"/><rect x="3.6" y="15.5" width="16.8" height="3.6" rx="1.6"/><circle cx="7.6" cy="19.6" r="1.3"/><circle cx="16.4" cy="19.6" r="1.3"/>',
    home: '<path d="M4 11l8-6.6 8 6.6"/><path d="M6.6 9.8V19h10.8V9.8"/>',
    health: '<circle cx="12" cy="12" r="8.2"/><path d="M12 8.2v7.6M8.2 12h7.6"/>',
    book: '<path d="M4 5.6h5.6a2.4 2.4 0 0 1 2.4 2.4v11.6a2 2 0 0 0-2-2H4Z"/><path d="M20 5.6h-5.6a2.4 2.4 0 0 0-2.4 2.4v11.6a2 2 0 0 1 2-2H20Z"/>',
    bag: '<path d="M6.2 8.2h11.6L16.6 19.4H7.4L6.2 8.2Z"/><path d="M9.2 8.2V6.6a2.8 2.8 0 0 1 5.6 0v1.6"/>',
    phone: '<rect x="7" y="3.2" width="10" height="17.6" rx="2.6"/><path d="M10.8 18.2h2.4"/>',
    gift: '<rect x="4" y="9.2" width="16" height="10.2" rx="2"/><path d="M4 13.4h16M12 9.2v10.2"/><path d="M12 9.2S10.6 4.4 8.7 5.5c-1.7 1 .8 3.7 3.3 3.7Zm0 0s1.4-4.8 3.3-3.7c1.7 1-.8 3.7-3.3 3.7Z"/>',
    work: '<rect x="3.6" y="7.4" width="16.8" height="11.2" rx="2.4"/><path d="M9 7.4V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.4"/><path d="M3.6 12.6h16.8"/>',
    dots: '<circle cx="6.6" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="17.4" cy="12" r="1.5" fill="currentColor" stroke="none"/>'
  };

  var DEFAULT_CATS = [
    { id: 'food', key: 'food', icon: 'food', color: 'clay', budget: 0 },
    { id: 'transport', key: 'transport', icon: 'bus', color: 'blue', budget: 0 },
    { id: 'home', key: 'home', icon: 'home', color: 'green', budget: 0 },
    { id: 'health', key: 'health', icon: 'health', color: 'plum', budget: 0 },
    { id: 'edu', key: 'edu', icon: 'book', color: 'gold', budget: 0 },
    { id: 'other', key: 'other', icon: 'dots', color: 'stone', budget: 0 }
  ];

  /* ---------------- أدوات ---------------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function uid() { return 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function dateKey(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function todayKey() { return dateKey(new Date()); }
  function monthKeyOf(s) { return String(s).slice(0, 7); }
  function monthKeyOfDate(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1); }
  function parseDateKey(s) { var p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function svgIcon(name) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || ICONS.dots) + '</svg>';
  }
  function haptic(ms) { try { if (navigator.vibrate) navigator.vibrate(ms || 6); } catch (e) {} }

  /* ---------------- الحالة ---------------- */
  var data = null;
  var lang = 'ar', country = 'MA', dir = 'rtl', nLocale = 'ar-MA', cur = 'MAD';
  var F = {};
  var view = 'month';
  var cursor = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  var sheet = null, catSheet = null, picker = null;
  var toastTimer = null, toastAction = null;
  var el = {};
  var countriesCache = {};

  /* ---------------- الترجمة ---------------- */
  function t(k, params) {
    var s = (I18N.S[lang] && I18N.S[lang][k]) || (I18N.S.en && I18N.S.en[k]) || k;
    if (params) {
      Object.keys(params).forEach(function (p) { s = s.split('{' + p + '}').join(params[p]); });
    }
    return s;
  }

  function catName(c) {
    if (!c) return t('uncategorized');
    return c.key && CAT_KEY[c.key] ? t(CAT_KEY[c.key]) : (c.name || t('uncategorized'));
  }

  /* ---------------- التنسيق حسب اللغة و البلد ---------------- */
  function buildFormatters() {
    var base;
    try { base = new Intl.NumberFormat(nLocale); } catch (e) { base = new Intl.NumberFormat(lang); }
    var parts = base.formatToParts(1234.5);
    F.group = (parts.filter(function (p) { return p.type === 'group'; })[0] || {}).value || ',';
    F.dec = (parts.filter(function (p) { return p.type === 'decimal'; })[0] || {}).value || '.';

    var cf;
    try { cf = new Intl.NumberFormat(nLocale, { style: 'currency', currency: cur }); }
    catch (e) { cf = new Intl.NumberFormat('en', { style: 'currency', currency: 'USD' }); }
    var ro = cf.resolvedOptions();
    F.digits = Math.max(0, Math.min(2, ro.maximumFractionDigits == null ? 2 : ro.maximumFractionDigits));
    F.curLabel = (cf.formatToParts(0).filter(function (p) { return p.type === 'currency'; })[0] || {}).value || cur;

    F.num = new Intl.NumberFormat(nLocale, { maximumFractionDigits: F.digits });
    F.int = new Intl.NumberFormat(nLocale, { maximumFractionDigits: 0 });
    F.plain = new Intl.NumberFormat(nLocale, { useGrouping: false });
    F.pct = new Intl.NumberFormat(nLocale, { style: 'percent', maximumFractionDigits: 0 });
    F.month = new Intl.DateTimeFormat(nLocale, { calendar: 'gregory', month: 'long' });
    F.day = new Intl.DateTimeFormat(nLocale, { calendar: 'gregory', weekday: 'long', day: 'numeric', month: 'long' });
    F.coll = new Intl.Collator(nLocale);
    F.digit = [];
    for (var i = 0; i < 10; i++) F.digit.push(new Intl.NumberFormat(nLocale, { useGrouping: false }).format(i));
  }

  function fmt(n) {
    var v = Number(n) || 0;
    return F.num.format(v);
  }
  function fmtTyped(str) {
    if (!str) return F.digit[0];
    var parts = String(str).split('.');
    var int = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '\u0000');
    int = int.split('\u0000').join(F.group);
    if (int === '') int = F.digit[0];
    var out = '';
    for (var i = 0; i < int.length; i++) {
      var ch = int.charAt(i);
      out += /[0-9]/.test(ch) ? F.digit[+ch] : ch;
    }
    return parts.length > 1 ? out + F.dec + parts[1].split('').map(function (d) { return F.digit[+d]; }).join('') : out;
  }

  /* ---------------- التخزين ---------------- */
  var saveFailed = false;

  function hasAmounts(d) {
    if (!d) return false;
    if (d.expenses && d.expenses.length) return true;
    return (d.cats || []).some(function (c) { return Number(c.budget) > 0; });
  }

  function freshData(l, c) {
    return {
      v: 2, lang: l, country: c, currency: I18N.CURR[c] || 'USD',
      cats: DEFAULT_CATS.map(function (x) { return Object.assign({}, x); }),
      expenses: [],
      recurring: [],
      settings: { lastCat: 'food' }
    };
  }

  function detectLang() {
    var list = navigator.languages || [navigator.language || 'en'];
    for (var i = 0; i < list.length; i++) {
      if (I18N.isSupported(list[i])) return String(list[i]).split('-')[0].toLowerCase();
    }
    return 'en';
  }

  function detectCountry() {
    var list = navigator.languages || [navigator.language || ''];
    for (var i = 0; i < list.length; i++) {
      var m = String(list[i]).split('-');
      if (m.length > 1) {
        var cc = m[1].toUpperCase();
        if (I18N.CURR[cc]) return cc;
      }
    }
    try {
      var tz = new Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (I18N.TZ[tz]) return I18N.TZ[tz];
    } catch (e) {}
    return 'US';
  }

  function normalize(d) {
    if (!d || !Array.isArray(d.cats) || !Array.isArray(d.expenses)) return null;
    if (!d.cats.length) d.cats = DEFAULT_CATS.map(function (x) { return Object.assign({}, x); });
    /* اللغات كتتحمل وحدة بوحدة: ما نتحققوش من I18N.S (غير اللغة الحالية محملة)،
       نتحققو من لائحة اللغات المدعومة، و إلا نسخة فرنسية كترجع إنجليزية */
    var langOk = (I18N.LANGS || []).some(function (l) { return l.c === d.lang; });
    if (!langOk) d.lang = 'en';
    /* بلا بلد فـ الملف: خمّن من توقيت الجهاز ماشي من أمريكا */
    if (!I18N.CURR[d.country]) {
      var tz = '';
      try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
      d.country = (I18N.TZ && I18N.TZ[tz]) || 'US';
    }
    if (!d.currency || !/^[A-Z]{3}$/.test(String(d.currency))) d.currency = I18N.CURR[d.country] || 'USD';
    d.v = 2;
    if (!Array.isArray(d.recurring)) d.recurring = [];
    d.settings = d.settings || {};
    if (!d.settings.lastCat || !d.cats.some(function (c) { return c.id === d.settings.lastCat; })) d.settings.lastCat = d.cats[0].id;
    return d;
  }

  function migrateV1(old) {
    var cats = (old.cats || []).map(function (c) {
      var id = c.id;
      var isDefault = CAT_KEY[id] && (c.name === V1_NAMES[id] || !c.name);
      var out = { id: id, icon: c.icon || 'dots', color: c.color || 'stone', budget: Number(c.budget) || 0 };
      if (isDefault) out.key = id; else out.name = c.name || '';
      return out;
    });
    if (!cats.length) cats = DEFAULT_CATS.map(function (x) { return Object.assign({}, x); });
    return normalize({
      v: 2, lang: 'ar', country: detectCountry(), currency: I18N.CURR[detectCountry()] || 'MAD', cats: cats,
      expenses: (old.expenses || []).map(function (e) {
        return { id: e.id || uid(), amount: Number(e.amount) || 0, catId: e.catId, note: (e.note || '').slice(0, 120), date: e.date, ts: e.ts || 0 };
      }),
      settings: { lastCat: (old.settings && old.settings.lastCat) || cats[0].id }
    });
  }

  function load() {
    try {
      var raw = localStorage.getItem(STORE);
      if (raw) { var d = normalize(JSON.parse(raw)); if (d) return d; }
      var old = localStorage.getItem(LEGACY);
      if (old) {
        var m = migrateV1(JSON.parse(old) || {});
        if (m) { try { localStorage.setItem(STORE, JSON.stringify(m)); } catch (e) {} return m; }
      }
    } catch (e) {}
    return null;
  }

  function save() {
    try {
      localStorage.setItem(STORE, JSON.stringify(data));
      saveFailed = false;
      return true;
    } catch (e) {
      if (!saveFailed) { saveFailed = true; showToast(t('saveFailed')); }
      return false;
    }
  }

  /* ---------------- النسخة الاحتياطية ---------------- */
  var pendingImport = null;

  function downloadText(name, mime, text) {
    try {
      var blob = new Blob([text], { type: mime });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = name;
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { try { URL.revokeObjectURL(url); a.remove(); } catch (e) {} }, 2000);
      return true;
    } catch (e) { return false; }
  }

  function shortDate(iso) {
    try {
      var d = new Date(iso);
      if (isNaN(d.getTime())) return '';
      return new Intl.DateTimeFormat(nLocale, { day: 'numeric', month: 'short', year: 'numeric' }).format(d);
    } catch (e) { return ''; }
  }

  function exportBackup() {
    var payload = JSON.stringify({ app: 'masarif', v: 2, exportedAt: new Date().toISOString(), data: data }, null, 2);
    if (!downloadText('masarif-' + todayKey() + '.json', 'application/json;charset=utf-8', payload)) { showToast(t('fileFail')); return; }
    data.settings.lastBackup = new Date().toISOString();
    save();
    paintSettings();
    showToast(t('backupDone'));
  }

  function csvCell(v) {
    var s = String(v == null ? '' : v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }

  function exportCsv() {
    var rows = [[t('date'), t('amountHdr'), t('curHdr'), t('catHdr'), t('noteHdr')].map(csvCell).join(';')];
    var list = data.expenses.slice().sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? -1 : 1;
      return (a.ts || 0) - (b.ts || 0);
    });
    list.forEach(function (e) {
      var c = catOf(e);
      rows.push([e.date, e.amount, cur, catName(c), e.note || ''].map(csvCell).join(';'));
    });
    var text = '\ufeff' + rows.join('\r\n');
    if (!downloadText('masarif-' + todayKey() + '.csv', 'text/csv;charset=utf-8', text)) { showToast(t('fileFail')); return; }
    showToast(t('csvDone'));
  }

  function readImportFile(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var parsed = JSON.parse(String(reader.result));
        var raw = parsed && parsed.data ? parsed.data : parsed;
        var d = normalize(raw);
        if (!d) throw new Error('bad');
        var over = d.expenses.some(function (e) { return Number(e.amount) > MAX_AMOUNT; }) ||
          d.cats.some(function (c) { return Number(c.budget) > MAX_AMOUNT; }) ||
          (d.recurring || []).some(function (r) { return Number(r.amount) > MAX_AMOUNT; });
        if (over) { pendingImport = null; paintSettings(); showToast(t('importTooBig')); return; }
        pendingImport = d;
        paintSettings();
        showToast(t('restoreReady', { n: F.int.format(d.expenses.length) }));
      } catch (e) {
        pendingImport = null;
        paintSettings();
        showToast(t('restoreBad'));
      }
    };
    reader.onerror = function () { showToast(t('restoreBad')); };
    reader.readAsText(file);
  }

  function applyImport() {
    if (!pendingImport) return;
    var d = pendingImport;
    pendingImport = null;
    d.settings = d.settings || {};
    d.settings.lastBackup = (data.settings && data.settings.lastBackup) || null;
    data = d;
    save();
    /* اللغة ديال النسخة يمكن ما تكونش محملة: كنحملوها قبل الرسم،
       و إلا الشاشة كتبان بالمفاتيح الخام (entries, month…) */
    var paint = function () {
      applyLocale();
      applyChrome();
      closeAllSheets();
      cursor = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
      setView('month');
      renderAll();
      haptic(14);
      showToast(t('restoreDone', { n: F.int.format(data.expenses.length) }));
    };
    if (I18N.load) { I18N.load(d.lang).then(paint, paint); } else { paint(); }
  }

  /* ---------------- المصاريف الثابتة ---------------- */
  var recSheet = null;

  function applyRecurring(silent) {
    if (!data.recurring || !data.recurring.length) return 0;
    var now = new Date();
    var mk = monthKeyOfDate(now);
    var lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    var added = [];
    data.recurring.forEach(function (r) {
      if (r.off || r.lastRun === mk) return;
      var day = Math.min(Math.max(1, Number(r.day) || 1), lastDay);
      if (now.getDate() < day) return;
      data.expenses.push({
        id: uid(), amount: Number(r.amount) || 0, catId: r.catId, note: (r.note || '').slice(0, 120),
        date: mk + '-' + pad2(day), ts: Date.now(), recId: r.id
      });
      r.lastRun = mk;
      added.push(r);
    });
    if (!added.length) return 0;
    save();
    if (silent) return added.length;

    var ids = added.map(function (r) { return r.id; });
    var label = added.length === 1
      ? ((added[0].note || catName(catById(added[0].catId))) + ' · ' + fmt(added[0].amount))
      : F.plain.format(added.length);
    showToast(t('recAdded', { n: label }), t('undo'), function () {
      data.expenses = data.expenses.filter(function (e) { return !(e.recId && ids.indexOf(e.recId) !== -1); });
      data.recurring.forEach(function (r) { if (ids.indexOf(r.id) !== -1) r.lastRun = null; });
      save();
      renderAll();
    });
    return added.length;
  }

  function openRecSheet(id) {
    var r = id ? data.recurring.filter(function (x) { return x.id === id; })[0] : null;
    recSheet = {
      id: id || null,
      catId: r ? r.catId : (catById(data.settings.lastCat) ? data.settings.lastCat : data.cats[0].id),
      confirmDelete: false
    };
    if (!catById(recSheet.catId)) recSheet.catId = data.cats[0].id;
    $('#recTitle').textContent = t('recTitle');
    $('#recCancel').textContent = t('cancel');
    $('#recHint').textContent = t('recHint');
    $('#recAmountLabel').textContent = t('amount');
    $('#recDayLabel').textContent = t('recDay');
    $('#recNoteLabel').textContent = t('recNote');
    $('#recCatLabel').textContent = t('recCat');
    $('#recAmount').value = r ? String(Number(r.amount) || '') : '';
    $('#recDay').value = r ? String(Number(r.day) || 1) : String(Math.min(28, new Date().getDate()));
    $('#recNote').value = r ? (r.note || '') : '';
    $('#recNote').setAttribute('placeholder', t('recNotePh'));
    $('#recSave').textContent = t('save');
    $('#recDelete').hidden = !r;
    $('#recDelete').classList.remove('is-confirm');
    $('#recDelete').textContent = t('recDel');
    paintRecList();
    paintRecChips();
    openSheet($('#recSheet'));
    if (!r) setTimeout(function () { $('#recAmount').focus(); }, 320);
  }

  function paintRecList() {
    var list = data.recurring || [];
    if (!list.length) {
      $('#recList').innerHTML = '<li class="rec-empty">' + esc(t('recEmpty')) + '</li>';
      return;
    }
    $('#recList').innerHTML = list.map(function (r) {
      var c = catById(r.catId) || catById('other') || data.cats[0];
      return '<li><button class="rec-item c-' + esc(c.color) + (recSheet && recSheet.id === r.id ? ' is-active' : '') + '" type="button" data-rec="' + esc(r.id) + '">' +
        '<span class="rec-ico">' + svgIcon(c.icon) + '</span>' +
        '<span class="rec-main"><span class="rec-name">' + esc(r.note || catName(c)) + '</span>' +
        '<span class="rec-meta">' + esc(catName(c)) + ' · ' + esc(t('recDayN', { d: F.plain.format(Number(r.day) || 1) })) +
          ' · ' + esc(t('nextOn')) + ' ' + esc(F.day.format(nextOccurrence(r.day))) + '</span></span>' +
        '<span class="rec-amt">' + esc(fmt(Number(r.amount))) + '</span>' +
        '</button></li>';
    }).join('');
  }

  function paintRecChips() {
    $('#recChips').innerHTML = data.cats.map(function (c) {
      return '<button class="chip c-' + esc(c.color) + (c.id === recSheet.catId ? ' is-active' : '') + '" type="button" data-reccat="' + esc(c.id) + '">' +
        svgIcon(c.icon) + '<span>' + esc(catName(c)) + '</span></button>';
    }).join('');
  }

  function saveRec() {
    var raw = $('#recAmount').value.replace(/[^0-9.,]/g, '').replace(',', '.');
    var amount = parseFloat(raw);
    if (!amount || amount <= 0) { $('#recAmount').focus(); showToast(t('recNeedAmount')); return; }
    var day = parseInt($('#recDay').value, 10);
    if (!day || day < 1) day = 1;
    if (day > 28) day = 28;
    var amountCheck = amountValue();
    if (amountCheck > MAX_AMOUNT) { showToast(t('tooBig')); return; }
    var note = $('#recNote').value.trim().slice(0, 120);
    if (F.digits === 0) amount = Math.round(amount);
    var wasEdit = !!recSheet.id;

    if (wasEdit) {
      var r = data.recurring.filter(function (x) { return x.id === recSheet.id; })[0];
      if (r) { r.amount = amount; r.day = day; r.note = note; r.catId = recSheet.catId; }
    } else {
      data.recurring.push({ id: uid(), amount: amount, day: day, note: note, catId: recSheet.catId, lastRun: null });
    }
    save();
    var n = applyRecurring(false);
    closeAllSheets();
    renderAll();
    haptic(12);
    if (!n) showToast(wasEdit ? t('recSaved') : t('recSaved'));
  }

  function askDeleteRec() {
    var btn = $('#recDelete');
    if (!btn.classList.contains('is-confirm')) {
      btn.classList.add('is-confirm');
      btn.textContent = t('confirmTap');
      clearTimeout(btn._t);
      btn._t = setTimeout(function () { btn.classList.remove('is-confirm'); btn.textContent = t('recDel'); }, 3200);
      return;
    }
    clearTimeout(btn._t);
    data.recurring = data.recurring.filter(function (x) { return x.id !== recSheet.id; });
    save();
    closeAllSheets();
    haptic(10);
    showToast(t('recDeleted'));
  }

  /* ---------------- اللغة و الاتجاه ---------------- */
  function applyLocale() {
    lang = data.lang;
    country = data.country;
    dir = I18N.dirOf(lang);
    nLocale = lang + '-' + country;
    cur = (data && data.currency) || I18N.CURR[country] || 'USD';

    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    document.title = t('name');

    var mf = document.getElementById('mf');
    if (mf) mf.setAttribute('href', 'manifest.' + lang + '.webmanifest');

    buildFormatters();
  }

  function applyChrome() {
    $('#brandName').textContent = t('name');
    $('#tabMonthText').textContent = t('month');
    $('#tabCatsText').textContent = t('cats');
    $('#viewTitle').textContent = t('cats');
    $('#heroLabel').textContent = t('spent');
    $('#heroCur').textContent = F.curLabel;
    $('#amountCur').textContent = F.curLabel;
    $('#breakdownTitle').textContent = t('where');
    $('#entriesTitle').textContent = t('entries');
    $('#emptyTitle').textContent = t('emptyT');
    $('#emptyText').textContent = t('emptyX');
    $('#emptyAdd').textContent = t('emptyC');
    $('#addCatText').textContent = t('newCat');
    $('#sheetCancel').textContent = t('cancel');
    $('#catCancel').textContent = t('cancel');
    $('#saveBtn').textContent = t('save');
    $('#catSave').textContent = t('save');
    $('#noteLabel').textContent = t('note') + ' · ' + t('opt');
    $('#dateLabel').textContent = t('date');
    $('#noteInput').setAttribute('placeholder', t('notePh'));
    $('#catNameLabel').textContent = t('catName');
    $('#catName').setAttribute('placeholder', t('catNamePh'));
    $('#catBudgetLabel').textContent = t('monthlyB') + ' · ' + t('opt');
    $('#iconLabel').textContent = t('icon');
    $('#colorLabel').textContent = t('color');
    $('#prevMonth').setAttribute('aria-label', t('prevM'));
    $('#nextMonth').setAttribute('aria-label', t('nextM'));
    $('#btnSettings').setAttribute('aria-label', t('settingsT'));
    $('#fabAdd').setAttribute('aria-label', t('newExp'));
    $$('.privacy-text').forEach(function (n) { n.textContent = t('privacy'); });
  }

  /* ---------------- الحساب ---------------- */
  function catById(id) { return data.cats.filter(function (c) { return c.id === id; })[0] || null; }
  function catOf(e) {
    /* فئة تحيدت ولا الملف جا بفئة ما كايناش: «غير مصنّف»، ماشي اسم فئة أخرى */
    var c = catById(e.catId) || (!e.catId ? (catById('other') || (data.cats && data.cats[0])) : null);
    return c || { id: '', name: t('uncategorized'), icon: 'dots', color: COLORS[0] };
  }

  /* حماية: التطبيق ما كيخدمش بلا فئات. إلا بقا بلا فئة، كنرجعو الفئات الافتراضية. */
  function ensureCats() {
    if (!data || !data.cats || !data.cats.length) {
      if (!data) return;
      data.cats = DEFAULT_CATS.map(function (x) { return Object.assign({}, x); });
      data.settings = data.settings || {};
      if (!data.settings.lastCat || !catById(data.settings.lastCat)) data.settings.lastCat = data.cats[0].id;
      save();
      return true;
    }
    return false;
  }
  function expensesOf(mk) {
    return data.expenses.filter(function (e) { return monthKeyOf(e.date) === mk; })
      .sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : (b.ts || 0) - (a.ts || 0); });
  }
  function sumOf(list) { return list.reduce(function (s, e) { return s + (Number(e.amount) || 0); }, 0); }

  /* شحال باقي من يوم فالشهر الحالي، محسوب بالنهار */
  function daysLeftInMonth() {
    var now = new Date();
    var last = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    return Math.max(0, last - now.getDate() + 1);
  }

  /* ---------------- رسم الشهر ---------------- */
  function renderMonth() {
    ensureCats();
    var mk = monthKeyOfDate(cursor);
    var list = expensesOf(mk);
    var total = sumOf(list);

    $('#monthName').textContent = F.month.format(cursor);
    $('#monthYear').textContent = F.plain.format(cursor.getFullYear());

    var curMk = monthKeyOfDate(new Date());
    $('#nextMonth').disabled = mk >= curMk;

    $('#monthTotal').textContent = fmt(total);

    var budgeted = data.cats.filter(function (c) { return Number(c.budget) > 0; });
    var totalBudget = budgeted.reduce(function (s, c) { return s + Number(c.budget); }, 0);
    var heroBudget = $('#heroBudget');
    if (totalBudget > 0) {
      var left = totalBudget - total;
      var pct = Math.min(100, (total / totalBudget) * 100);
      var dailyLine = '';
      if (left > 0 && mk === curMk) {
        var daysLeft = daysLeftInMonth();
        if (daysLeft > 0) {
          var perDay = left / daysLeft;
          dailyLine = '<div class="hero-daily">' +
            '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="8.4" stroke="currentColor" stroke-width="1.7"/><path d="M12 7.6V12l3 1.8" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>' +
            '<span>' + esc(t('perDay', { v: fmt(Math.floor(perDay)), d: F.plain.format(daysLeft) })) + '</span>' +
            '</div>';
        }
      }
      heroBudget.innerHTML =
        '<div class="budget-row"><span>' + esc(t('budget')) + ' <b>' + fmt(totalBudget) + '</b></span>' +
        '<span>' + (left >= 0
          ? esc(t('left')) + ' <b>' + fmt(left) + '</b>'
          : '<span class="over">' + esc(t('over')) + ' ' + fmt(-left) + '</span>') +
        '</span></div>' +
        '<div class="bar' + (left < 0 ? ' is-over' : '') + '"><i style="width:' + pct.toFixed(1) + '%"></i></div>' +
        dailyLine;
    } else {
      heroBudget.innerHTML = '<div class="budget-hint"><span>' + esc(t('noBudget')) + '</span>' +
        '<button type="button" data-goto="cats">' + esc(t('set')) + '</button></div>';
    }

    var byCat = {};
    list.forEach(function (e) {
      var c = catOf(e);
      var k = c.id || '__uncat';
      if (!byCat[k]) byCat[k] = { cat: c, amount: 0 };
      byCat[k].amount += Number(e.amount) || 0;
    });
    var rows = Object.keys(byCat).map(function (k) { return byCat[k]; })
      .sort(function (a, b) { return b.amount - a.amount; });

    var card = $('#breakdownCard');
    if (rows.length) {
      card.hidden = false;
      $('#catList').innerHTML = rows.map(function (r) {
        var share = total > 0 ? (r.amount / total) * 100 : 0;
        var leftLine = '';
        if (Number(r.cat.budget) > 0) {
          var left = Number(r.cat.budget) - r.amount;
          if (left >= 0) {
            var warn = r.amount / Number(r.cat.budget) >= 0.8;
            leftLine = '<div class="cat-left' + (warn ? ' is-warn' : '') + '">' + esc(t('left')) + ' <b>' + fmt(left) + '</b></div>';
          } else {
            leftLine = '<div class="cat-left is-over">' + esc(t('over')) + ' <b>' + fmt(-left) + '</b></div>';
          }
        }
        return '<li><div class="cat-row c-' + esc(r.cat.color) + '">' +
          '<span class="cat-ico">' + svgIcon(r.cat.icon) + '</span>' +
          '<div class="cat-main">' +
            '<div class="cat-top"><span class="cat-name">' + esc(catName(r.cat)) + '</span>' +
            '<span class="cat-share">' + F.pct.format(share / 100) + '</span></div>' +
            '<div class="cat-bar"><i style="width:' + Math.max(3, share).toFixed(1) + '%"></i></div>' +
            leftLine +
          '</div>' +
          '<span class="cat-amt">' + fmt(r.amount) + '</span>' +
        '</div></li>';
      }).join('');
    } else {
      card.hidden = true;
      $('#catList').innerHTML = '';
    }

    $('#entriesCount').textContent = list.length ? F.plain.format(list.length) : '';

    if (!list.length) {
      $('#entriesList').innerHTML = '';
      $('#emptyState').hidden = false;
      return;
    }
    $('#emptyState').hidden = true;

    var groups = [], map = {};
    list.forEach(function (e) {
      if (!map[e.date]) { map[e.date] = { date: e.date, items: [], total: 0 }; groups.push(map[e.date]); }
      map[e.date].items.push(e);
      map[e.date].total += Number(e.amount) || 0;
    });

    /* تنبيه هادي مرة فـ الأسبوع: بلا نافذة، بلا ما يحبس الخدمة */
    (function () {
      var nudge = $('#backupNudge');
      if (!nudge) return;
      var last = data.settings && data.settings.lastBackup;
      var stale = hasAmounts(data) && (!last || (Date.now() - new Date(last).getTime()) > 7 * 86400000);
      nudge.hidden = !stale;
      if (stale) nudge.textContent = t('backupNudge');
    })();

    var mkNow = monthKeyOfDate(cursor);
    if (mkNow !== rowsMonth) { rowsMonth = mkNow; rowsShown = ROWS_STEP; }
    var budgetRows = rowsShown;
    var drawn = 0;

    $('#entriesList').innerHTML = groups.map(function (g) {
      var drewBefore = drawn;
      var rowsHtml = g.items.filter(function () {
        if (drawn >= budgetRows) return false;
        drawn++;
        return true;
      }).map(function (e) {
        var c = catOf(e);
        var a11yName = [catName(c), e.note || '', fmt(Number(e.amount)) + ' ' + F.curLabel, dayLabel(e.date)]
          .filter(function (part) { return part; }).join(' · ');
        return '<button class="entry" type="button" data-exp="' + esc(e.id) + '" aria-label="' + esc(a11yName) + '">' +
          '<span class="entry-ico c-' + esc(c.color) + '">' + svgIcon(c.icon) + '</span>' +
          '<span class="entry-main">' +
            '<span class="entry-name">' + esc(catName(c)) + '</span>' +
            (e.note ? '<span class="entry-note">' + esc(e.note) + '</span>' : '') +
          '</span>' +
          '<span class="entry-amt">' + fmt(Number(e.amount)) + '</span>' +
          '<span class="entry-edit" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4l10-10-4-4L4 16v4Z"/><path d="M13.5 6.5l4 4"/></svg></span>' +
        '</button>';
      }).join('');
      if (drawn === drewBefore) return '';
      return '<div class="day-head"><span><b>' + esc(dayLabel(g.date)) + '</b></span>' +
        '<span class="day-sum">' + fmt(g.total) + '</span></div>' +
        '<div class="day-group">' + rowsHtml + '</div>';
    }).filter(function (h) { return h; }).join('');

    var more = $('#showMore');
    if (more) {
      var rest = list.length - drawn;
      more.hidden = rest <= 0;
      if (rest > 0) more.textContent = t('showMore', { n: F.plain.format(rest) });
    }
    var fabEl = document.querySelector('.fab');
    if (fabEl && fabEl._privacyCheck) fabEl._privacyCheck();
  }

  function dayLabel(dateStr) {
    var tk = todayKey();
    if (dateStr === tk) return t('today');
    var y = new Date(); y.setDate(y.getDate() - 1);
    if (dateStr === dateKey(y)) return t('yesterday');
    return F.day.format(parseDateKey(dateStr));
  }

  /* التاريخ الجاي ديال مصروف ثابت: نفس النهار فالشهر الجاي إلا فات، ولا آخر نهار إلا الشهر قصير */
  function nextOccurrence(day) {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var d = Number(day) || 1;
    function make(y, m) { var last = new Date(y, m + 1, 0).getDate(); return new Date(y, m, Math.min(d, last)); }
    var cand = make(today.getFullYear(), today.getMonth());
    if (cand <= today) cand = make(today.getFullYear(), today.getMonth() + 1);
    return cand;
  }

  /* ---------------- رسم الفئات ---------------- */
  function renderCats() {
    ensureCats();
    var totalBudget = data.cats.reduce(function (s, c) { return s + (Number(c.budget) || 0); }, 0);
    $('#catsSummary').innerHTML = totalBudget > 0
      ? '<span>' + esc(t('totalB')) + '</span><b>' + fmt(totalBudget) + '</b>'
      : '<span>' + esc(t('noB')) + '</span><b class="none">' + esc(t('setHere')) + '</b>';

    $('#catsList').innerHTML = data.cats.map(function (c) {
      /* الشهر اللي كتشوفو، ماشي كل العمر: العدد و المصروف كيتحسبو على شهر واحد */
      var mk = monthKeyOfDate(cursor);
      var mine = data.expenses.filter(function (e) { return e.catId === c.id && monthKeyOf(e.date) === mk; });
      var n = mine.length;
      var spent = mine.reduce(function (s2, e) { return s2 + (Number(e.amount) || 0); }, 0);
      var budget = Number(c.budget) || 0;
      var hasBudget = budget > 0;
      var sub;
      if (hasBudget) {
        /* الميزانية + شحال بقى (ولا شحال تجاوز) — باش ما تخرجش من هنا و نتا ما عارفش */
        var diff = budget - spent;
        sub = t('budget') + ' ' + fmt(budget) + ' · ' +
          (diff >= 0 ? t('left') + ' ' + fmt(diff) : t('over') + ' ' + fmt(-diff));
      } else {
        sub = t('noB');
      }
      if (n) sub += ' · ' + F.plain.format(n);
      return '<li><button class="cat-edit" type="button" data-cat="' + esc(c.id) + '">' +
        '<span class="cat-ico c-' + esc(c.color) + '">' + svgIcon(c.icon) + '</span>' +
        '<span>' +
          '<span class="cat-edit-name">' + esc(catName(c)) + '</span>' +
          '<span class="cat-edit-sub' + (hasBudget ? '' : ' none') + '">' + esc(sub) + '</span>' +
        '</span>' +
        '<span class="cat-edit-pen" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4l10-10-4-4L4 16v4Z"/><path d="M13.5 6.5l4 4"/></svg></span>' +
      '</button></li>';
    }).join('');
  }

  /* ---------------- الشاشات ---------------- */
  function setView(v) {
    view = v;
    var isMonth = v === 'month';
    $('#view-month').hidden = !isMonth;
    $('#view-cats').hidden = isMonth;
    $('#monthNav').hidden = !isMonth;
    $('#viewTitle').hidden = isMonth;
    document.body.classList.toggle('is-cats', !isMonth);
    $('#tabMonth').classList.toggle('is-active', isMonth);
    $('#tabCats').classList.toggle('is-active', !isMonth);
    if (isMonth) renderMonth(); else renderCats();
    window.scrollTo(0, 0);
  }

  function renderAll() { if (view === 'month') renderMonth(); else renderCats(); }

  /* ---------------- ورقة المصروف ---------------- */
  function openExpenseSheet(mode, id) {
    ensureCats();
    var editing = mode === 'edit' ? data.expenses.filter(function (e) { return e.id === id; })[0] : null;
    sheet = {
      mode: mode, id: id || null,
      amountStr: editing ? String(editing.amount).replace('.', '.') : '',
      catId: editing ? editing.catId : (catById(data.settings.lastCat) ? data.settings.lastCat : data.cats[0].id),
      note: editing ? (editing.note || '') : '',
      date: editing ? editing.date : (monthKeyOfDate(cursor) === monthKeyOfDate(new Date()) ? todayKey() : monthKeyOfDate(cursor) + '-01'),
      showDetails: false, confirmDelete: false
    };
    if (!catById(sheet.catId)) sheet.catId = data.cats[0].id;

    $('#sheetTitle').textContent = editing ? t('editExp') : t('newExp');
    $('#deleteBtn').hidden = !editing;
    $('#deleteBtn').classList.remove('is-confirm');
    $('#deleteBtn').textContent = t('del');
    $('#noteInput').value = sheet.note;
    $('#dateInput').value = sheet.date;
    $('#dateInput').max = todayKey();
    showSheetDate();
    $('#detailsToggleText').textContent = t('details');

    renderKeypad();
    renderChips();
    renderRecent();
    renderAmount();
    renderDetails();
    openSheet($('#sheet'));
  }

  function renderKeypad() {
    var keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', 'del'];
    var noDec = F.digits === 0;
    $('#keypad').innerHTML = keys.map(function (k) {
      if (k === ',' && noDec) {
        return '<button type="button" class="key-comma is-off" data-key="," disabled aria-hidden="true">' + esc(F.dec) + '</button>';
      }
      if (k === 'del') {
        return '<button type="button" data-key="del" class="key-del" aria-label="del"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 5h11v14H9l-6-7 6-7z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12.5 9.5l4 5M16.5 9.5l-4 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>';
      }
      var label = k === ',' ? F.dec : F.digit[+k];
      return '<button type="button" data-key="' + k + '"' + (k === ',' ? ' class="key-comma"' : '') + '>' + esc(label) + '</button>';
    }).join('');
  }

  function renderChips() {
    $('#catChips').innerHTML = data.cats.map(function (c) {
      return '<button class="chip c-' + esc(c.color) + (c.id === sheet.catId ? ' is-active' : '') + '" type="button" data-chip="' + esc(c.id) + '">' +
        svgIcon(c.icon) + '<span>' + esc(catName(c)) + '</span></button>';
    }).join('');
  }

  function recentList(n) {
    var seen = {}, out = [];
    var list = data.expenses.slice().sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      var k = e.catId + '|' + e.amount + '|' + (e.note || '');
      if (seen[k]) continue;
      seen[k] = 1;
      out.push(e);
      if (out.length >= n) break;
    }
    return out;
  }

  function renderRecent() {
    var wrap = $('#recentScroll'), box = $('#recentChips');
    if (!wrap || !box) return;
    var items = (sheet && sheet.mode === 'new') ? recentList(4) : [];
    box._items = items;
    wrap.hidden = !items.length;
    if (!items.length) { box.innerHTML = ''; return; }
    box.innerHTML = items.map(function (e, i) {
      var c = catOf(e);
      return '<button class="recent-chip c-' + esc(c.color) + '" type="button" data-recent="' + i + '" aria-label="' + esc(fmt(e.amount) + ' ' + catName(c)) + '">' +
        svgIcon(c.icon) +
        '<span class="rc-amt">' + esc(fmt(e.amount)) + '</span>' +
        '<span class="rc-meta">' + esc(catName(c) + (e.note ? ' · ' + e.note : '')) + '</span>' +
        '</button>';
    }).join('');
  }

  function amountValue() {
    if (!sheet || !sheet.amountStr) return 0;
    var v = parseFloat(sheet.amountStr);
    return isNaN(v) ? 0 : v;
  }

  function renderAmount() {
    $('#amountValue').textContent = fmtTyped(sheet.amountStr);
    $('#amountValue').classList.toggle('is-zero', amountValue() <= 0);
    $('#saveBtn').disabled = amountValue() <= 0;
  }

  function showSheetDate() {
    var v = $('#dateInput').value || todayKey();
    var out = v;
    try {
      out = new Intl.DateTimeFormat(nLocale, { day: 'numeric', month: 'long', year: 'numeric' }).format(parseDateKey(v));
    } catch (e) { out = v; }
    var el = $('#dateShow');
    if (el) el.textContent = out;
  }

  function renderDetails() {
    $('#detailsPanel').hidden = !sheet.showDetails;
    $('#keypad').style.display = sheet.showDetails ? 'none' : '';
    $('#detailsToggle').setAttribute('aria-expanded', sheet.showDetails ? 'true' : 'false');
    $('#detailsToggleText').textContent = sheet.showDetails ? t('detailsBack') : t('details');
  }

  function keyPress(k) {
    var s = sheet.amountStr;
    if (k === 'del') {
      s = s.slice(0, -1);
    } else if (k === ',') {
      if (F.digits === 0) return;
      if (!s) s = '0.';
      else if (s.indexOf('.') === -1) s = s + '.';
    } else {
      if (s.indexOf('.') !== -1) {
        if ((s.split('.')[1] || '').length >= 2) return;
        s = s + k;
      } else {
        if (s.replace(/\D/g, '').length >= 7) return;
        s = s === '0' ? k : s + k;
      }
    }
    sheet.amountStr = s;
    haptic(5);
    renderAmount();
  }

  function saveExpense() {
    var amount = amountValue();
    if (amount <= 0) { showToast(t('needAmount')); $('#keypad').classList.add('is-nudge'); setTimeout(function () { $('#keypad').classList.remove('is-nudge'); }, 500); return; }
    if (amount > MAX_AMOUNT) { showToast(t('tooBig')); return; }
    if (F.digits === 0) amount = Math.round(amount);
    var wasEdit = sheet.mode === 'edit';
    var dateStr = $('#dateInput').value || todayKey();
    var note = $('#noteInput').value.trim().slice(0, 120);
    var catId = sheet.catId;

    var prevExpenses = data.expenses.slice();
    var prevLastCat = data.settings.lastCat;
    var editTarget = null, editPrev = null;
    if (wasEdit) {
      editTarget = data.expenses.filter(function (x) { return x.id === sheet.id; })[0];
      if (editTarget) {
        editPrev = { amount: editTarget.amount, catId: editTarget.catId, note: editTarget.note, date: editTarget.date, ts: editTarget.ts };
        editTarget.amount = amount; editTarget.catId = catId; editTarget.note = note; editTarget.date = dateStr; editTarget.ts = Date.now();
      }
    } else {
      data.expenses.push({ id: uid(), amount: amount, catId: catId, note: note, date: dateStr, ts: Date.now() });
    }
    data.settings.lastCat = catId;

    /* إلا فشل التخزين (ذاكرة عامرة، تصفح خاص...) كنرجعو الحالة و كنقولوها للمستخدم،
       بدل ما نقولو ليه «تسجل» و هو ما تسجلش. */
    if (!save()) {
      if (wasEdit && editTarget && editPrev) { editTarget.amount = editPrev.amount; editTarget.catId = editPrev.catId; editTarget.note = editPrev.note; editTarget.date = editPrev.date; editTarget.ts = editPrev.ts; }
      data.expenses = prevExpenses;
      data.settings.lastCat = prevLastCat;
      showToast(t('saveFailed'));
      return;
    }

    var mk = monthKeyOf(dateStr);
    if (mk !== monthKeyOfDate(cursor)) {
      var d = parseDateKey(dateStr);
      cursor = new Date(d.getFullYear(), d.getMonth(), 1);
    }
    closeAllSheets();
    setView('month');
    haptic(12);
    showToast(wasEdit ? t('updated') : t('added'));
  }

  function askDeleteExpense() {
    var btn = $('#deleteBtn');
    if (!btn.classList.contains('is-confirm')) {
      btn.classList.add('is-confirm');
      btn.textContent = t('confirmTap');
      clearTimeout(btn._t);
      btn._t = setTimeout(function () {
        btn.classList.remove('is-confirm');
        btn.textContent = t('del');
      }, 4000);
      haptic(8);
      return;
    }
    clearTimeout(btn._t);
    var idx = -1;
    for (var i = 0; i < data.expenses.length; i++) if (data.expenses[i].id === sheet.id) { idx = i; break; }
    if (idx === -1) { closeAllSheets(); return; }
    var removed = data.expenses.splice(idx, 1)[0];
    if (!save()) { data.expenses.splice(idx, 0, removed); showToast(t('saveFailed')); return; }
    closeAllSheets();
    setView('month');
    haptic(14);
    showToast(t('deleted'), t('undo'), function () {
      data.expenses.splice(idx, 0, removed);
      save();
      renderAll();
      showToast(t('restored'));
    });
  }

  /* ---------------- ورقة الفئة ---------------- */
  function openCatSheet(mode, id) {
    ensureCats();
    var c = mode === 'edit' ? catById(id) : null;
    catSheet = {
      mode: mode, id: id || null,
      name: c ? catName(c) : '',
      budget: c && Number(c.budget) > 0 ? String(Number(c.budget)) : '',
      icon: c ? c.icon : 'bag',
      color: c ? c.color : COLORS[data.cats.length % COLORS.length]
    };
    $('#catSheetTitle').textContent = c ? t('editCat') : t('newCat');
    $('#catName').value = catSheet.name;
    $('#catBudget').value = catSheet.budget ? fmt(Number(catSheet.budget)) : '';
    $('#catBudget').setAttribute('placeholder', t('noB'));
    $('#catDelete').hidden = !c;
    $('#catDelete').classList.remove('is-confirm');
    $('#catDelete').textContent = t('delCat');
    renderIconGrid();
    renderColorGrid();
    openSheet($('#catSheet'));
    if (!c) setTimeout(function () { $('#catName').focus(); }, 320);
  }

  function renderIconGrid() {
    $('#iconGrid').innerHTML = Object.keys(ICONS).map(function (k) {
      return '<button class="icon-pick' + (k === catSheet.icon ? ' is-active' : '') + '" type="button" data-icon="' + k + '">' + svgIcon(k) + '</button>';
    }).join('');
  }
  function renderColorGrid() {
    $('#colorGrid').innerHTML = COLORS.map(function (c) {
      return '<button class="color-pick c-' + c + (c === catSheet.color ? ' is-active' : '') + '" type="button" data-color="' + c + '"></button>';
    }).join('');
  }

  function saveCat() {
    var name = $('#catName').value.trim();
    if (!name) { $('#catName').focus(); showToast(t('nameReq')); return; }
    var dup = data.cats.some(function (c) {
      return c.id !== catSheet.id && catName(c).trim().toLowerCase() === name.toLowerCase();
    });
    if (dup) { $('#catName').focus(); showToast(t('dupCat')); return; }
    var digits = $('#catBudget').value.replace(/[^0-9]/g, '');
    var budget = digits ? Number(digits) : 0;
    if (budget > MAX_AMOUNT) { $('#catBudget').focus(); showToast(t('tooBig')); return; }
    var wasEdit = catSheet.mode === 'edit';

    if (wasEdit) {
      var c = catById(catSheet.id);
      if (c) {
        c.budget = budget; c.icon = catSheet.icon; c.color = catSheet.color;
        if (c.key && name === t(CAT_KEY[c.key])) { delete c.name; }
        else { c.name = name; delete c.key; }
      }
    } else {
      data.cats.push({ id: uid(), name: name, icon: catSheet.icon, color: catSheet.color, budget: budget });
    }
    save();
    closeAllSheets();
    renderCats();
    haptic(12);
    showToast(wasEdit ? t('catUpdated') : t('catSaved'));
  }

  function askDeleteCat() {
    var btn = $('#catDelete');
    var id = catSheet.id;
    if (id === 'other') { showToast(t('otherLocked')); return; }
    if (data.cats.length <= 1) { showToast(t('needOneCat')); return; }
    var affected = data.expenses.filter(function (e) { return e.catId === id; });

    if (!btn.classList.contains('is-confirm')) {
      btn.classList.add('is-confirm');
      btn.textContent = affected.length ? t('moveConfirm', { n: F.plain.format(affected.length) }) : t('confirmTap');
      clearTimeout(btn._t);
      btn._t = setTimeout(function () {
        btn.classList.remove('is-confirm');
        btn.textContent = t('delCat');
      }, 4000);
      haptic(8);
      return;
    }
    clearTimeout(btn._t);
    var idx = -1;
    for (var i = 0; i < data.cats.length; i++) if (data.cats[i].id === id) { idx = i; break; }
    if (idx === -1) { closeAllSheets(); return; }
    var removedCat = data.cats.splice(idx, 1)[0];
    var movedIds = affected.map(function (e) { return e.id; });
    /* إلا ما كانتش «أخرى»، كنزيدوها قبل ما ننقلو ليها المصاريف */
    if (affected.length && !catById('other')) {
      data.cats.push({ id: 'other', key: 'other', icon: 'dots', color: 'stone', budget: 0 });
    }
    var fallback = catById('other') ? 'other' : data.cats[0].id;
    data.expenses.forEach(function (e) { if (e.catId === id) e.catId = fallback; });
    if (data.settings.lastCat === id) data.settings.lastCat = fallback;
    save();
    closeAllSheets();
    renderCats();
    haptic(14);
    var msg = movedIds.length ? t('movedMsg', { n: F.plain.format(movedIds.length) }) : t('catDeleted');
    showToast(msg, t('undo'), function () {
      data.cats.splice(idx, 0, removedCat);
      data.expenses.forEach(function (e) { if (movedIds.indexOf(e.id) !== -1) e.catId = removedCat.id; });
      save();
      renderAll();
      showToast(t('catRestored'));
    });
  }

  /* ---------------- الأوراق ---------------- */
  var openNodes = [];

  function openSheet(node) {
    hideToast();
    if (openNodes.indexOf(node) === -1) openNodes.push(node);
    if (!node.hasAttribute('tabindex')) node.setAttribute('tabindex', '-1');
    node._opener = document.activeElement;
    node.hidden = false;
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(function () {
      node.classList.add('is-open');
      $('#backdrop').classList.add('is-open');
      /* القارئ الصوتي خاصو يدخل للورقة، بلا ما تطلع لوحة الأرقام */
      try { node.focus({ preventScroll: true }); } catch (err) { node.focus(); }
    });
  }

  function closeSheet(node) {
    if (!node) return;
    var i = openNodes.indexOf(node);
    if (i !== -1) openNodes.splice(i, 1);
    node.classList.remove('is-open');
    if (!openNodes.length) $('#backdrop').classList.remove('is-open');
    if (!openNodes.length) document.body.style.overflow = '';
    var back = node._opener;
    node._opener = null;
    if (!openNodes.length && back && back.isConnected && back.focus) {
      try { back.focus({ preventScroll: true }); } catch (err2) { back.focus(); }
    }
    setTimeout(function () { if (!node.classList.contains('is-open')) node.hidden = true; }, 320);
  }

  function closeAllSheets() {
    openNodes.slice().forEach(closeSheet);
    sheet = null; catSheet = null; picker = null;
  }

  /* ---------------- التنبيه ---------------- */
  function showToast(text, actionLabel, cb) {
    $('#toastText').textContent = text;
    if (actionLabel) {
      $('#toastAction').hidden = false;
      $('#toastAction').textContent = actionLabel;
      toastAction = cb || null;
    } else {
      $('#toastAction').hidden = true;
      toastAction = null;
    }
    $('#toast').hidden = false;
    requestAnimationFrame(function () { $('#toast').classList.add('is-open'); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, actionLabel ? 6000 : 2600);
  }
  function hideToast() {
    $('#toast').classList.remove('is-open');
    toastAction = null;
    clearTimeout(toastTimer);
    setTimeout(function () { if (!$('#toast').classList.contains('is-open')) $('#toast').hidden = true; }, 220);
  }

  /* ---------------- البلدان ---------------- */
  function centerActive(listEl) {
    if (!listEl) return;
    var active = listEl.querySelector('.is-active');
    if (!active) return;
    var top = active.offsetTop - listEl.clientHeight / 2 + active.offsetHeight / 2;
    listEl.scrollTop = Math.max(0, top);
  }

  function countryName(code, l) {
    try {
      var dn = new Intl.DisplayNames(l || lang, { type: 'region' });
      var n = dn.of(code);
      if (n && n !== code) return n;
    } catch (e) {}
    try { return new Intl.DisplayNames('en', { type: 'region' }).of(code) || code; } catch (e2) { return code; }
  }

  function matchCountry(c, needle) {
    return c.name.toLowerCase().indexOf(needle) !== -1 ||
      c.en.toLowerCase().indexOf(needle) !== -1 ||
      c.code.toLowerCase().indexOf(needle) !== -1 ||
      c.cur.toLowerCase().indexOf(needle) !== -1;
  }

  function countryList(l) {
    if (countriesCache[l]) return countriesCache[l];
    var arr = Object.keys(I18N.CURR).map(function (code) {
      return { code: code, name: countryName(code, l), en: countryName(code, 'en'), cur: I18N.CURR[code] };
    });
    var coll = new Intl.Collator(l);
    arr.sort(function (a, b) { return coll.compare(a.name, b.name); });
    countriesCache[l] = arr;
    return arr;
  }

  /* ---------------- أول تشغيل ---------------- */
  var setup = { step: 1, lang: 'en', country: 'US' };

  function startSetup() {
    setup.lang = detectLang();
    setup.country = detectCountry();
    $('#setup').hidden = false;
    $('#app').hidden = true;
    document.documentElement.lang = setup.lang;
    document.documentElement.dir = I18N.dirOf(setup.lang);
    $('#setupKicker').textContent = 'Masarif';
    $('#setupLangTitle').textContent = (I18N.S[setup.lang] || I18N.S.en).langTitle;
    $('#setupLangHint').textContent = (I18N.S[setup.lang] || I18N.S.en).langHint;
    $('#langNext').textContent = (I18N.S[setup.lang] || I18N.S.en).cont;
    renderLangList();
    gotoSetupStep(1);
    setTimeout(function () { centerActive($('#langList')); }, 30);
  }

  function renderLangList() {
    $('#langList').innerHTML = I18N.LANGS.map(function (l) {
      var active = l.c === setup.lang;
      return '<li><button class="pick-row' + (active ? ' is-active' : '') + '" type="button" data-lang="' + l.c + '" role="radio" aria-checked="' + active + '">' +
        '<span class="pick-name" dir="' + l.d + '">' + esc(l.n) + '</span>' +
        '<span class="pick-check" aria-hidden="true">' + (active ? '✓' : '') + '</span>' +
      '</button></li>';
    }).join('');
  }

  function gotoSetupStep(n) {
    setup.step = n;
    $('#setupStep1').hidden = n !== 1;
    $('#setupStep2').hidden = n !== 2;
    if (n === 2) renderSetupCountries();
  }

  function renderSetupCountries() {
    var L = I18N.S[setup.lang] || I18N.S.en;
    document.documentElement.lang = setup.lang;
    document.documentElement.dir = I18N.dirOf(setup.lang);
    $('#setupCountryTitle').textContent = L.countryTitle;
    $('#setupCountryHint').textContent = L.countryHint;
    $('#countryBackText').textContent = L.back;
    $('#setupStart').textContent = L.start;
    $('#countrySearch').setAttribute('placeholder', L.search);
    $('#countrySearch').value = '';
    $('#countryEmpty').textContent = L.noResults;
    $('#countryEmpty').hidden = true;
    paintCountryList('');
    setTimeout(function () { centerActive($('#countryList')); }, 30);
  }

  function paintCountryList(q) {
    var list = countryList(setup.lang);
    var needle = q.trim().toLowerCase();
    var out = list.filter(function (c) {
      if (!needle) return true;
      return matchCountry(c, needle);
    });
    $('#countryEmpty').hidden = out.length > 0;
    $('#countryList').innerHTML = out.map(function (c) {
      var active = c.code === setup.country;
      return '<li><button class="pick-row' + (active ? ' is-active' : '') + '" type="button" data-country="' + c.code + '" role="radio" aria-checked="' + active + '">' +
        '<span class="pick-main"><span class="pick-name">' + esc(c.name) + '</span><span class="pick-cur">' + esc(c.cur) + '</span></span>' +
        '<span class="pick-check" aria-hidden="true">' + (active ? '✓' : '') + '</span>' +
      '</button></li>';
    }).join('');
  }

  function finishSetup() {
    data = freshData(setup.lang, setup.country);
    save();
    applyLocale();
    applyChrome();
    $('#setup').hidden = true;
    $('#app').hidden = false;
    cursor = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    setView('month');
  }

  /* ---------------- الإعدادات ---------------- */
  function openSettings() {
    pendingImport = null;
    paintSettings();
    openSheet($('#setSheet'));
  }

  function paintSettings() {
    var lname = (I18N.LANGS.filter(function (l) { return l.c === lang; })[0] || { n: lang }).n;
    $('#setTitle').textContent = t('settingsT');
    $('#setCancel').textContent = t('cancel');
    $('#setLangLabel').textContent = t('language');
    $('#setLangValue').textContent = lname;
    $('#setLangValue').setAttribute('dir', dir);
    $('#setCountryLabel').textContent = t('country');
    $('#setCountryValue').textContent = countryName(country) + ' · ' + F.curLabel;
    var curNote = $('#setCurNote');
    if (curNote) {
      var diff = (I18N.CURR[country] || 'USD') !== data.currency;
      curNote.hidden = !(diff && hasAmounts(data));
      if (!curNote.hidden) curNote.textContent = t('curLocked', { cur: F.curLabel });
    }
    $('#rowRecurringLabel').textContent = t('rec');
    var recCount = (data.recurring || []).length;
    $('#rowRecurringValue').textContent = recCount ? t('recValueN', { n: F.plain.format(recCount) }) : t('recValue');
    $('#rowBackupLabel').textContent = t('backup');
    $('#rowBackupValue').textContent = t('backupValue');
    $('#rowCsvLabel').textContent = t('csv');
    $('#rowCsvValue').textContent = t('csvValue');
    $('#rowRestoreLabel').textContent = t('restore');
    $('#rowRestoreValue').textContent = pendingImport
      ? t('restoreConfirm', { n: F.int.format(pendingImport.expenses.length), m: F.int.format(data.expenses.length) })
      : t('restoreValue');
    $('#rowRestore').classList.toggle('is-armed', !!pendingImport);
    var bn = $('#setBackupNote');
    if (bn) {
      if (data.settings && data.settings.lastBackup) bn.textContent = t('backupLast', { d: shortDate(data.settings.lastBackup) });
      else bn.textContent = hasAmounts(data) ? t('backupNever') : t('backupHint');
    }
    var pv = $('#setPrivacy'); if (pv) pv.textContent = t('privacyLink');
    $('#setDataNote').textContent = t('dataNote');
    $('#setInstall').textContent = t('installHint');
    /* رقم البناء الحقيقي، ماشي رقم شكل المعطيات: من اسم الكاش ديال العامل */
    $('#setVersion').textContent = t('name');
    if (window.caches && caches.keys) {
      caches.keys().then(function (keys) {
        var k = (keys || []).filter(function (x) { return x.indexOf('masarif-') === 0; })[0];
        if (k) $('#setVersion').textContent = t('name') + ' · ' + k.replace('masarif-', '');
      }).catch(function () {});
    }
  }

  function openPicker(kind) {
    picker = { kind: kind, returnTo: 'settings' };
    closeSheet($('#setSheet'));
    var title = kind === 'lang' ? t('language') : t('country');
    $('#pickTitle').textContent = title;
    $('#pickCancel').textContent = t('cancel');
    $('#pickSearchWrap').hidden = kind !== 'country';
    $('#pickSearch').value = '';
    $('#pickSearch').setAttribute('placeholder', t('search'));
    $('#pickSearch').setAttribute('aria-label', t('search'));
    $('#pickEmpty').textContent = t('noResults');
    $('#pickEmpty').hidden = true;
    paintPicker('');
    setTimeout(function () {
      openSheet($('#pickSheet'));
      centerActive($('#pickList'));
    }, 60);
  }

  function paintPicker(q) {
    if (!picker) return;
    if (picker.kind === 'lang') {
      $('#pickList').innerHTML = I18N.LANGS.map(function (l) {
        var active = l.c === lang;
        return '<li><button class="pick-row' + (active ? ' is-active' : '') + '" type="button" data-plang="' + l.c + '">' +
          '<span class="pick-name" dir="' + l.d + '">' + esc(l.n) + '</span>' +
          '<span class="pick-check" aria-hidden="true">' + (active ? '✓' : '') + '</span></button></li>';
      }).join('');
      $('#pickEmpty').hidden = true;
    } else {
      var list = countryList(lang);
      var needle = q.trim().toLowerCase();
      var out = list.filter(function (c) {
        if (!needle) return true;
        return matchCountry(c, needle);
      });
      $('#pickEmpty').hidden = out.length > 0;
      $('#pickList').innerHTML = out.map(function (c) {
        var active = c.code === country;
        return '<li><button class="pick-row' + (active ? ' is-active' : '') + '" type="button" data-pcountry="' + c.code + '">' +
          '<span class="pick-main"><span class="pick-name">' + esc(c.name) + '</span><span class="pick-cur">' + esc(c.cur) + '</span></span>' +
          '<span class="pick-check" aria-hidden="true">' + (active ? '✓' : '') + '</span></button></li>';
      }).join('');
    }
  }

  function closePicker() {
    closeSheet($('#pickSheet'));
    picker = null;
    setTimeout(openSettings, 120);
  }

  /* ---------------- الأحداث ---------------- */
  function bind() {
    /* الشهر */
    $('#prevMonth').addEventListener('click', function () {
      cursor = new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1);
      renderMonth();
    });
    $('#nextMonth').addEventListener('click', function () {
      if (monthKeyOfDate(cursor) >= monthKeyOfDate(new Date())) return;
      cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
      renderMonth();
    });

    $('#tabMonth').addEventListener('click', function () { setView('month'); });
    $('#tabCats').addEventListener('click', function () { setView('cats'); });
    $('#fabAdd').addEventListener('click', function () { haptic(8); openExpenseSheet('new'); });
    $('#emptyAdd').addEventListener('click', function () { haptic(8); openExpenseSheet('new'); });
    $('#addCat').addEventListener('click', function () { haptic(8); openCatSheet('new'); });
    $('#btnSettings').addEventListener('click', openSettings);

    document.addEventListener('click', function (ev) {
      var goto = ev.target.closest('[data-goto]');
      if (goto) { setView('cats'); return; }

      var exp = ev.target.closest('[data-exp]');
      if (exp) { openExpenseSheet('edit', exp.getAttribute('data-exp')); return; }

      var cat = ev.target.closest('[data-cat]');
      if (cat) { openCatSheet('edit', cat.getAttribute('data-cat')); return; }

      var rcat = ev.target.closest('[data-reccat]');
      if (rcat && recSheet) { recSheet.catId = rcat.getAttribute('data-reccat'); haptic(5); paintRecChips(); return; }

      var ritem = ev.target.closest('[data-rec]');
      if (ritem && recSheet) { openRecSheet(ritem.getAttribute('data-rec')); return; }

      var rec = ev.target.closest('[data-recent]');
      if (rec && sheet) {
        var ritems = ($('#recentChips') || {})._items || [];
        var rit = ritems[+rec.getAttribute('data-recent')];
        if (rit) {
          sheet.amountStr = String(rit.amount);
          sheet.catId = rit.catId;
          sheet.note = rit.note || '';
          $('#noteInput').value = sheet.note;
          haptic(6);
          renderAmount(); renderChips(); renderDetails();
        }
        return;
      }

      var chip = ev.target.closest('[data-chip]');
      if (chip && sheet) { sheet.catId = chip.getAttribute('data-chip'); haptic(6); renderChips(); return; }

      var key = ev.target.closest('[data-key]');
      if (key && sheet) { keyPress(key.getAttribute('data-key')); return; }

      var icon = ev.target.closest('[data-icon]');
      if (icon && catSheet) { catSheet.icon = icon.getAttribute('data-icon'); renderIconGrid(); return; }

      var color = ev.target.closest('[data-color]');
      if (color && catSheet) { catSheet.color = color.getAttribute('data-color'); renderColorGrid(); return; }

      /* أول تشغيل */
      var l = ev.target.closest('[data-lang]');
      if (l) {
        setup.lang = l.getAttribute('data-lang');
        I18N.load(setup.lang).then(function () {
          var L = I18N.S[setup.lang] || I18N.S.en;
          document.documentElement.lang = setup.lang;
          document.documentElement.dir = I18N.dirOf(setup.lang);
          $('#setupLangTitle').textContent = L.langTitle;
          $('#setupLangHint').textContent = L.langHint;
          $('#langNext').textContent = L.cont;
          renderLangList();
          centerActive($('#langList'));
        });
        return;
      }
      var co = ev.target.closest('[data-country]');
      if (co) { setup.country = co.getAttribute('data-country'); paintCountryList($('#countrySearch').value); return; }

      /* الإعدادات */
      var pl = ev.target.closest('[data-plang]');
      if (pl) {
        var nextLang = pl.getAttribute('data-plang');
        I18N.load(nextLang).then(function () {
          data.lang = nextLang;
          save(); applyLocale(); applyChrome();
          closePicker();
          renderAll();
        });
        return;
      }
      var pc = ev.target.closest('[data-pcountry]');
      if (pc) {
        var nextCountry = pc.getAttribute('data-pcountry');
        var nextCur = I18N.CURR[nextCountry] || 'USD';
        var locked = hasAmounts(data);
        data.country = nextCountry;
        /* العملة كتبدّل غير إلى كان الدفتر خاوي. إلى كاينين مصاريف، العملة كتبقى. */
        if (!locked) data.currency = nextCur;
        save(); applyLocale(); applyChrome();
        closePicker();
        renderAll();
        if (locked && nextCur !== data.currency) showToast(t('curLocked', { cur: F.curLabel }));
        return;
      }
    });

    /* ورقة المصروف */
    $('#sheetCancel').addEventListener('click', closeAllSheets);
    $('#saveBtn').addEventListener('click', saveExpense);
    $('#deleteBtn').addEventListener('click', askDeleteExpense);
    $('#dateBtn').addEventListener('click', function () {
      var inp = $('#dateInput');
      try { if (inp.showPicker) { inp.showPicker(); return; } } catch (e) {}
      inp.focus();
      inp.click();
    });
    $('#dateInput').addEventListener('change', function () { showSheetDate(); });
    $('#dateInput').addEventListener('input', function () { showSheetDate(); });

    $('#detailsToggle').addEventListener('click', function () {
      if (!sheet) return;
      sheet.showDetails = !sheet.showDetails;
      renderDetails();
    });
    $('#noteInput').addEventListener('input', function () { if (sheet) sheet.note = $('#noteInput').value; });

    /* عداد الحروف: المستخدم كيشوف شحال بقى ليه قبل ما يضيع ليه ذيل الملاحظة */
    function wireNoteCount(input, count, limit) {
      function paint() {
        var n = input.value.length;
        count.textContent = n + '/' + limit;
        count.classList.toggle('is-near', n >= limit - 20);
      }
      input.addEventListener('input', paint);
      input.addEventListener('focus', paint);
      input.addEventListener('blur', paint);
      paint();
    }
    wireNoteCount($('#noteInput'), $('#noteCount'), 120);
    wireNoteCount($('#recNote'), $('#recNoteCount'), 120);
    $('#dateInput').addEventListener('change', function () { if (sheet) sheet.date = $('#dateInput').value; });

    /* ورقة الفئة */
    $('#catCancel').addEventListener('click', closeAllSheets);
    $('#catSave').addEventListener('click', saveCat);
    $('#catDelete').addEventListener('click', askDeleteCat);
    $('#catBudget').addEventListener('blur', function () {
      var digits = $('#catBudget').value.replace(/[^0-9]/g, '');
      $('#catBudget').value = digits ? fmt(Number(digits)) : '';
    });

    /* الإعدادات و المختارات */
    $('#setCancel').addEventListener('click', closeAllSheets);
    $('#rowLang').addEventListener('click', function () { openPicker('lang'); });
    $('#rowCountry').addEventListener('click', function () { openPicker('country'); });
    $('#rowRecurring').addEventListener('click', function () {
      haptic(6);
      closeSheet($('#setSheet'));
      setTimeout(function () { openRecSheet(null); }, 140);
    });
    $('#recCancel').addEventListener('click', function () {
      closeSheet($('#recSheet'));
      setTimeout(openSettings, 160);
    });
    $('#recSave').addEventListener('click', saveRec);
    $('#recDelete').addEventListener('click', askDeleteRec);
    /* الخط ديال الخصوصية ما كيتغطاش بـ +: كنخبيو الزر فاش كيبان */
    (function () {
      var fab = document.querySelector('.fab');
      var line = $('#privacy1');
      if (!fab || !line || fab._privacyBound) return;
      fab._privacyBound = true;
      var check = function () {
        /* الزر كيبقى فبلاصتو فـ اللول؛ كيتخبى غير فاش المستخدم هبط باش يقرا الخط */
        var hidden = window.scrollY > 24 && line.getBoundingClientRect().top < window.innerHeight;
        fab.classList.toggle('is-under', hidden);
      };
      window.addEventListener('scroll', check, { passive: true });
      window.addEventListener('resize', check);
      fab._privacyCheck = check;
    })();

    var moreBtn = $('#showMore');
    if (moreBtn) moreBtn.addEventListener('click', function () { rowsShown += ROWS_STEP; renderMonth(); });
    var nudgeBtn = $('#backupNudge');
    if (nudgeBtn) nudgeBtn.addEventListener('click', function () { haptic(6); openSettings(); });
    $('#rowBackup').addEventListener('click', function () { haptic(6); exportBackup(); });
    $('#rowCsv').addEventListener('click', function () { haptic(6); exportCsv(); });
    $('#rowRestore').addEventListener('click', function () {
      if (pendingImport) { haptic(10); applyImport(); return; }
      var f = $('#restoreFile');
      f.value = '';
      f.click();
    });
    $('#restoreFile').addEventListener('change', function () { readImportFile(this.files && this.files[0]); });
    $('#pickCancel').addEventListener('click', closePicker);
    $('#pickSearch').addEventListener('input', function () { paintPicker($('#pickSearch').value); });

    /* أول تشغيل */
    $('#langNext').addEventListener('click', function () { gotoSetupStep(2); });
    $('#countryBack').addEventListener('click', function () { gotoSetupStep(1); });
    $('#countrySearch').addEventListener('input', function () { paintCountryList($('#countrySearch').value); });
    $('#setupStart').addEventListener('click', finishSetup);

    $('#backdrop').addEventListener('click', function () {
      if (picker) { closePicker(); return; }
      closeAllSheets();
    });

    document.addEventListener('keydown', function (ev) {
      /* التاب كيدور داخل الورقة المفتوحة، ما كيخرجش للخلف */
      if (ev.key === 'Tab' && openNodes.length) {
        var top = openNodes[openNodes.length - 1];
        var f = [].slice.call(top.querySelectorAll('button, input, select, textarea, a[href], [tabindex]:not([tabindex="-1"])'))
          .filter(function (el) { return !el.disabled && el.offsetParent !== null; });
        if (!f.length) { ev.preventDefault(); top.focus(); return; }
        var first = f[0], last = f[f.length - 1], act = document.activeElement;
        if (ev.shiftKey) {
          if (act === top || act === first || !top.contains(act)) { ev.preventDefault(); last.focus(); }
        } else if (act === last || !top.contains(act)) { ev.preventDefault(); first.focus(); }
        return;
      }
      if (ev.key === 'Escape') {
        if (picker) { closePicker(); return; }
        if (openNodes.length) { closeAllSheets(); return; }
      }
      if (!sheet || $('#sheet').hidden) return;
      if (/^[0-9]$/.test(ev.key)) { keyPress(ev.key); ev.preventDefault(); }
      else if (ev.key === ',' || ev.key === '.') { keyPress(','); ev.preventDefault(); }
      else if (ev.key === 'Backspace' && ev.target.tagName !== 'INPUT') { keyPress('del'); ev.preventDefault(); }
      else if (ev.key === 'Enter' && ev.target.tagName !== 'INPUT') { saveExpense(); }
    });

    $('#toastAction').addEventListener('click', function () {
      var cb = toastAction;
      hideToast();
      if (cb) cb();
    });

    window.addEventListener('scroll', function () {
      $('.topbar').classList.toggle('is-stuck', window.scrollY > 4);
    }, { passive: true });

    /* تاب آخر كتب فـ نفس التطبيق: نقراو النسخة الجديدة باش ما نضيعوش شي مصروف */
    window.addEventListener('storage', function (ev) {
      if (!ev || ev.key !== STORE || !ev.newValue || !data) return;
      try {
        var incoming = normalize(JSON.parse(ev.newValue));
        if (!incoming) return;
        data = incoming;
        applyLocale();
        applyChrome();
        renderAll();
        if (sheet) renderChips();
        showToast(t('syncedOtherTab'));
      } catch (e) {}
    });

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && view === 'month' && data) renderMonth();
    });
  }

  /* ---------------- الإقلاع ---------------- */
  /* اللغة اللي خاصنا نحملوها قبل أي حاجة: المخزنة، ولا لغة الهاتف، ولا الإنجليزية */
  function peekLang() {
    try {
      var raw = localStorage.getItem(STORE);
      if (raw) {
        var d = JSON.parse(raw);
        if (d && I18N.isSupported(d.lang)) return d.lang;
      }
    } catch (err) {}
    return detectLang();
  }

  function boot() {
    el = {};
    bind();
    var pre = peekLang();
    var go = function () { bootReady(); };
    if (I18N.load) { I18N.load(pre).then(go, go); } else { go(); }
  }

  function bootReady() {
    var loaded = load();
    if (!loaded) {
      startSetup();
    } else {
      data = loaded;
      applyLocale();
      applyChrome();
      $('#app').hidden = false;
      setView('month');
      setTimeout(function () {
        if (applyRecurring(false)) renderMonth();
      }, 500);
    }
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('sw.js', { scope: './', updateViaCache: 'none' }).then(function (reg) {
          if (reg && reg.update) { reg.update().catch(function () {}); }
        }).catch(function () {});
        /* إلا بدل عامل الخدمة و الصفحة مازال على النسخة القديمة، نعاودو نحملوها مرة وحدة.
           فـ أول زيارة ما كنعاودوش: العامل الجديد كياخد التحكم و الصفحة مازال خدامة مزيان،
           و إعادة التحميل كتقدر تقطع اللي كيكتب (مثلا فـ شاشة أول تشغيل). */
        var hadController = !!navigator.serviceWorker.controller;
        var reloaded = false;
        navigator.serviceWorker.addEventListener('controllerchange', function () {
          if (!hadController) { hadController = true; return; }
          if (reloaded) return;
          reloaded = true;
          location.reload();
        });
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
