/* مَلَفّي — النواة: الحالة، الواجهة، التنقل */

var App = (function () {
  var state = {
    theme: 'dark',
    recents: [],
    favs: [],
    screen: 'home',
    query: '',
    libPath: '',
    current: null,
    pendingPick: null
  };

  var ICONS = {
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/></svg>',
    more: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11l8-7 8 7v9a1 1 0 01-1 1h-5v-6H10v6H5a1 1 0 01-1-1z"/></svg>',
    folder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2z"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 18l-5.9 3 1.2-6.5L2.5 9.9 9.1 9z"/></svg>',
    starFill: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 18l-5.9 3 1.2-6.5L2.5 9.9 9.1 9z"/></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.9l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.9-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.9.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.9 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.9l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.9.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.9-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.9V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    pdf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h1.5a1.5 1.5 0 010 3H9v-3zm0 3v2"/></svg>',
    doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z"/><path d="M14 3v5h5"/><path d="M9 12h6M9 16h4"/></svg>',
    xls: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="M4 10h16M10 4v16"/></svg>',
    img: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="M4 18l5-5 4 4 3-3 4 4"/></svg>',
    txt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 6h14M5 10h14M5 14h9M5 18h6"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4m0 0L8 8m4-4l4 4"/><path d="M4 14v5a2 2 0 002 2h12a2 2 0 002-2v-5"/></svg>',
    bookmark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M6 4h12v17l-6-4.5L6 21z"/></svg>',
    pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l4-1 10-10a2.1 2.1 0 00-3-3L5 16z"/></svg>',
    highlighter: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 16l4-4 7 7-4 4H4z"/><path d="M13 8l3-3 4 4-3 3z"/></svg>',
    note: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M5 4h14v11l-5 5H5z"/><path d="M14 20v-5h5"/></svg>',
    grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/></svg>',
    minus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 12h14"/></svg>',
    save: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M5 4h11l3 3v13H5z"/><path d="M8 4v6h7V4M8 20v-5h8v5"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13"/></svg>',
    rotate: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1114 5.3"/><path d="M18 21v-5h-5"/></svg>',
    merge: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v6a4 4 0 004 4h6"/><path d="M14 11l3 3-3 3"/><path d="M7 20v-4"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><rect x="5" y="10" width="14" height="10" rx="2.5"/><path d="M8 10V7a4 4 0 018 0v3"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    find: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-3.5-3.5"/></svg>',
    open: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M4 7a2 2 0 012-2h4l2 2h6a2 2 0 012 2v2H4z"/><path d="M4 11h16l-2 8H6z"/></svg>',
    word: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z"/><path d="M14 3v5h5"/><path d="M8.5 12l1.3 5 1.7-3.6L13.2 17l1.3-5"/></svg>',
    sign: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17c3 0 3-8 6-8s2 6 5 6 3-4 5-4"/><path d="M4 21h16"/></svg>',
    form: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M8 8h8M8 12h8M8 16h4"/></svg>',
    logo: '<svg viewBox="0 0 24 24" fill="none" stroke="#0A0B10" stroke-width="1.9" stroke-linejoin="round"><path d="M4 7a2.5 2.5 0 012.5-2.5h3.2l1.8 2h6A2.5 2.5 0 0120 9v8.5A2.5 2.5 0 0117.5 20h-11A2.5 2.5 0 014 17.5z"/><path d="M8.5 13.5h7"/></svg>'
  };

  function ico(n) { return ICONS[n] || ''; }

  function $(sel) { return document.querySelector(sel); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function load() {
    try {
      state.recents = JSON.parse(localStorage.getItem('malaffi.recents') || '[]');
      state.favs = JSON.parse(localStorage.getItem('malaffi.favs') || '[]');
      state.theme = localStorage.getItem('malaffi.theme') || 'dark';
    } catch (e) { }
  }
  function save() {
    try {
      localStorage.setItem('malaffi.recents', JSON.stringify(state.recents.slice(0, 60)));
      localStorage.setItem('malaffi.favs', JSON.stringify(state.favs));
      localStorage.setItem('malaffi.theme', state.theme);
    } catch (e) { }
  }

  function applyTheme() {
    document.body.className = 'theme-' + state.theme;
    var meta = document.querySelector('meta[name=theme-color]');
    if (meta) meta.setAttribute('content', state.theme === 'dark' ? '#07080A' : '#EEF1FB');
    try { Native.setTheme(state.theme); } catch (e) { }
  }

  function kindOf(mime, name) {
    var m = (mime || '').toLowerCase();
    var n = (name || '').toLowerCase();
    if (m.indexOf('pdf') >= 0 || /\.pdf$/.test(n)) return 'pdf';
    if (m.indexOf('word') >= 0 || /\.docx?$/.test(n)) return 'doc';
    if (m.indexOf('sheet') >= 0 || m.indexOf('excel') >= 0 || /\.(xlsx?|csv)$/.test(n)) return 'xls';
    if (m.indexOf('image') >= 0 || /\.(png|jpe?g|gif|webp|bmp|heic)$/.test(n)) return 'img';
    return 'txt';
  }

  function sizeText(bytes) {
    if (!bytes) return '';
    if (bytes < 1024) return bytes + ' بايت';
    if (bytes < 1024 * 1024) return Math.round(bytes / 1024) + ' كيلو';
    return (bytes / (1024 * 1024)).toFixed(1) + ' ميجا';
  }

  function timeText(ts) {
    if (!ts) return '';
    var d = new Date(ts);
    var h = d.getHours(), m = d.getMinutes();
    var ap = h < 12 ? 'ص' : 'م';
    var hh = h % 12; if (hh === 0) hh = 12;
    var mm = m < 10 ? '0' + m : m;
    var months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    var today = new Date();
    if (d.toDateString() === today.toDateString()) return hh + ':' + mm + ' ' + ap;
    return d.getDate() + ' ' + months[d.getMonth()] + ' • ' + hh + ':' + mm + ' ' + ap;
  }

  function fileRow(f, opts) {
    var k = kindOf(f.mime, f.name);
    var meta = [k === 'pdf' ? 'PDF' : k === 'doc' ? 'DOCX' : k === 'xls' ? 'XLSX' : k === 'img' ? 'صورة' : 'نص'];
    if (f.size) meta.push(sizeText(f.size));
    if (f.at) meta.push(timeText(f.at));
    return '<div class="row" onclick="App.openRecent(' + (opts && opts.idx != null ? opts.idx : -1) + ',\'' + (opts && opts.list ? opts.list : 'recents') + '\')">' +
      '<div class="tile ' + k + '">' + ico(k === 'doc' ? 'doc' : k) + '</div>' +
      '<div class="row-body"><div class="row-name">' + esc(f.name) + '</div><div class="row-meta">' + meta.join(' • ') + '</div></div>' +
      '<div class="row-more" onclick="event.stopPropagation();App.fileMenu(\'' + (opts && opts.list ? opts.list : 'recents') + '\',' + (opts && opts.idx != null ? opts.idx : -1) + ')">' + ico('more') + '</div>' +
      '</div>';
  }

  function navBar(active) {
    return '<div class="bottomnav">' +
      '<div class="nav-item ' + (active === 'home' ? 'on' : '') + '" onclick="App.go(\'home\')">' + ico('home') + '<span>الرئيسية</span></div>' +
      '<div class="nav-item ' + (active === 'files' ? 'on' : '') + '" onclick="App.go(\'files\')">' + ico('folder') + '<span>الملفات</span></div>' +
      '<div class="fab" onclick="App.newSheet()">' + ico('plus') + '</div>' +
      '<div class="nav-item ' + (active === 'favs' ? 'on' : '') + '" onclick="App.go(\'favs\')">' + ico('star') + '<span>المفضلة</span></div>' +
      '<div class="nav-item ' + (active === 'settings' ? 'on' : '') + '" onclick="App.go(\'settings\')">' + ico('sun') + '<span>الإعدادات</span></div>' +
      '</div>';
  }

  function header() {
    return '<div class="topbar">' +
      '<div class="brand">' +
      '<div class="logo">' + ico('logo') + '</div>' +
      '<div class="brand-text"><div class="brand-name">مَلَفّي</div><div class="brand-sub">مكتبتك في جيبك</div></div>' +
      '</div>' +
      '<div class="head-actions">' +
      '<div class="icon-btn" onclick="App.focusSearch()">' + ico('search') + '</div>' +
      '<div class="icon-btn" onclick="App.mainMenu()">' + ico('more') + '</div>' +
      '</div>' +
      '</div>';
  }

  function searchBar() {
    return '<div class="searchwrap"><div class="searchbar">' +
      '<div class="sb-ico">' + ico('search') + '</div>' +
      '<input id="q" placeholder="ابحث باسم الملف أو النص جوه الملف..." oninput="App.onSearch(this.value)">' +
      '<div class="mic">' + ico('mic') + '</div>' +
      '</div></div>';
  }

  function renderHome() {
    var q = state.query.trim();
    var list = state.recents;
    if (q) {
      list = list.filter(function (f) { return (f.name || '').toLowerCase().indexOf(q.toLowerCase()) >= 0; });
    }
    var favsHtml = '';
    if (state.favs.length) {
      favsHtml = '<div class="section-head"><div class="section-link" onclick="App.go(\'favs\')">الكل ‹</div><div class="section-title">المفضلة</div></div>' +
        '<div class="favs">' + state.favs.slice(0, 8).map(function (f, i) {
          var k = kindOf(f.mime, f.name);
          return '<div class="fav-card' + (i === 0 ? ' sel' : '') + '" onclick="App.openFav(' + i + ')">' +
            '<div class="tile ' + k + '">' + ico(k) + '</div>' +
            '<div class="fav-name">' + esc(f.name) + '</div>' +
            '<div class="fav-meta">' + (f.size ? sizeText(f.size) + ' • ' : '') + (k === 'pdf' ? 'PDF' : k === 'doc' ? 'DOCX' : k === 'xls' ? 'XLSX' : k === 'img' ? 'صورة' : 'نص') + '</div>' +
            '</div>';
        }).join('') + '</div>';
    }
    var rows = list.length ? list.map(function (f, i) { return fileRow(f, { idx: i, list: 'recents' }); }).join('')
      : '<div class="empty"><b>مفيش ملفات لسه</b>دوس الزرار الأخضر وافتح أول ملف عندك.<br>كل الصيغ بتتفتح: PDF وWord وExcel والصور والنصوص.</div>';

    return '<div class="screen">' + header() + searchBar() +
      '<div class="scroll">' + favsHtml +
      '<div class="section-head"><div class="section-link">ترتيب ⌄</div><div class="section-title">آخر الملفات</div></div>' +
      '<div class="rows">' + rows + '</div>' +
      '</div>' + navBar('home') + '</div>';
  }

  function renderFiles() {
    var all = [];
    try { all = JSON.parse(Native.listLibrary() || '[]'); } catch (e) { all = []; }
    var prefix = state.libPath ? state.libPath + '/' : '';
    var folders = {}, files = [];
    all.forEach(function (f) {
      if (state.libPath && f.path.indexOf(prefix) !== 0) return;
      var rest = state.libPath ? f.path.substring(prefix.length) : f.path;
      if (rest.indexOf('/') > 0) {
        var dir = rest.substring(0, rest.indexOf('/'));
        folders[dir] = (folders[dir] || 0) + 1;
      } else {
        files.push(f);
      }
    });
    var html = Object.keys(folders).map(function (d) {
      return '<div class="row" onclick="App.openFolder(\'' + esc(d) + '\')">' +
        '<div class="tile doc">' + ico('folder') + '</div>' +
        '<div class="row-body"><div class="row-name">' + esc(d) + '</div><div class="row-meta">' + folders[d] + ' ملف</div></div>' +
        '</div>';
    }).join('');
    html += files.map(function (f, i) {
      var k = kindOf(f.mime, f.name);
      return '<div class="row" onclick="App.openLib(' + i + ')">' +
        '<div class="tile ' + k + '">' + ico(k) + '</div>' +
        '<div class="row-body"><div class="row-name">' + esc(f.name) + '</div><div class="row-meta">' + sizeText(f.size) + ' • ' + timeText(f.modified) + '</div></div>' +
        '<div class="row-more" onclick="event.stopPropagation();App.libMenu(' + i + ')">' + ico('more') + '</div>' +
        '</div>';
    }).join('');
    if (!html) html = '<div class="empty"><b>المكتبة فاضية</b>الملفات اللي تعملها أو تعدلها في التطبيق بتتحفظ هنا.</div>';

    return '<div class="screen">' +
      '<div class="topbar"><div class="brand"><div class="logo">' + ico('folder') + '</div><div class="brand-text"><div class="brand-name">الملفات</div><div class="brand-sub">' +
      (state.libPath ? esc(state.libPath) : 'مكتبة التطبيق') + '</div></div></div>' +
      '<div class="head-actions">' +
      '<div class="icon-btn" onclick="App.pickToLibrary()">' + ico('open') + '</div>' +
      '<div class="icon-btn" onclick="App.newFolder()">' + ico('plus') + '</div>' +
      '</div></div>' +
      '<div class="scroll" style="padding-top:8px">' +
      (state.libPath ? '<div class="pill-row"><div class="pill" onclick="App.upFolder()">‹ رجوع</div></div>' : '') +
      '<div class="rows">' + html + '</div></div>' + navBar('files') + '</div>';
  }

  function renderFavs() {
    var rows = state.favs.length ? state.favs.map(function (f, i) { return fileRow(f, { idx: i, list: 'favs' }); }).join('')
      : '<div class="empty"><b>مفيش مفضلة</b>من قائمة أي ملف اختار «ضيف للمفضلة» وهتلاقيه هنا.</div>';
    return '<div class="screen">' +
      '<div class="topbar"><div class="brand"><div class="logo">' + ico('star') + '</div><div class="brand-text"><div class="brand-name">المفضلة</div><div class="brand-sub">الملفات اللي بترجع لها كتير</div></div></div>' +
      '<div class="head-actions"><div class="icon-btn" onclick="App.go(\'home\')">' + ico('home') + '</div></div></div>' +
      '<div class="scroll" style="padding-top:10px"><div class="rows">' + rows + '</div></div>' + navBar('favs') + '</div>';
  }

  function renderSettings() {
    var dark = state.theme === 'dark';
    return '<div class="screen">' +
      '<div class="topbar"><div class="brand"><div class="logo">' + ico('settings') + '</div><div class="brand-text"><div class="brand-name">الإعدادات</div><div class="brand-sub">مَلَّفي 1.0.0</div></div></div><div class="head-actions"></div></div>' +
      '<div class="scroll" style="padding-top:12px">' +
      '<div class="set-card">' +
      '<div class="set-row" onclick="App.toggleTheme()"><div class="switch ' + (dark ? 'on' : '') + '"><i></i></div>' +
      '<div class="set-body"><div class="set-name">المود الليلي</div><div class="set-sub">أسود وأخضر ليموني، أو لايت أزرق وبنفسجي</div></div>' +
      '<div class="si">' + ico(dark ? 'moon' : 'sun') + '</div></div>' +
      '<div class="set-row" onclick="App.pickFile()"><div class="si">' + ico('open') + '</div>' +
      '<div class="set-body"><div class="set-name">افتح ملف من الجهاز</div><div class="set-sub">PDF · Word · Excel · صور · نصوص</div></div></div>' +
      '<div class="set-row" onclick="App.startMerge()"><div class="si">' + ico('merge') + '</div>' +
      '<div class="set-body"><div class="set-name">دمج ملفات PDF</div><div class="set-sub">اختار ملفين أو أكتر واطلع ملف واحد</div></div></div>' +
      '<div class="set-row" onclick="App.newDoc()"><div class="si">' + ico('word') + '</div>' +
      '<div class="set-body"><div class="set-name">صفحة وورد جديدة</div><div class="set-sub">اكتب ونسّق واحفظ DOCX</div></div></div>' +
      '</div>' +
      '<div class="set-card">' +
      '<div class="set-row"><div class="si">' + ico('lock') + '</div><div class="set-body"><div class="set-name">خصوصيتك</div><div class="set-sub">مفيش حساب، مفيش إعلانات، مفيش رفع على السحابة</div></div></div>' +
      '<div class="set-row"><div class="si">' + ico('info') + '</div><div class="set-body"><div class="set-name">اللينكات جوه الملفات</div><div class="set-sub">بتتفتح بالضغط عليها وبتطلع للمتصفح أو واتساب</div></div></div>' +
      '<div class="set-row" onclick="App.clearRecents()"><div class="si">' + ico('trash') + '</div><div class="set-body"><div class="set-name">امسح سجل آخر الملفات</div><div class="set-sub">الملفات نفسها مش بتتمسح</div></div></div>' +
      '</div>' +
      '<div class="badge-line"><div class="badge">بدون إعلانات</div><div class="badge">بدون حساب</div><div class="badge">بدون إنترنت</div><div class="badge">بيتسجل كافتراضي لفتح الملفات</div></div>' +
      '<div class="small-note">مَلَفّي — تطبيق ملفات عربي بالكامل، بيفتح المستندات ويعرض اللينكات جوّاها، ويكتب وورد ويحوّله PDF.</div>' +
      '</div>' + navBar('settings') + '</div>';
  }

  function render() {
    var el = $('#app');
    if (state.screen === 'editor') { Editor.render(); return; }
    var html = '';
    if (state.screen === 'home') html = renderHome();
    else if (state.screen === 'files') html = renderFiles();
    else if (state.screen === 'favs') html = renderFavs();
    else if (state.screen === 'settings') html = renderSettings();
    else if (state.screen === 'viewer' && state.current) {
      html = '<div id="viewer-root" class="screen" style="background:var(--bg)"></div>';
    }
    el.innerHTML = html;
    if (state.screen === 'viewer') {
      var root = $('#viewer-root');
      var c = state.current;
      if (c.kind === 'pdf') PdfViewer.mount(root, c);
      else if (c.kind === 'doc' || c.kind === 'txt' || c.kind === 'xls' || c.kind === 'img') DocViewer.mount(root, c);
    }
  }

  function go(screen) {
    state.screen = screen;
    state.query = '';
    render();
  }

  var LINK_RE = /(https?:\/\/[^\s<>"]+|www\.[^\s<>"]+|[\w.+-]+@[\w-]+\.[\w.]{2,}|\+?\d[\d\s\-()]{6,}\d)/g;
  var LINK_TEST = /(https?:\/\/|www\.|[\w.+-]+@[\w-]+\.[\w.]{2,}|\+?\d[\d\s\-()]{6,}\d)/;

  function openTarget(href) {
    var h = String(href || '').trim();
    if (!h) return;
    if (/^https?:\/\//i.test(h) || /^mailto:/i.test(h) || /^tel:/i.test(h)) { Native.openUrl(h); return; }
    if (/^www\./i.test(h)) { Native.openUrl('https://' + h); return; }
    if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(h)) { Native.openUrl('mailto:' + h); return; }
    var tel = h.replace(/[^\d+]/g, '');
    if (tel.replace(/\D/g, '').length >= 7) { Native.openUrl('tel:' + tel); return; }
    Native.openUrl('https://' + h);
  }

  function linkify(rootEl) {
    if (!rootEl) return;
    var walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, null);
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (node) {
      var text = node.nodeValue;
      if (!text || !LINK_TEST.test(text)) return;
      if (node.parentNode && node.parentNode.className === 'doc-link') return;
      var frag = document.createDocumentFragment();
      var last = 0, m;
      LINK_RE.lastIndex = 0;
      while ((m = LINK_RE.exec(text))) {
        if (m.index > last) frag.appendChild(document.createTextNode(text.slice(last, m.index)));
        var a = document.createElement('a');
        a.className = 'doc-link';
        a.textContent = m[0];
        a.setAttribute('data-href', m[0]);
        a.onclick = function (ev) { ev.preventDefault(); ev.stopPropagation(); openTarget(this.getAttribute('data-href')); };
        frag.appendChild(a);
        last = m.index + m[0].length;
      }
      if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
      node.parentNode.replaceChild(frag, node);
    });
  }

  function toast(msg) {
    var t = $('#toast');
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('on'); }, 2200);
  }

  function openSheet(html) {
    var s = $('#sheet');
    s.innerHTML = '<div class="sheet-grab"></div>' + html;
    s.classList.add('on');
    $('#sheet-backdrop').classList.add('on');
  }
  function closeSheet() {
    $('#sheet').classList.remove('on');
    $('#sheet-backdrop').classList.remove('on');
  }

  function mainMenu() {
    openSheet('<div class="sheet-title">مَلَفّي</div>' +
      '<div class="sheet-item" onclick="App.closeSheet();App.pickFile()"><div class="si">' + ico('open') + '</div>افتح ملف من الجهاز</div>' +
      '<div class="sheet-item" onclick="App.closeSheet();App.newDoc()"><div class="si">' + ico('word') + '</div>صفحة وورد جديدة</div>' +
      '<div class="sheet-item" onclick="App.closeSheet();App.startMerge()"><div class="si">' + ico('merge') + '</div>دمج ملفات PDF</div>' +
      '<div class="sheet-item" onclick="App.closeSheet();App.rescan()"><div class="si">' + ico('open') + '</div>افحص ملفات الجهاز من تاني</div>' +
      '<div class="sheet-item" onclick="App.closeSheet();App.go(\'settings\')"><div class="si">' + ico('settings') + '</div>الإعدادات</div>');
  }

  function newSheet() {
    openSheet('<div class="sheet-title">ملف جديد</div>' +
      '<div class="sheet-item" onclick="App.closeSheet();App.pickFile()"><div class="si">' + ico('open') + '</div>افتح ملف من الجهاز</div>' +
      '<div class="sheet-item" onclick="App.closeSheet();App.newDoc()"><div class="si">' + ico('word') + '</div>صفحة وورد جديدة</div>' +
      '<div class="sheet-item" onclick="App.closeSheet();App.startMerge()"><div class="si">' + ico('merge') + '</div>دمج ملفات PDF</div>');
  }

  function fileMenu(list, idx) {
    var f = list === 'favs' ? state.favs[idx] : state.recents[idx];
    if (!f) return;
    var isFav = state.favs.some(function (x) { return x.uri === f.uri; });
    openSheet('<div class="sheet-title">' + esc(f.name) + '</div>' +
      '<div class="sheet-item" onclick="App.closeSheet();App.openRecent(' + idx + ',\'' + list + '\')"><div class="si">' + ico('open') + '</div>افتح</div>' +
      '<div class="sheet-item" onclick="App.closeSheet();App.toggleFav(\'' + list + '\',' + idx + ')"><div class="si">' + ico(isFav ? 'starFill' : 'star') + '</div>' + (isFav ? 'شيل من المفضلة' : 'ضيف للمفضلة') + '</div>' +
      '<div class="sheet-item" onclick="App.closeSheet();App.shareFile(\'' + list + '\',' + idx + ')"><div class="si">' + ico('share') + '</div>شارك الملف</div>' +
      '<div class="sheet-item" onclick="App.closeSheet();App.copyToLibrary(\'' + list + '\',' + idx + ')"><div class="si">' + ico('save') + '</div>حفظ نسخة في مكتبة التطبيق</div>' +
      '<div class="sheet-item danger" onclick="App.closeSheet();App.removeFrom(\'' + list + '\',' + idx + ')"><div class="si">' + ico('trash') + '</div>شيل من القائمة</div>');
  }

  function toggleFav(list, idx) {
    var f = list === 'favs' ? state.favs[idx] : state.recents[idx];
    if (!f) return;
    var at = state.favs.findIndex(function (x) { return x.uri === f.uri; });
    if (at >= 0) { state.favs.splice(at, 1); toast('اتشال من المفضلة'); }
    else { state.favs.unshift(f); toast('اتضاف للمفضلة'); }
    save(); render();
  }

  function removeFrom(list, idx) {
    if (list === 'favs') state.favs.splice(idx, 1);
    else state.recents.splice(idx, 1);
    save(); render(); toast('اتشال من القائمة');
  }

  function pushRecent(f) {
    state.recents = state.recents.filter(function (x) { return x.uri !== f.uri; });
    state.recents.unshift({ uri: f.uri, name: f.name, size: f.size, mime: f.mime, at: Date.now() });
    save();
  }

  /* ---------- opening ---------- */
  function openObj(obj) {
    if (!obj) return;
    var kind = kindOf(obj.mime, obj.name);
    var cur = { id: obj.id, name: obj.name, size: obj.size, mime: obj.mime, uri: obj.uri, kind: kind };
    state.current = cur;
    state.screen = 'viewer';
    render();
  }

  function openRecent(idx, list) {
    var f = list === 'favs' ? state.favs[idx] : state.recents[idx];
    if (!f) return;
    var reg = {};
    try { reg = JSON.parse(Native.registerUri(f.uri) || '{}'); } catch (e) { reg = {}; }
    if (!reg.id) { toast('الملف مش متاح، اختار من الجهاز'); return; }
    reg.uri = f.uri; reg.name = f.name || reg.name; reg.size = f.size || reg.size; reg.mime = f.mime || reg.mime;
    pushRecent(reg);
    openObj(reg);
  }
  function openFav(idx) { openRecent(idx, 'favs'); }

  function openLib(idx) {
    var all = [];
    try { all = JSON.parse(Native.listLibrary() || '[]'); } catch (e) { return; }
    var prefix = state.libPath ? state.libPath + '/' : '';
    var files = all.filter(function (f) {
      if (state.libPath && f.path.indexOf(prefix) !== 0) return false;
      var rest = state.libPath ? f.path.substring(prefix.length) : f.path;
      return rest.indexOf('/') < 0;
    });
    var f = files[idx];
    if (!f) return;
    openLibPath(f.path, f.name);
  }

  function openLibPath(path, name) {
    var b64 = Native.readLibrary(path);
    if (!b64) { toast('مش قادر أقرا الملف'); return; }
    var mime = '';
    var reg = { id: 'lib:' + path, name: name, size: 0, mime: '', uri: '', kind: '' };
    var kind = kindOf('', name);
    state.current = { id: 'lib:' + path, name: name, size: 0, mime: '', uri: '', kind: kind, libPath: path, b64: b64 };
    state.screen = 'viewer';
    render();
  }

  function openFolder(name) {
    state.libPath = state.libPath ? state.libPath + '/' + name : name;
    render();
  }
  function upFolder() {
    var parts = state.libPath.split('/');
    parts.pop();
    state.libPath = parts.join('/');
    render();
  }
  function newFolder() {
    openSheet('<div class="sheet-title">فولدر جديد</div>' +
      '<div style="padding:6px 4px"><input id="folder-name" placeholder="اسم الفولدر" style="width:100%;padding:14px;border-radius:14px;border:1px solid var(--line);background:var(--card);color:var(--text);font-family:inherit;font-size:15px;text-align:right"></div>' +
      '<div class="sheet-item" onclick="App.createFolder()"><div class="si">' + ico('plus') + '</div>إنشاء</div>');
    setTimeout(function () { var i = $('#folder-name'); if (i) i.focus(); }, 200);
  }
  function createFolder() {
    var name = ($('#folder-name') || {}).value || '';
    name = name.trim();
    if (!name) { toast('اكتب اسم الفولدر'); return; }
    var path = state.libPath ? state.libPath + '/' + name : name;
    Native.mkdirLibrary(path);
    closeSheet();
    render();
    toast('اتعمل فولدر ' + name);
  }

  function pickFile() {
    state.pendingPick = 'open';
    try { Native.pickFile('*/*'); } catch (e) { toast('مش قادر أفتح مدير الملفات'); }
  }

  function pickToLibrary() {
    state.pendingPick = 'library';
    try { Native.pickFile('*/*'); } catch (e) { }
  }

  window.__onPick = function (obj) {
    if (!obj) return;
    var hookName = state.pendingPick;
    if (hookName && App.pickHooks && App.pickHooks[hookName]) {
      state.pendingPick = null;
      App.pickHooks[hookName](obj);
      return;
    }
    if (state.pendingPick === 'library') {
      state.pendingPick = null;
      importToLibrary(obj);
      return;
    }
    state.pendingPick = null;
    pushRecent(obj);
    openObj(obj);
  };

  function importToLibrary(obj) {
    fetch('https://malaffi.local/file/' + obj.id).then(function (r) { return r.arrayBuffer(); }).then(function (buf) {
      var b64 = btoa(new Uint8Array(buf).reduce(function (s, b) { return s + String.fromCharCode(b); }, ''));
      var path = state.libPath ? state.libPath + '/' + obj.name : obj.name;
      var res = Native.saveLibrary(path, b64);
      if (String(res).indexOf('ok:') === 0) { toast('اتحفظ في المكتبة'); render(); }
      else toast('مش قادر أحفظ الملف');
    }).catch(function () { toast('مش قادر أقرا الملف'); });
  }

  function copyToLibrary(list, idx) {
    var f = list === 'favs' ? state.favs[idx] : state.recents[idx];
    if (!f) return;
    var reg = {};
    try { reg = JSON.parse(Native.registerUri(f.uri) || '{}'); } catch (e) { }
    if (!reg.id) { toast('الملف مش متاح'); return; }
    importToLibrary(reg);
  }

  function shareFile(list, idx) {
    var f = list === 'favs' ? state.favs[idx] : state.recents[idx];
    if (!f) return;
    var reg = {};
    try { reg = JSON.parse(Native.registerUri(f.uri) || '{}'); } catch (e) { }
    if (reg.id) Native.shareToken(reg.id); else toast('مش قادر أشارك الملف');
  }

  function libMenu(idx) {
    var all = [];
    try { all = JSON.parse(Native.listLibrary() || '[]'); } catch (e) { return; }
    var prefix = state.libPath ? state.libPath + '/' : '';
    var files = all.filter(function (f) {
      if (state.libPath && f.path.indexOf(prefix) !== 0) return false;
      var rest = state.libPath ? f.path.substring(prefix.length) : f.path;
      return rest.indexOf('/') < 0;
    });
    var f = files[idx];
    if (!f) return;
    openSheet('<div class="sheet-title">' + esc(f.name) + '</div>' +
      '<div class="sheet-item" onclick="App.closeSheet();App.openLib(' + idx + ')"><div class="si">' + ico('open') + '</div>افتح</div>' +
      '<div class="sheet-item" onclick="App.closeSheet();Native.shareLibrary(\'' + f.path + '\')"><div class="si">' + ico('share') + '</div>شارك</div>' +
      '<div class="sheet-item danger" onclick="App.closeSheet();App.delLib(\'' + f.path + '\')"><div class="si">' + ico('trash') + '</div>امسح</div>');
  }

  function delLib(path) {
    Native.deleteLibrary(path);
    render();
    toast('اتمسح');
  }

  function onSearch(v) {
    state.query = v;
    if (state.screen === 'home') {
      var scrollTop = 0;
      var sc = document.querySelector('.scroll');
      if (sc) scrollTop = sc.scrollTop;
      var el = $('#app');
      el.innerHTML = renderHome();
      var sc2 = document.querySelector('.scroll');
      if (sc2) sc2.scrollTop = scrollTop;
      var inp = $('#q');
      if (inp) { inp.focus(); inp.value = v; inp.setSelectionRange(v.length, v.length); }
    }
  }

  function focusSearch() {
    var i = $('#q');
    if (i) i.focus();
  }

  function toggleTheme() {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    save();
    applyTheme();
    render();
    toast(state.theme === 'dark' ? 'المود الليلي' : 'المود النهاري');
  }

  function clearRecents() {
    state.recents = [];
    save(); render(); toast('اتمسح السجل');
  }

  function init() {
    load();
    applyTheme();
    render();
    try {
      var p = Native.takePending();
      if (p && p !== 'null') {
        var obj = JSON.parse(p);
        pushRecent(obj);
        openObj(obj);
      }
    } catch (e) { }
    setTimeout(maybeScan, 700);
  }

  /* ---------- استيراد تلقائي لملفات الجهاز ---------- */
  function maybeScan() {
    try {
      if (localStorage.getItem('malaffi.scanned') === '1') return;
      if (!window.Native || !Native.startScan) return;
      Native.startScan();
    } catch (e) { }
  }

  function rescan() {
    try {
      localStorage.removeItem('malaffi.scanned');
      if (!window.Native || !Native.startScan) { toast('الفحص متاح على الموبايل بس'); return; }
      toast('بفحص ملفات الجهاز...');
      Native.startScan();
    } catch (e) { toast('مش قادر أفحص الجهاز'); }
  }

  window.__scanDenied = function () {
    toast('محتاج تسمح لمَلَفّي بالوصول للملفات عشان يستوردها لوحده');
  };

  window.__scanResult = function (payload) {
    var list = [];
    try { list = typeof payload === 'string' ? JSON.parse(payload) : payload; } catch (e) { list = []; }
    localStorage.setItem('malaffi.scanned', '1');
    if (!list || !list.length) { toast('مفيش ملفات PDF أو Word على الجهاز'); return; }
    var known = {};
    state.recents.forEach(function (f) { known[f.uri] = 1; });
    var added = 0;
    list.forEach(function (f) {
      if (!f || !f.uri || known[f.uri]) return;
      known[f.uri] = 1;
      state.recents.push({ uri: f.uri, name: f.name, size: f.size, mime: f.mime, at: f.at || Date.now() });
      added++;
    });
    state.recents.sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
    save();
    render();
    toast(added ? ('تم استيراد ' + added + ' ملف من جهازك') : 'كل ملفات الجهاز موجودة بالفعل');
  };

  window.__ready = function () {
    try {
      var p = Native.takePending();
      if (p && p !== 'null') {
        var obj = JSON.parse(p);
        pushRecent(obj);
        openObj(obj);
      }
    } catch (e) { }
  };

  window.__back = function () {
    if (state.screen === 'viewer') { state.screen = 'home'; state.current = null; render(); return true; }
    if (state.screen !== 'home') { go('home'); return true; }
    return false;
  };

  return {
    init: init, go: go, render: render, toast: toast,
    openSheet: openSheet, closeSheet: closeSheet, mainMenu: mainMenu, newSheet: newSheet,
    openTarget: openTarget, linkify: linkify, rescan: rescan, LINK_RE: LINK_RE,
    fileMenu: fileMenu, toggleFav: toggleFav, removeFrom: removeFrom,
    openRecent: openRecent, openFav: openFav, openLib: openLib, openLibPath: openLibPath,
    openFolder: openFolder, upFolder: upFolder, newFolder: newFolder, createFolder: createFolder,
    pickFile: pickFile, pickToLibrary: pickToLibrary, copyToLibrary: copyToLibrary, shareFile: shareFile,
    libMenu: libMenu, delLib: delLib, onSearch: onSearch, focusSearch: focusSearch,
    toggleTheme: toggleTheme, clearRecents: clearRecents,
    newDoc: function () { Editor.newDoc(); },
    startMerge: function () { PdfOps.startMerge(); },
    state: state, esc: esc, ico: ico, kindOf: kindOf, sizeText: sizeText, timeText: timeText,
    save: save, pushRecent: pushRecent, openObj: openObj,
    pickHooks: {}
  };
})();
