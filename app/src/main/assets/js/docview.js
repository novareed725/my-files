/* مَلَفّي — عارض Word و Excel والصور والنصوص */

function b64encode(bytes) {
  var chunk = 0x8000;
  var out = '';
  for (var i = 0; i < bytes.length; i += chunk) {
    out += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(out);
}

function b64decode(str) {
  var bin = atob(str);
  var arr = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return arr;
}

var DocViewer = (function () {
  var cur = null;
  var root = null;

  function src(file) {
    if (file.demoUrl) return fetch(file.demoUrl).then(function (r) { return r.arrayBuffer(); });
    if (file.libPath && file.b64) return Promise.resolve(b64decode(file.b64).buffer);
    return fetch('https://malaffi.local/file/' + file.id).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.arrayBuffer();
    });
  }

  function chrome(title, sub, extraButtons) {
    return '<div class="vtop">' +
      '<div class="vbtn" onclick="DocViewer.close()">' + App.ico('back') + '</div>' +
      (extraButtons || '') +
      '<div class="vbtn" onclick="DocViewer.share()">' + App.ico('share') + '</div>' +
      '<div class="vbtn" onclick="DocViewer.fav()">' + App.ico('bookmark') + '</div>' +
      '<div class="vtitle-wrap"><div class="vtitle">' + App.esc(title) + '</div><div class="vsub">' + App.esc(sub || '') + '</div></div>' +
      '</div>';
  }

  function mount(el, file) {
    cur = file;
    root = el;
    if (file.kind === 'doc') return openDocx(el, file);
    if (file.kind === 'xls') return openXls(el, file);
    if (file.kind === 'img') return openImg(el, file);
    return openText(el, file);
  }

  function openDocx(el, file) {
    el.innerHTML = chrome(file.name, 'مستند Word') +
      '<div class="doc-stage" id="docstage"><div class="loading" style="position:static;height:60vh;background:transparent"><div class="spinner"></div><div>بجهز المستند...</div></div></div>' +
      '<div class="pdf-bottom" style="position:absolute">' +
      '<div class="zoom-btn" onclick="DocViewer.search()">' + App.ico('find') + '</div>' +
      '<div class="page-chip" id="docpages"></div>' +
      '<div class="thumbs"></div></div>';

    src(file).then(function (buf) {
      var opts = {};
      return mammoth.convertToHtml({ arrayBuffer: buf }, opts);
    }).then(function (res) {
      var stage = document.getElementById('docstage');
      var html = res.value || '<p style="color:#64748B">المستند فاضي أو مش مدعوم.</p>';
      stage.innerHTML = '<div class="paper" id="paper" dir="auto">' + html + '</div>';
      var paper = document.getElementById('paper');
      try { App.linkify(paper); } catch (e) { }
      attachDocGestures(stage);
      paper.addEventListener('click', function (ev) {
        var a = ev.target.closest ? ev.target.closest('a') : null;
        if (!a) return;
        ev.preventDefault();
        var href = a.getAttribute('href') || '';
        if (!href) return;
        if (href.charAt(0) === '#') {
          var target = paper.querySelector('[id="' + href.substring(1) + '"]');
          if (target) target.scrollIntoView({ behavior: 'smooth' });
          return;
        }
        if (href.indexOf('http') !== 0 && href.indexOf('mailto') !== 0 && href.indexOf('tel') !== 0 && href.indexOf('whatsapp') !== 0) {
          href = 'https://' + href;
        }
        Native.openUrl(href);
      });
      var pc = document.getElementById('docpages');
      if (pc) pc.textContent = 'Word';
      if (isFav()) markFav();
    }).catch(function (e) {
      document.getElementById('docstage').innerHTML = '<div class="empty"><b>مش قادر أفتح المستند</b>' +
        App.esc(String(e && e.message || e)) + '<br>لو الملف .doc قديم (مش docx) حوّله لـdocx من الوورد.</div>';
    });
  }

  function attachDocGestures(stage) {
    if (!stage || stage.__docg) return;
    stage.__docg = true;
    var startDist = 0, startZoom = 1, z = 1;
    function dist(t) {
      var dx = t[0].clientX - t[1].clientX, dy = t[0].clientY - t[1].clientY;
      return Math.sqrt(dx * dx + dy * dy);
    }
    stage.addEventListener('touchstart', function (e) {
      if (e.touches.length === 2) { startDist = dist(e.touches); startZoom = z; }
    }, { passive: true });
    stage.addEventListener('touchmove', function (e) {
      if (e.touches.length === 2 && startDist > 0) {
        var f = dist(e.touches) / startDist;
        var nz = Math.max(0.8, Math.min(3.5, startZoom * f));
        if (Math.abs(nz - z) > 0.01) { z = nz; stage.style.zoom = z; e.preventDefault(); }
      }
    }, { passive: false });
    stage.addEventListener('touchend', function (e) {
      if (e.touches.length < 2) startDist = 0;
    }, { passive: true });
    var sx = 0, sy = 0, moved = false;
    stage.addEventListener('pointerdown', function (e) { sx = e.clientX; sy = e.clientY; moved = false; }, { passive: true });
    stage.addEventListener('pointermove', function (e) {
      if (Math.abs(e.clientX - sx) > 8 || Math.abs(e.clientY - sy) > 8) moved = true;
    }, { passive: true });
    stage.addEventListener('pointerup', function (e) {
      if (moved) return;
      var t = e.target;
      if (t && t.closest && (t.closest('a') || t.closest('.doc-link'))) return;
      var v = document.getElementById('viewer-root');
      if (!v) return;
      var on = v.classList.toggle('immersive');
      if (on) App.toast('دوس تاني عشان ترجّع القوائم');
    });
  }

  function openXls(el, file) {
    el.innerHTML = chrome(file.name, 'جدول Excel') + '<div id="sheet-tabs" class="sheet-tabs"></div><div class="xls-wrap" id="xlsstage"><div class="loading" style="position:static;height:50vh;background:transparent"><div class="spinner"></div><div>بجهز الجدول...</div></div></div>';
    src(file).then(function (buf) {
      var wb = XLSX.read(new Uint8Array(buf), { type: 'array' });
      var names = wb.SheetNames;
      var tabs = document.getElementById('sheet-tabs');
      tabs.innerHTML = names.map(function (n, i) {
        return '<div class="sheet-tab' + (i === 0 ? ' on' : '') + '" onclick="DocViewer.showSheet(' + i + ')">' + App.esc(n) + '</div>';
      }).join('');
      cur._wb = wb;
      showSheet(0);
    }).catch(function (e) {
      document.getElementById('xlsstage').innerHTML = '<div class="empty"><b>مش قادر أفتح الجدول</b>' + App.esc(String(e && e.message || e)) + '</div>';
    });
  }

  function showSheet(i) {
    var wb = cur._wb;
    if (!wb) return;
    var name = wb.SheetNames[i];
    var html = XLSX.utils.sheet_to_html(wb.Sheets[name], { editable: false });
    document.getElementById('xlsstage').innerHTML = html;
    document.querySelectorAll('.sheet-tab').forEach(function (t, k) { t.classList.toggle('on', k === i); });
  }

  function openImg(el, file) {
    var url = (file.libPath && file.b64) ? ('data:' + (file.mime || 'image/png') + ';base64,' + file.b64)
      : 'https://malaffi.local/file/' + file.id;
    el.innerHTML = chrome(file.name, 'صورة') +
      '<div class="img-stage"><img src="' + url + '" alt=""></div>';
  }

  function openText(el, file) {
    el.innerHTML = chrome(file.name, 'نص') + '<div class="text-stage"><div class="text-box" id="textbox">جاري التحميل...</div></div>';
    src(file).then(function (buf) {
      var txt = new TextDecoder('utf-8').decode(new Uint8Array(buf));
      var box = document.getElementById('textbox');
      box.textContent = txt;
    }).catch(function () {
      document.getElementById('textbox').textContent = 'مش قادر أقرا الملف ده.';
    });
  }

  function isFav() {
    return App.state.favs.some(function (x) { return x.uri === (cur && cur.uri); });
  }
  function markFav() {
    var b = document.querySelector('.vtop .vbtn:nth-of-type(4)');
  }

  function fav() {
    var at = App.state.favs.findIndex(function (x) { return x.uri === (cur && cur.uri); });
    if (at >= 0) { App.state.favs.splice(at, 1); App.toast('اتشال من المفضلة'); }
    else {
      App.state.favs.unshift({ uri: cur.uri, name: cur.name, size: cur.size, mime: cur.mime, at: Date.now() });
      App.toast('اتضاف للمفضلة');
    }
    App.save();
  }

  function share() {
    if (cur && cur.id && !cur.libPath) Native.shareToken(cur.id);
    else if (cur && cur.libPath) Native.shareLibrary(cur.libPath);
  }

  function close() {
    cur = null;
    App.state.current = null;
    App.go('home');
  }

  function search() {
    App.openSheet('<div class="sheet-title">بحث جوه المستند</div>' +
      '<div style="padding:4px 4px 10px 4px"><input id="doc-q" placeholder="اكتب كلمة..." style="width:100%;padding:14px;border-radius:14px;border:1px solid var(--line);background:var(--card);color:var(--text);font-family:inherit;font-size:15px;text-align:right"></div>' +
      '<div class="sheet-item" onclick="DocViewer.doSearch()"><div class="si">' + App.ico('find') + '</div>دور</div>');
    setTimeout(function () { var i = document.getElementById('doc-q'); if (i) i.focus(); }, 200);
  }

  function doSearch() {
    var q = ((document.getElementById('doc-q') || {}).value || '').trim();
    App.closeSheet();
    if (!q) return;
    var box = document.getElementById('paper') || document.getElementById('textbox');
    if (!box) return;
    box.innerHTML = box.innerHTML.replace(/<mark class="search-hit">(.*?)<\/mark>/g, '$1');
    var walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT, null, false);
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    var hit = 0;
    nodes.forEach(function (n) {
      if (n.nodeValue.toLowerCase().indexOf(q.toLowerCase()) >= 0) {
        var span = document.createElement('mark');
        span.className = 'search-hit';
        span.textContent = n.nodeValue;
        n.parentNode.replaceChild(span, n);
        hit++;
      }
    });
    var first = box.querySelector('.search-hit');
    if (first) { first.scrollIntoView({ behavior: 'smooth', block: 'center' }); App.toast('لقيته (' + hit + ')'); }
    else App.toast('مفيش نتيجة');
  }

  return {
    mount: mount, close: close, share: share, fav: fav, search: search, doSearch: doSearch,
    attachDocGestures: attachDocGestures,
    showSheet: showSheet,
    get: function () { return cur; }
  };
})();
