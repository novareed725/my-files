/* مَلَفّي — عارض PDF: عرض، لينكات، بحث، تظليل، قلم، ملاحظات */

var PdfViewer = (function () {
  var pdf = null;
  var cur = null;
  var root = null;
  var scale = 1;
  var anns = {};
  var mode = 'read';
  var pages = [];
  var rendered = {};
  var tasks = {};
  var currentPage = 1;
  var searchTerm = '';
  var observer = null;

  function ann(p) {
    if (!anns[p]) anns[p] = { highlights: [], strokes: [], notes: [] };
    return anns[p];
  }

  function source(cur) {
    if (cur.demoUrl) return { url: cur.demoUrl };
    if (cur.libPath && cur.b64) {
      var bin = atob(cur.b64);
      var arr = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      return { data: arr };
    }
    return { url: 'https://malaffi.local/file/' + cur.id };
  }

  function mount(el, file) {
    root = el;
    cur = file;
    scale = 1;
    anns = {};
    rendered = {};
    pages = [];
    currentPage = 1;
    searchTerm = '';
    mode = 'read';

    el.innerHTML =
      '<div class="vtop">' +
      '<div class="vbtn" onclick="PdfViewer.close()">' + App.ico('back') + '</div>' +
      '<div class="vbtn" onclick="PdfViewer.saveAnnotated()">' + App.ico('save') + '</div>' +
      '<div class="vbtn" onclick="PdfViewer.share()">' + App.ico('share') + '</div>' +
      '<div class="vbtn" id="favbtn" onclick="PdfViewer.fav()">' + App.ico('bookmark') + '</div>' +
      '<div class="vtitle-wrap"><div class="vtitle">' + App.esc(file.name) + '</div><div class="vsub" id="vsub">جاري التحميل...</div></div>' +
      '</div>' +
      '<div class="pdf-stage" id="stage"></div>' +
      '<div class="pdf-rail">' +
      '<div class="rail-btn" id="t-hl" onclick="PdfViewer.setMode(\'highlight\')" title="تظليل">' + App.ico('highlighter') + '</div>' +
      '<div class="rail-btn" id="t-pen" onclick="PdfViewer.setMode(\'pen\')" title="قلم">' + App.ico('pen') + '</div>' +
      '<div class="rail-btn" onclick="PdfViewer.notesList()" title="الملاحظات">' + App.ico('note') + '</div>' +
      '<div class="rail-btn" onclick="PdfViewer.askSearch()" title="بحث">' + App.ico('find') + '</div>' +
      '<div class="rail-btn" onclick="PdfViewer.pageTools()" title="صفحات">' + App.ico('grid') + '</div>' +
      '</div>' +
      '<div class="pdf-bottom">' +
      '<div class="page-chip" id="pagechip">1 / 1</div>' +
      '<div class="thumbs" id="thumbs"></div>' +
      '</div>' +
      '<div class="loading" id="pdf-loading"><div class="spinner"></div><div>بفتح الملف...</div></div>';

    attachPinch(document.getElementById('stage'));
    attachStageGestures(document.getElementById('stage'));

    var src = source(file);
    var tag = document.querySelector('script[src*="pdf.min.js"]');
    var base = tag ? tag.src.replace('pdf.min.js', '') : (location.origin + '/assets/lib/');
    pdfjsLib.GlobalWorkerOptions.workerSrc = base + 'pdf.worker.min.js';
    var task = src.data ? pdfjsLib.getDocument({ data: src.data, isEvalSupported: false })
      : pdfjsLib.getDocument({ url: src.url, isEvalSupported: false });

    task.promise.then(function (doc) {
      pdf = doc;
      pages = new Array(doc.numPages + 1);
      var stage = document.getElementById('stage');
      var html = '';
      for (var i = 1; i <= doc.numPages; i++) {
        html += '<div class="pdf-page" id="pg' + i + '" data-page="' + i + '">' +
          '<div class="pdf-links" id="links' + i + '"></div>' +
          '<div class="pdf-text" id="txt' + i + '"></div>' +
          '<div class="pdf-anns" id="ann' + i + '"></div>' +
          '</div>';
      }
      stage.innerHTML = html;
      var ld = document.getElementById('pdf-loading');
      if (ld) ld.remove();
      updateSub();
      var chip0 = document.getElementById('pagechip');
      if (chip0) chip0.textContent = '1 / ' + doc.numPages;
      buildThumbs();
      setupObserver();
      requestAnimationFrame(function () { renderPage(1); });
      stage.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', relayout);
      setTimeout(relayout, 400);
      if (file.kind === 'pdf' && isFav()) document.getElementById('favbtn').classList.add('on');
    }).catch(function (e) {
      var ld = document.getElementById('pdf-loading');
      if (ld) ld.innerHTML = '<div style="padding:24px;text-align:center;line-height:1.9">الملف ده مش مفتوح.<br><span style="font-size:12px;opacity:.7">' + App.esc(String(e && e.message || e)) + '</span></div>';
    });
  }

  function isFav() {
    return App.state.favs.some(function (x) { return x.uri === (cur && cur.uri); });
  }

  function fav() {
    var at = App.state.favs.findIndex(function (x) { return x.uri === (cur && cur.uri); });
    if (at >= 0) { App.state.favs.splice(at, 1); App.toast('اتشال من المفضلة'); }
    else {
      App.state.favs.unshift({ uri: cur.uri, name: cur.name, size: cur.size, mime: cur.mime, at: Date.now() });
      App.toast('اتضاف للمفضلة');
    }
    App.save();
    var b = document.getElementById('favbtn');
    if (b) b.classList.toggle('on', isFav());
  }

  function close() {
    if (observer) { try { observer.disconnect(); } catch (e) { } }
    pdf = null;
    App.state.current = null;
    App.go('home');
  }

  function share() {
    if (cur && cur.id && !cur.libPath) Native.shareToken(cur.id);
    else if (cur && cur.libPath) Native.shareLibrary(cur.libPath);
    else App.toast('مش قادر أشارك الملف');
  }

  function relayout() {
    if (!pdf) return;
    for (var i = 1; i <= pdf.numPages; i++) rendered[i] = null;
    renderPage(currentPage);
    renderPage(Math.max(1, currentPage - 1));
    renderPage(Math.min(pdf.numPages, currentPage + 1));
  }

  function updateSub() {
    var el = document.getElementById('vsub');
    if (!el || !pdf) return;
    var extra = isFav() ? ' · محفوظ في المفضلة' : '';
    el.textContent = 'صفحة ' + currentPage + ' من ' + pdf.numPages + extra;
  }

  function buildThumbs() {
    var t = document.getElementById('thumbs');
    if (!t || !pdf) return;
    var html = '';
    var max = Math.min(pdf.numPages, 30);
    for (var i = 1; i <= max; i++) {
      html += '<div class="thumb' + (i === 1 ? ' on' : '') + '" id="th' + i + '" onclick="PdfViewer.jump(' + i + ')">' +
        '<canvas id="thc' + i + '"></canvas></div>';
    }
    t.innerHTML = html;
    for (var k = 1; k <= Math.min(max, 12); k++) {
      (function (n) {
        pdf.getPage(n).then(function (page) {
          var vp = page.getViewport({ scale: 0.16 });
          var c = document.getElementById('thc' + n);
          if (!c) return;
          c.width = Math.floor(vp.width);
          c.height = Math.floor(vp.height);
          var ctx = c.getContext('2d');
          ctx.fillStyle = '#fff';
          ctx.fillRect(0, 0, c.width, c.height);
          page.render({ canvasContext: ctx, viewport: vp }).promise.catch(function () { });
        }).catch(function () { });
      })(k);
    }
  }

  function setupObserver() {
    var stage = document.getElementById('stage');
    if (observer) { try { observer.disconnect(); } catch (e) { } }
    observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          var p = parseInt(en.target.getAttribute('data-page'), 10);
          renderPage(p);
        }
      });
    }, { root: stage, rootMargin: '300px 0px' });
    for (var i = 1; i <= pdf.numPages; i++) {
      var el = document.getElementById('pg' + i);
      if (el) observer.observe(el);
    }
  }

  function renderPage(num) {
    if (!pdf || rendered[num] === scale) return;
    rendered[num] = scale;
    pdf.getPage(num).then(function (page) {
      var base = page.getViewport({ scale: 1 });
      var stage = document.getElementById('stage');
      var avail = (stage && stage.clientWidth > 80 ? stage.clientWidth : 360) - 24;
      if (avail < 120) avail = 320;
      var fit = Math.min(2.2, Math.max(0.4, avail / base.width)) * scale;
      var vp = page.getViewport({ scale: fit });
      var el = document.getElementById('pg' + num);
      if (!el) return;
      el.style.width = vp.width + 'px';
      el.style.height = vp.height + 'px';

      var canvas = el.querySelector('canvas');
      if (!canvas) {
        canvas = document.createElement('canvas');
        el.insertBefore(canvas, el.firstChild);
      }
      var ratio = Math.min(2, window.devicePixelRatio || 1);
      var hv = page.getViewport({ scale: fit * ratio });
      if (tasks[num]) {
        try { tasks[num].cancel(); } catch (e) { }
      }
      var off = document.createElement('canvas');
      off.width = Math.floor(hv.width);
      off.height = Math.floor(hv.height);
      var octx = off.getContext('2d');
      var task = page.render({ canvasContext: octx, viewport: hv, background: '#FFFFFF' });
      tasks[num] = task;
      task.promise.then(function () {
        if (tasks[num] !== task) return;
        canvas.width = off.width;
        canvas.height = off.height;
        canvas.style.width = vp.width + 'px';
        canvas.style.height = vp.height + 'px';
        var ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(off, 0, 0);
        paintAnns(num, vp);
      }).catch(function () { });

      drawText(page, vp, num);
      drawLinks(page, vp, num);
      attachPen(num, vp);
    });
  }

  function drawText(page, vp, num) {
    page.getTextContent().then(function (tc) {
      var box = document.getElementById('txt' + num);
      if (!box) return;
      var html = '';
      tc.items.forEach(function (item, idx) {
        if (!item.str) return;
        var tx = pdfjsLib.Util.transform(vp.transform, item.transform);
        var angle = Math.atan2(tx[1], tx[0]);
        var fontHeight = Math.hypot(tx[2], tx[3]);
        var left = tx[4];
        var top = tx[5] - fontHeight;
        var style = 'left:' + left.toFixed(2) + 'px;top:' + top.toFixed(2) + 'px;' +
          'font-size:' + fontHeight.toFixed(2) + 'px;font-family:sans-serif;' +
          (angle ? 'transform:rotate(' + angle + 'rad);' : '');
        var w = item.width ? 'width:' + (item.width * vp.scale).toFixed(2) + 'px;' : '';
        var raw = item.str;
        var hit = raw.match(App.LINK_RE);
        var attrs = '';
        if (hit && hit[0] && hit[0].trim().length > 3) {
          attrs = ' class="lnk" data-href="' + App.esc(hit[0].trim()).replace(/"/g, '&quot;') + '"';
        }
        html += '<span data-i="' + idx + '"' + attrs + ' style="' + style + w + '">' + App.esc(raw) + '</span>';
      });
      box.innerHTML = html;
      box.onclick = function (ev) {
        var t = ev.target;
        var href = t && t.getAttribute ? t.getAttribute('data-href') : null;
        if (!href) return;
        ev.stopPropagation();
        App.openTarget(href);
      };
      if (searchTerm) applySearch(num);
    }).catch(function () { });
  }

  function drawLinks(page, vp, num) {
    page.getAnnotations({ intent: 'display' }).then(function (list) {
      var box = document.getElementById('links' + num);
      if (!box) return;
      var html = '';
      list.forEach(function (a, i) {
        if (!a.rect) return;
        var r = vp.convertToViewportRectangle(a.rect);
        var x = Math.min(r[0], r[2]), y = Math.min(r[1], r[3]);
        var w = Math.abs(r[2] - r[0]), h = Math.abs(r[3] - r[1]);
        if (a.subtype !== 'Link') return;
        var target = '';
        if (a.url) target = 'url:' + a.url;
        else if (a.dest) target = 'dest:' + (Array.isArray(a.dest) ? a.dest[0] : a.dest);
        if (!target) return;
        html += '<div class="pdf-link" style="left:' + x.toFixed(1) + 'px;top:' + y.toFixed(1) + 'px;width:' +
          Math.max(8, w).toFixed(1) + 'px;height:' + Math.max(8, h).toFixed(1) + 'px" onclick="PdfViewer.linkClick(event,\'' +
          target.replace(/'/g, "\\'") + '\')"></div>';
      });
      box.innerHTML = html;
    }).catch(function () { });
  }

  function linkClick(ev, target) {
    ev.stopPropagation();
    if (mode !== 'read') return;
    if (target.indexOf('url:') === 0) {
      var url = target.substring(4);
      if (url.indexOf('http') !== 0 && url.indexOf('mailto') !== 0 && url.indexOf('tel') !== 0) url = 'https://' + url;
      Native.openUrl(url);
    } else if (target.indexOf('dest:') === 0) {
      var dest = target.substring(5);
      try {
        pdf.getPageIndex(dest).then(function (idx) { jump(idx + 1); }).catch(function () { });
      } catch (e) { }
    }
  }

  function attachPen(num, vp) {
    var el = document.getElementById('pg' + num);
    if (!el) return;
    var lpTimer = null, sx = 0, sy = 0, moved = false, longFired = false;

    function isInteractive(t) {
      if (!t || !t.classList) return false;
      return t.classList.contains('lnk') || t.classList.contains('pdf-link') ||
        t.classList.contains('note-dot') || t.tagName === 'A' || t.tagName === 'IMG';
    }
    function cancelLp() { if (lpTimer) { clearTimeout(lpTimer); lpTimer = null; } }

    el.onpointerdown = function (ev) {
      if (mode === 'pen') {
        ev.preventDefault();
        var r0 = el.getBoundingClientRect();
        var pts = [{ x: (ev.clientX - r0.left) / r0.width, y: (ev.clientY - r0.top) / r0.height }];
        var stroke = { pts: pts, color: '#4F6BFF', w: 0.004 };
        ann(num).strokes.push(stroke);
        function move(e2) {
          pts.push({ x: (e2.clientX - r0.left) / r0.width, y: (e2.clientY - r0.top) / r0.height });
          paintAnns(num, vp);
        }
        function up() {
          el.removeEventListener('pointermove', move);
          el.removeEventListener('pointerup', up);
          el.removeEventListener('pointercancel', up);
        }
        el.addEventListener('pointermove', move);
        el.addEventListener('pointerup', up);
        el.addEventListener('pointercancel', up);
        return;
      }
      if (isInteractive(ev.target)) return;
      moved = false; longFired = false;
      sx = ev.clientX; sy = ev.clientY;
      cancelLp();
      var cx = ev.clientX, cy = ev.clientY;
      lpTimer = setTimeout(function () {
        lpTimer = null;
        if (moved) return;
        longFired = true;
        var r = el.getBoundingClientRect();
        askNote(num, (cx - r.left) / r.width, (cy - r.top) / r.height);
      }, 480);
    };

    el.onpointermove = function (ev) {
      if (mode === 'pen') return;
      if (Math.abs(ev.clientX - sx) > 8 || Math.abs(ev.clientY - sy) > 8) { moved = true; cancelLp(); }
    };

    el.onpointerup = function (ev) {
      cancelLp();
      if (mode === 'pen' || longFired || moved) { longFired = false; moved = false; return; }
      if (isInteractive(ev.target)) return;
      toggleChrome();
    };

    el.onpointercancel = function () { cancelLp(); moved = false; longFired = false; };
  }

  function attachStageGestures(stage) {
    if (!stage || stage.__stageg) return;
    stage.__stageg = true;
    var sx = 0, sy = 0, moved = false;
    stage.addEventListener('pointerdown', function (e) { sx = e.clientX; sy = e.clientY; moved = false; }, { passive: true });
    stage.addEventListener('pointermove', function (e) {
      if (Math.abs(e.clientX - sx) > 8 || Math.abs(e.clientY - sy) > 8) moved = true;
    }, { passive: true });
    stage.addEventListener('pointerup', function (e) {
      if (moved) return;
      if (e.target !== stage) return;
      toggleChrome();
    });
  }

  function toggleChrome() {
    var v = document.getElementById('viewer-root');
    if (!v) return;
    var on = v.classList.toggle('immersive');
    if (on) App.toast('دوس تاني عشان ترجّع القوائم');
  }

  function paintAnns(num, vp) {
    var box = document.getElementById('ann' + num);
    if (!box) return;
    var a = ann(num);
    var html = '';
    a.highlights.forEach(function (h) {
      html += '<div class="hl" style="left:' + (h.x * 100) + '%;top:' + (h.y * 100) + '%;width:' +
        (h.w * 100) + '%;height:' + (h.h * 100) + '%"></div>';
    });
    html += '<svg class="pen-svg" viewBox="0 0 100 100" preserveAspectRatio="none">';
    a.strokes.forEach(function (s) {
      var d = s.pts.map(function (p, i) { return (i ? 'L' : 'M') + (p.x * 100).toFixed(2) + ' ' + (p.y * 100).toFixed(2); }).join(' ');
      html += '<path d="' + d + '" fill="none" stroke="' + s.color + '" stroke-width="' + (s.w * 100).toFixed(2) +
        '" vector-effect="non-scaling-stroke" stroke-width="2.4" stroke-linecap="round"/>';
    });
    html += '</svg>';
    a.notes.forEach(function (n, i) {
      html += '<div class="note-dot" style="left:calc(' + (n.x * 100) + '% - 13px);top:calc(' + (n.y * 100) + '% - 13px)" onclick="PdfViewer.showNote(' + num + ',' + i + ')">' + (i + 1) + '</div>';
    });
    box.innerHTML = html;
  }

  function setMode(m) {
    mode = (mode === m) ? 'read' : m;
    ['hl', 'pen'].forEach(function (k) {
      var el = document.getElementById('t-' + k);
      if (!el) return;
      var want = (k === 'hl' ? 'highlight' : k) === mode;
      el.classList.toggle('on', want);
    });
    if (mode === 'highlight') {
      App.toast('حدد النص بعدين دوس «تظليل» في الشريط');
      setTimeout(applyHighlight, 100);
      showHlButton();
    } else {
      removeHlButton();
    }
  }

  function showHlButton() {
    removeHlButton();
    var b = document.createElement('div');
    b.id = 'hlbtn';
    b.className = 'rail-btn';
    b.style.background = '#C6FF3D';
    b.style.color = '#0A0B10';
    b.innerHTML = App.ico('highlighter');
    b.onclick = function () { applyHighlight(); };
    var rail = document.querySelector('.pdf-rail');
    if (rail) rail.appendChild(b);
  }
  function removeHlButton() {
    var b = document.getElementById('hlbtn');
    if (b) b.remove();
  }

  function applyHighlight() {
    var sel = window.getSelection();
    if (!sel || sel.isCollapsed) { App.toast('حدد نص الأول'); return; }
    var range = sel.getRangeAt(0);
    var rects = range.getClientRects();
    var host = range.commonAncestorContainer;
    var node = host.nodeType === 1 ? host : host.parentNode;
    var pageEl = node.closest ? node.closest('.pdf-page') : null;
    if (!pageEl) { App.toast('حدد نص من الصفحة'); return; }
    var num = parseInt(pageEl.getAttribute('data-page'), 10);
    var pr = pageEl.getBoundingClientRect();
    var added = 0;
    for (var i = 0; i < rects.length; i++) {
      var r = rects[i];
      if (r.width < 2 || r.height < 2) continue;
      ann(num).highlights.push({
        x: (r.left - pr.left) / pr.width,
        y: (r.top - pr.top) / pr.height,
        w: r.width / pr.width,
        h: r.height / pr.height
      });
      added++;
    }
    sel.removeAllRanges();
    paintAnns(num);
    if (added) App.toast('اتظلل النص');
  }

  function askNote(num, x, y) {
    App.openSheet('<div class="sheet-title">ملاحظة على الصفحة</div>' +
      '<div style="padding:4px 4px 10px 4px"><textarea id="note-text" rows="3" placeholder="اكتب الملاحظة..." style="width:100%;padding:14px;border-radius:14px;border:1px solid var(--line);background:var(--card);color:var(--text);font-family:inherit;font-size:15px;text-align:right"></textarea></div>' +
      '<div class="sheet-item" onclick="PdfViewer.addNote(' + num + ',' + x + ',' + y + ')"><div class="si">' + App.ico('note') + '</div>حط الملاحظة</div>');
  }

  function addNote(num, x, y) {
    var t = document.getElementById('note-text');
    var text = t ? t.value.trim() : '';
    App.closeSheet();
    if (!text) return;
    ann(num).notes.push({ x: x, y: y, text: text });
    paintAnns(num);
    App.toast('اتضافت الملاحظة');
  }

  function showNote(num, i) {
    var n = ann(num).notes[i];
    if (!n) return;
    App.openSheet('<div class="sheet-title">ملاحظة</div><div style="padding:6px 8px 14px 8px;font-size:15px;line-height:1.9">' + App.esc(n.text) + '</div>' +
      '<div class="sheet-item danger" onclick="PdfViewer.delNote(' + num + ',' + i + ')"><div class="si">' + App.ico('trash') + '</div>امسح الملاحظة</div>');
  }
  function delNote(num, i) {
    ann(num).notes.splice(i, 1);
    App.closeSheet();
    paintAnns(num);
  }

  function askSearch() {
    App.openSheet('<div class="sheet-title">بحث جوه الملف</div>' +
      '<div style="padding:4px 4px 10px 4px"><input id="pdf-q" placeholder="اكتب كلمة..." style="width:100%;padding:14px;border-radius:14px;border:1px solid var(--line);background:var(--card);color:var(--text);font-family:inherit;font-size:15px;text-align:right"></div>' +
      '<div class="sheet-item" onclick="PdfViewer.doSearch()"><div class="si">' + App.ico('find') + '</div>دور</div>');
    setTimeout(function () { var i = document.getElementById('pdf-q'); if (i) i.focus(); }, 200);
  }

  function doSearch() {
    var q = (document.getElementById('pdf-q') || {}).value || '';
    q = q.trim();
    App.closeSheet();
    if (!q) return;
    searchTerm = q;
    var first = 0;
    for (var p = 1; p <= pdf.numPages; p++) {
      applySearch(p);
      if (!first && document.querySelector('#txt' + p + ' .search-hit')) first = p;
    }
    if (first) { jump(first); App.toast('لقيته في صفحة ' + first); }
    else App.toast('مفيش نتيجة للكلمة دي');
  }

  function applySearch(num) {
    var box = document.getElementById('txt' + num);
    if (!box || !searchTerm) return;
    var spans = box.querySelectorAll('span');
    for (var i = 0; i < spans.length; i++) {
      var s = spans[i];
      if (s.textContent.toLowerCase().indexOf(searchTerm.toLowerCase()) >= 0) s.classList.add('search-hit');
      else s.classList.remove('search-hit');
    }
  }

  function jump(n) {
    currentPage = n;
    var el = document.getElementById('pg' + n);
    var stage = document.getElementById('stage');
    if (el && stage) stage.scrollTo({ top: el.offsetTop - 8, behavior: 'smooth' });
    var chip = document.getElementById('pagechip');
    if (chip && pdf) chip.textContent = n + ' / ' + pdf.numPages;
    document.querySelectorAll('.thumb').forEach(function (t) { t.classList.remove('on'); });
    var th = document.getElementById('th' + n);
    if (th) th.classList.add('on');
    updateSub();
  }

  function onScroll() {
    var stage = document.getElementById('stage');
    if (!stage) return;
    var mid = stage.scrollTop + stage.clientHeight * 0.35;
    var best = 1;
    for (var i = 1; i <= (pdf ? pdf.numPages : 0); i++) {
      var el = document.getElementById('pg' + i);
      if (el && el.offsetTop <= mid) best = i;
    }
    if (best !== currentPage) {
      currentPage = best;
      var chip = document.getElementById('pagechip');
      if (chip && pdf) chip.textContent = best + ' / ' + pdf.numPages;
      document.querySelectorAll('.thumb').forEach(function (t) { t.classList.remove('on'); });
      var th = document.getElementById('th' + best);
      if (th) th.classList.add('on');
      updateSub();
    }
  }

  function attachPinch(stage) {
    if (!stage || stage.__pinch) return;
    stage.__pinch = true;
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
        if (Math.abs(nz - z) > 0.01) {
          z = nz;
          stage.style.zoom = z;
          e.preventDefault();
        }
      }
    }, { passive: false });
    stage.addEventListener('touchend', function (e) {
      if (e.touches.length < 2) startDist = 0;
    }, { passive: true });
  }

  function notesList() {
    var html = '<div class="sheet-title">الملاحظات</div>';
    var total = 0;
    Object.keys(anns).forEach(function (p) {
      (anns[p].notes || []).forEach(function (n, i) {
        total++;
        html += '<div class="note-row">' +
          '<div class="note-body"><div class="note-pg">صفحة ' + p + '</div><div class="note-txt">' + App.esc(n.text) + '</div></div>' +
          '<div class="note-del" onclick="PdfViewer.delNote(' + p + ',' + i + ');PdfViewer.notesList()">' + App.ico('trash') + '</div>' +
          '</div>';
      });
    });
    if (!total) {
      html += '<div class="sheet-item" onclick="App.closeSheet()"><div class="si">' + App.ico('note') + '</div>مفيش ملاحظات — دوس على أيقونة الملاحظة وبعدين المس مكان على الصفحة</div>';
    } else {
      html += '<div class="sheet-item danger" onclick="PdfViewer.clearNotes()"><div class="si">' + App.ico('trash') + '</div>امسح كل الملاحظات</div>';
    }
    App.openSheet(html);
  }

  function clearNotes() {
    Object.keys(anns).forEach(function (p) {
      anns[p].notes = [];
      var el = document.getElementById('ann' + p);
      if (el && pages[p]) paintAnns(p, pages[p]);
    });
    App.closeSheet();
    App.toast('اتمسحت كل الملاحظات');
  }

  function zoom(dir) {
    scale = Math.max(0.6, Math.min(3, scale + dir * 0.25));
    var keep = currentPage;
    for (var i = 1; i <= (pdf ? pdf.numPages : 1); i++) rendered[i] = null;
    for (var p = 1; p <= (pdf ? pdf.numPages : 1); p++) {
      var el = document.getElementById('pg' + p);
      if (el) { el.style.width = ''; el.style.height = ''; }
    }
    renderPage(keep);
    renderPage(Math.max(1, keep - 1));
    renderPage(Math.min(pdf ? pdf.numPages : 1, keep + 1));
    App.toast('تكبير ' + Math.round(scale * 100) + '%');
  }

  function pageTools() {
    App.openSheet('<div class="sheet-title">أدوات الصفحات</div>' +
      '<div class="sheet-item" onclick="App.closeSheet();PdfOps.rotate(PdfViewer.get())"><div class="si">' + App.ico('rotate') + '</div>لف الصفحات ٩٠°</div>' +
      '<div class="sheet-item" onclick="App.closeSheet();PdfOps.pageList(PdfViewer.get())"><div class="si">' + App.ico('grid') + '</div>ترتيب / حذف صفحة</div>' +
      '<div class="sheet-item" onclick="App.closeSheet();PdfOps.fillForm(PdfViewer.get())"><div class="si">' + App.ico('form') + '</div>تعبئة فورم</div>' +
      '<div class="sheet-item" onclick="App.closeSheet();PdfOps.sign(PdfViewer.get())"><div class="si">' + App.ico('sign') + '</div>توقيع على الصفحة</div>' +
      '<div class="sheet-item" onclick="App.closeSheet();PdfOps.mergeWith(PdfViewer.get())"><div class="si">' + App.ico('merge') + '</div>دمج مع ملف تاني</div>');
  }

  function saveAnnotated() {
    PdfOps.saveAnnotated(cur, anns, function (msg) { App.toast(msg); });
  }

  return {
    mount: mount, close: close, setMode: setMode, linkClick: linkClick,
    askSearch: askSearch, doSearch: doSearch, applyHighlight: applyHighlight,
    addNote: addNote, showNote: showNote, delNote: delNote, notesList: notesList, clearNotes: clearNotes, toggleChrome: toggleChrome,
    jump: jump, zoom: zoom, pageTools: pageTools, fav: fav, share: share,
    saveAnnotated: saveAnnotated,
    get: function () { return cur; },
    anns: function () { return anns; },
    pdf: function () { return pdf; }
  };
})();
