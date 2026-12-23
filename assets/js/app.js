/* ============================================================
   مصاريف — منطق التطبيق
   كل المعطيات محلية (localStorage)، بلا شبكة، بلا حساب.
   ============================================================ */
(function () {
  'use strict';

  /* ---------------- ثوابت ---------------- */
  const KEY = 'masarif.data.v1';

  const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'ماي', 'يونيو', 'يوليوز', 'غشت', 'شتنبر', 'أكتوبر', 'نونبر', 'دجنبر'];
  const WEEKDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const COLORS = ['clay', 'blue', 'green', 'plum', 'gold', 'stone', 'red', 'teal'];

  const ICONS = {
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

  const DEFAULT_CATS = [
    { id: 'food', name: 'طعام', icon: 'food', color: 'clay', budget: 0 },
    { id: 'transport', name: 'نقل', icon: 'bus', color: 'blue', budget: 0 },
    { id: 'home', name: 'بيت', icon: 'home', color: 'green', budget: 0 },
    { id: 'health', name: 'صحة', icon: 'health', color: 'plum', budget: 0 },
    { id: 'edu', name: 'تعليم', icon: 'book', color: 'gold', budget: 0 },
    { id: 'other', name: 'أخرى', icon: 'dots', color: 'stone', budget: 0 }
  ];

  /* ---------------- أدوات ---------------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));

  function uid() {
    return 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function dateKey(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function todayKey() { return dateKey(new Date()); }

  function monthKeyOf(dateStr) { return String(dateStr).slice(0, 7); }

  function monthKeyOfDate(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1); }

  function parseDateKey(s) {
    const p = String(s).split('-');
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }

  /* تنسيق المبلغ: 1234.5 -> "1.234,5" */
  function fmt(n) {
    if (n == null || isNaN(n)) return '0';
    const neg = n < 0;
    let v = Math.abs(Math.round(n * 100) / 100);
    let s = String(v);
    let parts = s.split('.');
    let int = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    let dec = parts[1] ? parts[1].replace(/0+$/, '') : '';
    return (neg ? '-' : '') + int + (dec ? ',' + dec : '');
  }

  /* تنسيق نص مكتوب: "1234,5" -> "1.234,5" */
  function fmtTyped(str) {
    if (!str) return '0';
    const parts = str.split(',');
    const int = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return parts.length > 1 ? int + ',' + parts[1] : int;
  }

  function svgIcon(name) {
    const body = ICONS[name] || ICONS.dots;
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  }

  function haptic(ms) {
    try { if (navigator.vibrate) navigator.vibrate(ms || 6); } catch (e) { /* صامت */ }
  }

  /* ---------------- التخزين ---------------- */
  let saveFailed = false;

  function freshData() {
    return {
      v: 1,
      cats: DEFAULT_CATS.map(function (c) { return Object.assign({}, c); }),
      expenses: [],
      settings: { lastCat: 'food' }
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return freshData();
      const d = JSON.parse(raw);
      if (!d || !Array.isArray(d.cats) || !Array.isArray(d.expenses)) return freshData();
      if (!d.cats.length) d.cats = DEFAULT_CATS.map(function (c) { return Object.assign({}, c); });
      d.settings = d.settings || {};
      if (!d.settings.lastCat) d.settings.lastCat = d.cats[0].id;
      return d;
    } catch (e) {
      return freshData();
    }
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
      saveFailed = false;
      return true;
    } catch (e) {
      if (!saveFailed) {
        saveFailed = true;
        showToast('تعذّر الحفظ في هذا الهاتف. جرّب تخلي مساحة في التخزين.');
      }
      return false;
    }
  }

  /* ---------------- الحالة ---------------- */
  let data = load();
  let view = 'month';
  const now = new Date();
  let cursor = new Date(now.getFullYear(), now.getMonth(), 1);

  let sheet = null;
  let catSheet = null;
  let toastTimer = null;
  let toastAction = null;

  const el = {};

  function cacheEls() {
    el.monthNav = $('#monthNav');
    el.viewTitle = $('#viewTitle');
    el.monthName = $('#monthName');
    el.monthYear = $('#monthYear');
    el.prevMonth = $('#prevMonth');
    el.nextMonth = $('#nextMonth');
    el.viewMonth = $('#view-month');
    el.viewCats = $('#view-cats');
    el.monthTotal = $('#monthTotal');
    el.heroBudget = $('#heroBudget');
    el.breakdownCard = $('#breakdownCard');
    el.catList = $('#catList');
    el.entriesList = $('#entriesList');
    el.entriesTitle = $('#entriesTitle');
    el.entriesCount = $('#entriesCount');
    el.emptyState = $('#emptyState');
    el.catsSummary = $('#catsSummary');
    el.catsList = $('#catsList');
    el.tabMonth = $('#tabMonth');
    el.tabCats = $('#tabCats');
    el.backdrop = $('#backdrop');
    el.sheet = $('#sheet');
    el.sheetTitle = $('#sheetTitle');
    el.amountValue = $('#amountValue');
    el.catChips = $('#catChips');
    el.keypad = $('#keypad');
    el.detailsPanel = $('#detailsPanel');
    el.detailsToggle = $('#detailsToggle');
    el.detailsToggleText = $('#detailsToggleText');
    el.noteInput = $('#noteInput');
    el.dateInput = $('#dateInput');
    el.saveBtn = $('#saveBtn');
    el.deleteBtn = $('#deleteBtn');
    el.catSheet = $('#catSheet');
    el.catSheetTitle = $('#catSheetTitle');
    el.catName = $('#catName');
    el.catBudget = $('#catBudget');
    el.iconGrid = $('#iconGrid');
    el.colorGrid = $('#colorGrid');
    el.catSave = $('#catSave');
    el.catDelete = $('#catDelete');
    el.toast = $('#toast');
    el.toastText = $('#toastText');
    el.toastAction = $('#toastAction');
  }

  /* ---------------- حساب ---------------- */
  function catById(id) {
    return data.cats.filter(function (c) { return c.id === id; })[0] || null;
  }

  function catOf(expense) {
    return catById(expense.catId) || catById('other') || data.cats[0];
  }

  function expensesOf(mk) {
    return data.expenses
      .filter(function (e) { return monthKeyOf(e.date) === mk; })
      .sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : (b.ts || 0) - (a.ts || 0); });
  }

  function sumOf(list) {
    return list.reduce(function (s, e) { return s + (Number(e.amount) || 0); }, 0);
  }

  /* ---------------- رسم الشهر ---------------- */
  function renderMonth() {
    const mk = monthKeyOfDate(cursor);
    const list = expensesOf(mk);
    const total = sumOf(list);

    el.monthName.textContent = MONTHS[cursor.getMonth()];
    el.monthYear.textContent = String(cursor.getFullYear());

    const curMk = monthKeyOfDate(new Date());
    el.nextMonth.disabled = mk >= curMk;

    el.monthTotal.textContent = fmt(total);

    /* الميزانية العامة */
    const budgeted = data.cats.filter(function (c) { return Number(c.budget) > 0; });
    const totalBudget = budgeted.reduce(function (s, c) { return s + Number(c.budget); }, 0);
    if (totalBudget > 0) {
      const left = totalBudget - total;
      const pct = Math.min(100, (total / totalBudget) * 100);
      el.heroBudget.innerHTML =
        '<div class="budget-row"><span>من ميزانية <b>' + fmt(totalBudget) + '</b> درهم</span>' +
        '<span>' + (left >= 0
          ? 'بقى <b>' + fmt(left) + '</b>'
          : '<span class="over">تجاوزت بـ ' + fmt(-left) + '</span>') +
        '</span></div>' +
        '<div class="bar' + (left < 0 ? ' is-over' : '') + '"><i style="width:' + pct.toFixed(1) + '%"></i></div>';
    } else {
      el.heroBudget.innerHTML =
        '<div class="budget-hint"><span>بلا ميزانية محددة. حدّد ميزانية لكل فئة باش تشوف شحال بقى ليك.</span>' +
        '<button type="button" data-goto="cats">حدّد</button></div>';
    }

    /* التوزيع حسب الفئة */
    const byCat = {};
    list.forEach(function (e) {
      const id = catOf(e) ? catOf(e).id : 'other';
      byCat[id] = (byCat[id] || 0) + (Number(e.amount) || 0);
    });
    const rows = Object.keys(byCat).map(function (id) {
      const c = catById(id) || catById('other') || data.cats[0];
      return { cat: c, amount: byCat[id] };
    }).sort(function (a, b) { return b.amount - a.amount; });

    if (rows.length) {
      el.breakdownCard.hidden = false;
      el.catList.innerHTML = rows.map(function (r) {
        const share = total > 0 ? (r.amount / total) * 100 : 0;
        let leftLine = '';
        if (Number(r.cat.budget) > 0) {
          const left = Number(r.cat.budget) - r.amount;
          if (left >= 0) {
            const warn = r.amount / Number(r.cat.budget) >= 0.8;
            leftLine = '<div class="cat-left' + (warn ? ' is-warn' : '') + '">بقى <b>' + fmt(left) +
              '</b> من ' + fmt(Number(r.cat.budget)) + '</div>';
          } else {
            leftLine = '<div class="cat-left is-over">تجاوزت بـ <b>' + fmt(-left) + '</b></div>';
          }
        }
        return '<li><div class="cat-row c-' + esc(r.cat.color) + '">' +
          '<span class="cat-ico c-' + esc(r.cat.color) + '">' + svgIcon(r.cat.icon) + '</span>' +
          '<div class="cat-main">' +
            '<div class="cat-top"><span class="cat-name">' + esc(r.cat.name) + '</span>' +
            '<span class="cat-share">' + Math.round(share) + '٪</span></div>' +
            '<div class="cat-bar"><i style="width:' + Math.max(3, share).toFixed(1) + '%"></i></div>' +
            leftLine +
          '</div>' +
          '<span class="cat-amt">' + fmt(r.amount) + '</span>' +
        '</div></li>';
      }).join('');
    } else {
      el.breakdownCard.hidden = true;
      el.catList.innerHTML = '';
    }

    /* قائمة المصاريف */
    el.entriesTitle.textContent = 'المصاريف';
    el.entriesCount.textContent = list.length ? (list.length === 1 ? 'مصروف واحد' : list.length + ' مصاريف') : '';

    if (!list.length) {
      el.entriesList.innerHTML = '';
      el.emptyState.hidden = false;
      return;
    }
    el.emptyState.hidden = true;

    const groups = [];
    const map = {};
    list.forEach(function (e) {
      if (!map[e.date]) { map[e.date] = { date: e.date, items: [], total: 0 }; groups.push(map[e.date]); }
      map[e.date].items.push(e);
      map[e.date].total += Number(e.amount) || 0;
    });

    el.entriesList.innerHTML = groups.map(function (g) {
      const rowsHtml = g.items.map(function (e) {
        const c = catOf(e);
        return '<button class="entry" type="button" data-exp="' + esc(e.id) + '">' +
          '<span class="entry-ico c-' + esc(c.color) + '">' + svgIcon(c.icon) + '</span>' +
          '<span class="entry-main">' +
            '<span class="entry-name">' + esc(c.name) + '</span>' +
            (e.note ? '<span class="entry-note">' + esc(e.note) + '</span>' : '') +
          '</span>' +
          '<span class="entry-amt">' + fmt(Number(e.amount)) + '</span>' +
          '<span class="entry-edit" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4l10-10-4-4L4 16v4Z"/><path d="M13.5 6.5l4 4"/></svg></span>' +
        '</button>';
      }).join('');
      return '<div class="day-head"><span><b>' + esc(dayLabel(g.date)) + '</b></span>' +
        '<span class="day-sum">' + fmt(g.total) + ' درهم</span></div>' +
        '<div class="day-group">' + rowsHtml + '</div>';
    }).join('');
  }

  function dayLabel(dateStr) {
    const t = todayKey();
    if (dateStr === t) return 'اليوم';
    const y = new Date(); y.setDate(y.getDate() - 1);
    if (dateStr === dateKey(y)) return 'أمس';
    const d = parseDateKey(dateStr);
    return WEEKDAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()];
  }

  /* ---------------- رسم الفئات ---------------- */
  function renderCats() {
    const totalBudget = data.cats.reduce(function (s, c) { return s + (Number(c.budget) || 0); }, 0);
    el.catsSummary.innerHTML = totalBudget > 0
      ? '<span>مجموع الميزانيات</span><b>' + fmt(totalBudget) + ' درهم</b>'
      : '<span>ما عندك حتى ميزانية محددة</span><b class="none">حدّدها من هنا</b>';

    el.catsList.innerHTML = data.cats.map(function (c) {
      const n = data.expenses.filter(function (e) { return e.catId === c.id; }).length;
      const hasBudget = Number(c.budget) > 0;
      const parts = [hasBudget ? 'الميزانية ' + fmt(Number(c.budget)) + ' درهم' : 'بلا ميزانية'];
      if (n) parts.push(n === 1 ? 'مصروف واحد' : n + ' مصاريف');
      return '<li><button class="cat-edit" type="button" data-cat="' + esc(c.id) + '">' +
        '<span class="cat-ico c-' + esc(c.color) + '">' + svgIcon(c.icon) + '</span>' +
        '<span>' +
          '<span class="cat-edit-name">' + esc(c.name) + '</span>' +
          '<span class="cat-edit-sub' + (hasBudget ? '' : ' none') + '">' + esc(parts.join(' · ')) + '</span>' +
        '</span>' +
        '<span class="cat-edit-pen" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4l10-10-4-4L4 16v4Z"/><path d="M13.5 6.5l4 4"/></svg></span>' +
      '</button></li>';
    }).join('');
  }

  /* ---------------- التبديل بين الشاشتين ---------------- */
  function setView(v) {
    view = v;
    const isMonth = v === 'month';
    el.viewMonth.hidden = !isMonth;
    el.viewCats.hidden = isMonth;
    el.monthNav.hidden = !isMonth;
    el.viewTitle.hidden = isMonth;
    document.body.classList.toggle('is-cats', !isMonth);
    el.tabMonth.classList.toggle('is-active', isMonth);
    el.tabCats.classList.toggle('is-active', !isMonth);
    if (isMonth) renderMonth(); else renderCats();
    window.scrollTo(0, 0);
  }

  function renderAll() {
    if (view === 'month') renderMonth(); else renderCats();
  }

  /* ---------------- ورقة المصروف ---------------- */
  function openExpenseSheet(mode, id) {
    const editing = mode === 'edit' ? data.expenses.filter(function (e) { return e.id === id; })[0] : null;
    sheet = {
      mode: mode,
      id: id || null,
      amountStr: editing ? String(editing.amount).replace('.', ',') : '',
      catId: editing ? editing.catId : (data.settings.lastCat && catById(data.settings.lastCat) ? data.settings.lastCat : data.cats[0].id),
      note: editing ? (editing.note || '') : '',
      date: editing ? editing.date : (monthKeyOfDate(cursor) === monthKeyOfDate(new Date()) ? todayKey() : monthKeyOfDate(cursor) + '-01'),
      showDetails: false,
      confirmDelete: false
    };
    if (sheet.catId && !catById(sheet.catId)) sheet.catId = data.cats[0].id;

    el.sheetTitle.textContent = editing ? 'تعديل المصروف' : 'مصروف جديد';
    el.deleteBtn.hidden = !editing;
    el.deleteBtn.classList.remove('is-confirm');
    el.deleteBtn.textContent = 'حذف المصروف';
    el.noteInput.value = sheet.note;
    el.dateInput.value = sheet.date;
    el.dateInput.max = todayKey();

    renderChips();
    renderAmount();
    renderDetails();
    openSheet(el.sheet);
  }

  function renderChips() {
    el.catChips.innerHTML = data.cats.map(function (c) {
      return '<button class="chip c-' + esc(c.color) + (c.id === sheet.catId ? ' is-active' : '') + '" type="button" data-chip="' + esc(c.id) + '">' +
        svgIcon(c.icon) + '<span>' + esc(c.name) + '</span></button>';
    }).join('');
  }

  function amountValue() {
    if (!sheet || !sheet.amountStr) return 0;
    const v = parseFloat(sheet.amountStr.replace(',', '.'));
    return isNaN(v) ? 0 : v;
  }

  function renderAmount() {
    el.amountValue.textContent = fmtTyped(sheet.amountStr);
    el.amountValue.classList.toggle('is-zero', amountValue() <= 0);
    el.saveBtn.disabled = amountValue() <= 0;
  }

  function renderDetails() {
    el.detailsPanel.hidden = !sheet.showDetails;
    el.keypad.style.display = sheet.showDetails ? 'none' : '';
    el.detailsToggle.setAttribute('aria-expanded', sheet.showDetails ? 'true' : 'false');
    el.detailsToggleText.textContent = sheet.showDetails ? 'رجوع إلى الأرقام' : 'ملاحظة و تاريخ';
  }

  function keyPress(k) {
    let s = sheet.amountStr;
    if (k === 'del') {
      s = s.slice(0, -1);
    } else if (k === ',') {
      if (!s) s = '0,';
      else if (s.indexOf(',') === -1) s = s + ',';
    } else {
      if (s.indexOf(',') !== -1) {
        const dec = s.split(',')[1] || '';
        if (dec.length >= 2) return;
        s = s + k;
      } else {
        const digits = s.replace(/\D/g, '');
        if (digits.length >= 7) return;
        s = s === '0' ? k : s + k;
      }
    }
    sheet.amountStr = s;
    haptic(5);
    renderAmount();
  }

  function saveExpense() {
    const amount = amountValue();
    if (amount <= 0) return;
    const wasEdit = sheet.mode === 'edit';

    const dateStr = el.dateInput.value || todayKey();
    const note = el.noteInput.value.trim();
    const catId = sheet.catId;

    if (sheet.mode === 'edit') {
      const e = data.expenses.filter(function (x) { return x.id === sheet.id; })[0];
      if (e) {
        e.amount = amount;
        e.catId = catId;
        e.note = note;
        e.date = dateStr;
        e.ts = Date.now();
      }
    } else {
      data.expenses.push({ id: uid(), amount: amount, catId: catId, note: note, date: dateStr, ts: Date.now() });
    }

    data.settings.lastCat = catId;
    save();

    const mk = monthKeyOf(dateStr);
    if (mk !== monthKeyOfDate(cursor)) {
      const d = parseDateKey(dateStr);
      cursor = new Date(d.getFullYear(), d.getMonth(), 1);
    }

    closeSheets();
    setView('month');
    haptic(12);
    showToast(wasEdit ? 'تعدّل المصروف' : 'تسجّل المصروف');
  }

  function askDeleteExpense() {
    const btn = el.deleteBtn;
    if (!btn.classList.contains('is-confirm')) {
      btn.classList.add('is-confirm');
      btn.textContent = 'متأكد؟ اضغط مرة أخرى';
      clearTimeout(btn._t);
      btn._t = setTimeout(function () {
        btn.classList.remove('is-confirm');
        btn.textContent = 'حذف المصروف';
      }, 4000);
      haptic(8);
      return;
    }
    clearTimeout(btn._t);
    const idx = data.expenses.findIndex(function (x) { return x.id === sheet.id; });
    if (idx === -1) { closeSheets(); return; }
    const removed = data.expenses.splice(idx, 1)[0];
    save();
    closeSheets();
    setView('month');
    haptic(14);
    showToast('تحيد المصروف', 'تراجع', function () {
      data.expenses.splice(idx, 0, removed);
      save();
      renderAll();
      showToast('رجع المصروف');
    });
  }

  /* ---------------- ورقة الفئة ---------------- */
  function openCatSheet(mode, id) {
    const c = mode === 'edit' ? catById(id) : null;
    catSheet = {
      mode: mode,
      id: id || null,
      name: c ? c.name : '',
      budget: c && Number(c.budget) > 0 ? String(Number(c.budget)) : '',
      icon: c ? c.icon : 'bag',
      color: c ? c.color : COLORS[data.cats.length % COLORS.length],
      confirmDelete: false
    };

    el.catSheetTitle.textContent = c ? 'تعديل الفئة' : 'فئة جديدة';
    el.catName.value = catSheet.name;
    el.catBudget.value = catSheet.budget ? fmt(Number(catSheet.budget)) : '';
    el.catDelete.hidden = !c;
    el.catDelete.classList.remove('is-confirm');
    el.catDelete.textContent = 'حذف الفئة';
    el.catDelete.disabled = false;

    renderIconGrid();
    renderColorGrid();
    openSheet(el.catSheet);
    if (!c) setTimeout(function () { el.catName.focus(); }, 320);
  }

  function renderIconGrid() {
    el.iconGrid.innerHTML = Object.keys(ICONS).map(function (k) {
      return '<button class="icon-pick' + (k === catSheet.icon ? ' is-active' : '') + '" type="button" data-icon="' + k + '" aria-label="رمز">' + svgIcon(k) + '</button>';
    }).join('');
  }

  function renderColorGrid() {
    el.colorGrid.innerHTML = COLORS.map(function (c) {
      return '<button class="color-pick c-' + c + (c === catSheet.color ? ' is-active' : '') + '" type="button" data-color="' + c + '" aria-label="لون"></button>';
    }).join('');
  }

  function saveCat() {
    const name = el.catName.value.trim();
    if (!name) {
      el.catName.focus();
      showToast('عطي اسم للفئة');
      return;
    }
    const budgetRaw = el.catBudget.value.replace(/\D/g, '');
    const budget = budgetRaw ? Number(budgetRaw) : 0;
    const wasEdit = catSheet.mode === 'edit';

    if (catSheet.mode === 'edit') {
      const c = catById(catSheet.id);
      if (c) {
        c.name = name;
        c.budget = budget;
        c.icon = catSheet.icon;
        c.color = catSheet.color;
      }
    } else {
      data.cats.push({ id: uid(), name: name, icon: catSheet.icon, color: catSheet.color, budget: budget });
    }
    save();
    closeSheets();
    renderCats();
    haptic(12);
    showToast(wasEdit ? 'تعدّلت الفئة' : 'تزادت الفئة');
  }

  function askDeleteCat() {
    const btn = el.catDelete;
    const id = catSheet.id;

    if (id === 'other') {
      showToast('فئة «أخرى» كتبقى دايماً');
      return;
    }
    const affected = data.expenses.filter(function (e) { return e.catId === id; });

    if (!btn.classList.contains('is-confirm')) {
      btn.classList.add('is-confirm');
      btn.textContent = affected.length
        ? 'متأكد؟ ' + affected.length + ' مصروف يتحولو لـ«أخرى»'
        : 'متأكد؟ اضغط مرة أخرى';
      clearTimeout(btn._t);
      btn._t = setTimeout(function () {
        btn.classList.remove('is-confirm');
        btn.textContent = 'حذف الفئة';
      }, 4000);
      haptic(8);
      return;
    }

    clearTimeout(btn._t);
    const idx = data.cats.findIndex(function (c) { return c.id === id; });
    if (idx === -1) { closeSheets(); return; }
    const removedCat = data.cats.splice(idx, 1)[0];
    const movedIds = affected.map(function (e) { return e.id; });
    data.expenses.forEach(function (e) { if (e.catId === id) e.catId = 'other'; });
    if (data.settings.lastCat === id) data.settings.lastCat = 'other';
    save();
    closeSheets();
    renderCats();
    haptic(14);
    showToast(
      movedIds.length ? 'تحيدت الفئة، و ' + movedIds.length + ' مصروف تحولو لـ«أخرى»' : 'تحيدت الفئة',
      'تراجع',
      function () {
        data.cats.splice(idx, 0, removedCat);
        data.expenses.forEach(function (e) { if (movedIds.indexOf(e.id) !== -1) e.catId = removedCat.id; });
        save();
        renderAll();
        showToast('رجعت الفئة');
      }
    );
  }

  /* ---------------- الأوراق: فتح و إغلاق ---------------- */
  function openSheet(node) {
    hideToast();
    node.hidden = false;
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(function () {
      node.classList.add('is-open');
      el.backdrop.classList.add('is-open');
    });
  }

  function closeSheets() {
    const open = [el.sheet, el.catSheet].filter(function (n) { return n && !n.hidden; });
    el.backdrop.classList.remove('is-open');
    open.forEach(function (n) { n.classList.remove('is-open'); });
    document.body.style.overflow = '';
    setTimeout(function () {
      open.forEach(function (n) { if (!n.classList.contains('is-open')) n.hidden = true; });
    }, 320);
    sheet = null;
    catSheet = null;
  }

  /* ---------------- التنبيه ---------------- */
  function showToast(text, actionLabel, cb) {
    el.toastText.textContent = text;
    if (actionLabel) {
      el.toastAction.hidden = false;
      el.toastAction.textContent = actionLabel;
      toastAction = cb || null;
    } else {
      el.toastAction.hidden = true;
      toastAction = null;
    }
    el.toast.hidden = false;
    requestAnimationFrame(function () { el.toast.classList.add('is-open'); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, actionLabel ? 6000 : 2600);
  }

  function hideToast() {
    el.toast.classList.remove('is-open');
    toastAction = null;
    clearTimeout(toastTimer);
    setTimeout(function () { if (!el.toast.classList.contains('is-open')) el.toast.hidden = true; }, 220);
  }

  /* ---------------- الأحداث ---------------- */
  function bind() {
    /* الشهر */
    el.prevMonth.addEventListener('click', function () {
      cursor = new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1);
      renderMonth();
    });
    el.nextMonth.addEventListener('click', function () {
      const curMk = monthKeyOfDate(new Date());
      if (monthKeyOfDate(cursor) >= curMk) return;
      cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
      renderMonth();
    });

    el.tabMonth.addEventListener('click', function () { setView('month'); });
    el.tabCats.addEventListener('click', function () { setView('cats'); });

    $('#fabAdd').addEventListener('click', function () { haptic(8); openExpenseSheet('new'); });
    $('#emptyAdd').addEventListener('click', function () { haptic(8); openExpenseSheet('new'); });
    $('#addCat').addEventListener('click', function () { haptic(8); openCatSheet('new'); });

    document.addEventListener('click', function (ev) {
      const goto = ev.target.closest('[data-goto]');
      if (goto) { setView('cats'); return; }

      const exp = ev.target.closest('[data-exp]');
      if (exp) { openExpenseSheet('edit', exp.getAttribute('data-exp')); return; }

      const cat = ev.target.closest('[data-cat]');
      if (cat) { openCatSheet('edit', cat.getAttribute('data-cat')); return; }

      const chip = ev.target.closest('[data-chip]');
      if (chip && sheet) {
        sheet.catId = chip.getAttribute('data-chip');
        haptic(6);
        renderChips();
        return;
      }

      const key = ev.target.closest('[data-key]');
      if (key && sheet) { keyPress(key.getAttribute('data-key')); return; }

      const icon = ev.target.closest('[data-icon]');
      if (icon && catSheet) {
        catSheet.icon = icon.getAttribute('data-icon');
        renderIconGrid();
        return;
      }

      const color = ev.target.closest('[data-color]');
      if (color && catSheet) {
        catSheet.color = color.getAttribute('data-color');
        renderColorGrid();
        return;
      }
    });

    /* ورقة المصروف */
    $('#sheetCancel').addEventListener('click', closeSheets);
    el.saveBtn.addEventListener('click', saveExpense);
    el.deleteBtn.addEventListener('click', askDeleteExpense);

    el.detailsToggle.addEventListener('click', function () {
      if (!sheet) return;
      sheet.showDetails = !sheet.showDetails;
      if (sheet.showDetails) { sheet.note = el.noteInput.value; }
      renderDetails();
    });

    el.noteInput.addEventListener('input', function () {
      if (sheet) sheet.note = el.noteInput.value;
    });
    el.dateInput.addEventListener('change', function () {
      if (sheet) sheet.date = el.dateInput.value;
    });

    /* ورقة الفئة */
    $('#catCancel').addEventListener('click', closeSheets);
    el.catSave.addEventListener('click', saveCat);
    el.catDelete.addEventListener('click', askDeleteCat);
    el.catBudget.addEventListener('blur', function () {
      const digits = el.catBudget.value.replace(/\D/g, '');
      el.catBudget.value = digits ? fmt(Number(digits)) : '';
    });

    el.backdrop.addEventListener('click', closeSheets);

    /* لوحة المفاتيح الفيزيائية (للحاسوب) */
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') { if (!el.sheet.hidden || !el.catSheet.hidden) closeSheets(); return; }
      if (!sheet || el.sheet.hidden) return;
      if (/^[0-9]$/.test(ev.key)) { keyPress(ev.key); ev.preventDefault(); }
      else if (ev.key === ',' || ev.key === '.') { keyPress(','); ev.preventDefault(); }
      else if (ev.key === 'Backspace' && ev.target.tagName !== 'INPUT') { keyPress('del'); ev.preventDefault(); }
      else if (ev.key === 'Enter' && ev.target.tagName !== 'INPUT') { saveExpense(); }
    });

    el.toastAction.addEventListener('click', function () {
      const cb = toastAction;
      hideToast();
      if (cb) cb();
    });

    /* ظل الشريط العلوي عند التمرير */
    const topbar = $('.topbar');
    window.addEventListener('scroll', function () {
      topbar.classList.toggle('is-stuck', window.scrollY > 4);
    }, { passive: true });

    /* تحديث "اليوم" عند الرجوع للتطبيق */
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && view === 'month') renderMonth();
    });
  }

  /* ---------------- الإقلاع ---------------- */
  function boot() {
    cacheEls();
    bind();
    setView('month');

    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('sw.js').catch(function () { /* بلا خدمة أوفلاين */ });
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
