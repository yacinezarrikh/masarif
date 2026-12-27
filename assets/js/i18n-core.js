/* ============================================================
   مصاريف / Masarif — لغات، بلدان، عملات
   ============================================================ */
var I18N = (function () {
  'use strict';

  /* اللغات: c = code, n = native name, d = direction */
  var LANGS = [
    { c: 'ar', n: 'العربية', d: 'rtl' },
    { c: 'fr', n: 'Français', d: 'ltr' },
    { c: 'en', n: 'English', d: 'ltr' },
    { c: 'es', n: 'Español', d: 'ltr' },
    { c: 'de', n: 'Deutsch', d: 'ltr' },
    { c: 'it', n: 'Italiano', d: 'ltr' },
    { c: 'pt', n: 'Português', d: 'ltr' },
    { c: 'nl', n: 'Nederlands', d: 'ltr' },
    { c: 'tr', n: 'Türkçe', d: 'ltr' },
    { c: 'ru', n: 'Русский', d: 'ltr' },
    { c: 'fa', n: 'فارسی', d: 'rtl' },
    { c: 'ur', n: 'اردو', d: 'rtl' },
    { c: 'hi', n: 'हिन्दी', d: 'ltr' },
    { c: 'bn', n: 'বাংলা', d: 'ltr' },
    { c: 'id', n: 'Bahasa Indonesia', d: 'ltr' },
    { c: 'vi', n: 'Tiếng Việt', d: 'ltr' },
    { c: 'zh', n: '中文', d: 'ltr' },
    { c: 'ja', n: '日本語', d: 'ltr' },
    { c: 'ko', n: '한국어', d: 'ltr' }
  ];

  /* بلد : عملة */
  var CURR = {
    AF: 'AFN', AL: 'ALL', DZ: 'DZD', AD: 'EUR', AO: 'AOA', AR: 'ARS', AM: 'AMD', AU: 'AUD', AT: 'EUR', AZ: 'AZN',
    BS: 'BSD', BH: 'BHD', BD: 'BDT', BB: 'BBD', BY: 'BYN', BE: 'EUR', BZ: 'BZD', BJ: 'XOF', BT: 'BTN', BO: 'BOB',
    BA: 'BAM', BW: 'BWP', BR: 'BRL', BN: 'BND', BG: 'BGN', BF: 'XOF', BI: 'BIF', KH: 'KHR', CM: 'XAF', CA: 'CAD',
    CV: 'CVE', CF: 'XAF', TD: 'XAF', CL: 'CLP', CN: 'CNY', CO: 'COP', KM: 'KMF', CG: 'XAF', CD: 'CDF', CR: 'CRC',
    CI: 'XOF', HR: 'EUR', CU: 'CUP', CY: 'EUR', CZ: 'CZK', DK: 'DKK', DJ: 'DJF', DM: 'XCD', DO: 'DOP', EC: 'USD',
    EG: 'EGP', SV: 'USD', GQ: 'XAF', ER: 'ERN', EE: 'EUR', SZ: 'SZL', ET: 'ETB', FJ: 'FJD', FI: 'EUR', FR: 'EUR',
    GA: 'XAF', GM: 'GMD', GE: 'GEL', DE: 'EUR', GH: 'GHS', GR: 'EUR', GD: 'XCD', GT: 'GTQ', GN: 'GNF', GW: 'XOF',
    GY: 'GYD', HT: 'HTG', HN: 'HNL', HK: 'HKD', HU: 'HUF', IS: 'ISK', IN: 'INR', ID: 'IDR', IR: 'IRR', IQ: 'IQD',
    IE: 'EUR', IL: 'ILS', IT: 'EUR', JM: 'JMD', JP: 'JPY', JO: 'JOD', KZ: 'KZT', KE: 'KES', KI: 'AUD', KW: 'KWD',
    KG: 'KGS', LA: 'LAK', LV: 'EUR', LB: 'LBP', LS: 'LSL', LR: 'LRD', LY: 'LYD', LI: 'CHF', LT: 'EUR', LU: 'EUR',
    MO: 'MOP', MG: 'MGA', MW: 'MWK', MY: 'MYR', MV: 'MVR', ML: 'XOF', MT: 'EUR', MH: 'USD', MR: 'MRU', MU: 'MUR',
    MX: 'MXN', FM: 'USD', MD: 'MDL', MC: 'EUR', MN: 'MNT', ME: 'EUR', MA: 'MAD', MZ: 'MZN', MM: 'MMK', NA: 'NAD',
    NR: 'AUD', NP: 'NPR', NL: 'EUR', NZ: 'NZD', NI: 'NIO', NE: 'XOF', NG: 'NGN', KP: 'KPW', MK: 'MKD', NO: 'NOK',
    OM: 'OMR', PK: 'PKR', PW: 'USD', PA: 'PAB', PG: 'PGK', PY: 'PYG', PE: 'PEN', PH: 'PHP', PL: 'PLN', PT: 'EUR',
    PR: 'USD', QA: 'QAR', RO: 'RON', RU: 'RUB', RW: 'RWF', KN: 'XCD', LC: 'XCD', VC: 'XCD', WS: 'WST', SM: 'EUR',
    ST: 'STN', SA: 'SAR', SN: 'XOF', RS: 'RSD', SC: 'SCR', SL: 'SLE', SG: 'SGD', SK: 'EUR', SI: 'EUR', SB: 'SBD',
    SO: 'SOS', ZA: 'ZAR', KR: 'KRW', SS: 'SSP', ES: 'EUR', LK: 'LKR', SD: 'SDG', SR: 'SRD', SE: 'SEK', CH: 'CHF',
    SY: 'SYP', TW: 'TWD', TJ: 'TJS', TZ: 'TZS', TH: 'THB', TL: 'USD', TG: 'XOF', TO: 'TOP', TT: 'TTD', TN: 'TND',
    TR: 'TRY', TM: 'TMT', TV: 'AUD', UG: 'UGX', UA: 'UAH', AE: 'AED', GB: 'GBP', US: 'USD', UY: 'UYU', UZ: 'UZS',
    VU: 'VUV', VA: 'EUR', VE: 'VES', VN: 'VND', YE: 'YER', ZM: 'ZMW', ZW: 'ZWL', PS: 'ILS', XK: 'EUR', EH: 'MAD'
  };

  /* منطقة زمنية → بلد، للتخمين الأولي */
  var TZ = {
    'Africa/Casablanca': 'MA', 'Africa/El_Aaiun': 'EH', 'Africa/Algiers': 'DZ', 'Africa/Tunis': 'TN', 'Africa/Cairo': 'EG',
    'Africa/Tripoli': 'LY', 'Africa/Nouakchott': 'MR', 'Africa/Dakar': 'SN', 'Africa/Abidjan': 'CI', 'Africa/Lagos': 'NG',
    'Africa/Nairobi': 'KE', 'Africa/Addis_Ababa': 'ET', 'Africa/Johannesburg': 'ZA', 'Africa/Accra': 'GH', 'Africa/Khartoum': 'SD',
    'Africa/Douala': 'CM', 'Africa/Kinshasa': 'CD', 'Africa/Dar_es_Salaam': 'TZ', 'Africa/Kampala': 'UG',
    'Europe/Paris': 'FR', 'Europe/Monaco': 'MC', 'Europe/Brussels': 'BE', 'Europe/Amsterdam': 'NL', 'Europe/Luxembourg': 'LU',
    'Europe/Berlin': 'DE', 'Europe/Vienna': 'AT', 'Europe/Zurich': 'CH', 'Europe/Rome': 'IT', 'Europe/Madrid': 'ES',
    'Europe/Lisbon': 'PT', 'Europe/London': 'GB', 'Europe/Dublin': 'IE', 'Europe/Stockholm': 'SE', 'Europe/Oslo': 'NO',
    'Europe/Copenhagen': 'DK', 'Europe/Helsinki': 'FI', 'Europe/Warsaw': 'PL', 'Europe/Prague': 'CZ', 'Europe/Budapest': 'HU',
    'Europe/Bucharest': 'RO', 'Europe/Sofia': 'BG', 'Europe/Athens': 'GR', 'Europe/Istanbul': 'TR', 'Europe/Kiev': 'UA',
    'Europe/Kyiv': 'UA', 'Europe/Moscow': 'RU', 'Europe/Belgrade': 'RS', 'Europe/Zagreb': 'HR', 'Europe/Bratislava': 'SK',
    'Europe/Ljubljana': 'SI', 'Europe/Tallinn': 'EE', 'Europe/Riga': 'LV', 'Europe/Vilnius': 'LT',
    'Asia/Riyadh': 'SA', 'Asia/Dubai': 'AE', 'Asia/Qatar': 'QA', 'Asia/Kuwait': 'KW', 'Asia/Bahrain': 'BH', 'Asia/Muscat': 'OM',
    'Asia/Amman': 'JO', 'Asia/Beirut': 'LB', 'Asia/Damascus': 'SY', 'Asia/Baghdad': 'IQ', 'Asia/Tehran': 'IR',
    'Asia/Jerusalem': 'IL', 'Asia/Gaza': 'PS', 'Asia/Karachi': 'PK', 'Asia/Kolkata': 'IN', 'Asia/Calcutta': 'IN',
    'Asia/Dhaka': 'BD', 'Asia/Colombo': 'LK', 'Asia/Kathmandu': 'NP', 'Asia/Jakarta': 'ID', 'Asia/Makassar': 'ID',
    'Asia/Kuala_Lumpur': 'MY', 'Asia/Singapore': 'SG', 'Asia/Manila': 'PH', 'Asia/Bangkok': 'TH', 'Asia/Ho_Chi_Minh': 'VN',
    'Asia/Shanghai': 'CN', 'Asia/Hong_Kong': 'HK', 'Asia/Taipei': 'TW', 'Asia/Tokyo': 'JP', 'Asia/Seoul': 'KR',
    'Asia/Tashkent': 'UZ', 'Asia/Almaty': 'KZ', 'Asia/Baku': 'AZ', 'Asia/Tbilisi': 'GE', 'Asia/Yerevan': 'AM',
    'America/New_York': 'US', 'America/Chicago': 'US', 'America/Denver': 'US', 'America/Los_Angeles': 'US',
    'America/Phoenix': 'US', 'America/Anchorage': 'US', 'America/Toronto': 'CA', 'America/Vancouver': 'CA',
    'America/Montreal': 'CA', 'America/Mexico_City': 'MX', 'America/Bogota': 'CO', 'America/Lima': 'PE',
    'America/Santiago': 'CL', 'America/Argentina/Buenos_Aires': 'AR', 'America/Sao_Paulo': 'BR', 'America/Caracas': 'VE',
    'America/Panama': 'PA', 'America/Guatemala': 'GT', 'America/Havana': 'CU', 'America/Santo_Domingo': 'DO',
    'Pacific/Auckland': 'NZ', 'Australia/Sydney': 'AU', 'Australia/Melbourne': 'AU', 'Australia/Brisbane': 'AU',
    'Australia/Perth': 'AU', 'Australia/Adelaide': 'AU', 'Pacific/Fiji': 'FJ', 'UTC': 'US'
  };

  var S = {};

  function dirOf(code) {
    for (var i = 0; i < LANGS.length; i++) if (LANGS[i].c === code) return LANGS[i].d;
    return 'ltr';
  }

  function isSupported(code) {
    if (!code) return false;
    var base = String(code).split('-')[0].toLowerCase();
    for (var i = 0; i < LANGS.length; i++) if (LANGS[i].c === base) return true;
    return false;
  }

  /* كل لغة فملف بوحدها: كنحملو غير اللغة اللي كيستعمل المستخدم */
  var pending = {};
  function load(lang) {
    lang = String(lang || '').split('-')[0].toLowerCase();
    if (!isSupported(lang)) lang = 'en';
    if (S[lang]) return Promise.resolve(lang);
    if (pending[lang]) return pending[lang];
    pending[lang] = new Promise(function (resolve) {
      var s = document.createElement('script');
      s.src = 'assets/js/i18n/' + lang + '.js';
      s.onload = function () { resolve(S[lang] ? lang : 'en'); };
      s.onerror = function () {
        /* إلا طاح الملف: كنرجعو للعربية، و التطبيق كيبقى خدام */
        if (lang === 'ar') { resolve('ar'); return; }
        load('ar').then(resolve);
      };
      document.head.appendChild(s);
    });
    return pending[lang];
  }

  return { LANGS: LANGS, CURR: CURR, TZ: TZ, S: S, dirOf: dirOf, isSupported: isSupported, load: load };
})();
