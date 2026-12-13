/* مَلَفّي — أدوات PDF: حفظ التعديلات، لف، ترتيب، دمج، فورم، توقيع */

var PdfOps = (function () {

  function loadBytes(cur) {
    if (cur.libPath && cur.b64) return Promise.resolve(b64decode(cur.b64));
    return fetch('https://malaffi.local/file/' + cur.id).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.arrayBuffer();
    }).then(function (buf) { return new Uint8Array(buf); });
  }

  function baseName(n) {
    return String(n || 'ملف').replace(/\.[^.]+$/, '');
  }

  function noteImage(text) {
    var canvas = document.createElement('canvas');
    var w = 520, h = 180;
    canvas.width = w; canvas.height = h;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#8B5CF6';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    ctx.fillStyle = '#111827';
    ctx.font = '22px sans-serif';
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    var words = String(text).split(/\s+/);
    var line = '';
    var y = 40;
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > w - 40 && line) {
        ctx.fillText(line, w - 20, y);
        line = words[i];
        y += 32;
        if (y > h - 30) break;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, w - 20, y);
    return canvas.toDataURL('image/png');
  }

  function saveAnnotated(cur, anns, cb) {
    if (!cur || cur.kind !== 'pdf') { if (cb) cb('الملف مش PDF'); return; }
    var hasAny = false;
    Object.keys(anns || {}).forEach(function (k) {
      var a = anns[k];
      if ((a.highlights && a.highlights.length) || (a.strokes && a.strokes.length) || (a.notes && a.notes.length)) hasAny = true;
    });
    if (!hasAny) { if (cb) cb('مفيش تعديلات تحفظ'); return; }
    if (cb) cb('بحفظ التعديلات...');
    loadBytes(cur).then(function (bytes) {
      return PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true });
    }).then(function (doc) {
      var pages = doc.getPages();
      var tasks = [];
      Object.keys(anns).forEach(function (k) {
        var idx = parseInt(k, 10) - 1;
        var page = pages[idx];
        if (!page) return;
        var size = page.getSize();
        var a = anns[k];
        (a.highlights || []).forEach(function (h) {
          page.drawRectangle({
            x: h.x * size.width,
            y: size.height - (h.y + h.h) * size.height,
            width: h.w * size.width,
            height: h.h * size.height,
            color: PDFLib.rgb(0.85, 1, 0.35),
            opacity: 0.45,
            blendMode: PDFLib.BlendMode.Multiply
          });
        });
        (a.strokes || []).forEach(function (s) {
          for (var i = 1; i < s.pts.length; i++) {
            var p1 = s.pts[i - 1], p2 = s.pts[i];
            page.drawLine({
              start: { x: p1.x * size.width, y: size.height - p1.y * size.height },
              end: { x: p2.x * size.width, y: size.height - p2.y * size.height },
              thickness: 1.8,
              color: PDFLib.rgb(0.31, 0.42, 1)
            });
          }
        });
        (a.notes || []).forEach(function (n, i) {
          page.drawCircle({
            x: n.x * size.width,
            y: size.height - n.y * size.height,
            size: 9,
            color: PDFLib.rgb(0.545, 0.36, 0.965)
          });
          tasks.push(PDFLib.PDFDocument.load && null);
          var img = noteImage(n.text);
          var p = doc.embedPng(img).then(function (png) {
            page.drawImage(png, {
              x: Math.min(size.width - 200, n.x * size.width),
              y: Math.max(10, size.height - n.y * size.height - 70),
              width: 190,
              height: 65,
              opacity: 0.96
            });
          }).catch(function () { });
          tasks.push(p);
        });
      });
      return Promise.all(tasks).then(function () { return doc.save(); });
    }).then(function (out) {
      var b64 = b64encode(out);
      var name = baseName(cur.name) + '-معدل.pdf';
      var res = Native.saveDownloads(name, 'application/pdf', b64);
      Native.saveLibrary(name, b64);
      if (cb) cb(String(res).indexOf('ok:') === 0 ? 'اتحفظ: ' + name : 'اتحفظ في مكتبة التطبيق');
    }).catch(function (e) {
      if (cb) cb('مش قادر أحفظ: ' + (e && e.message || e));
    });
  }

  function saveCopy(doc, name, cb) {
    doc.save().then(function (out) {
      var b64 = b64encode(out);
      var res = Native.saveDownloads(name, 'application/pdf', b64);
      Native.saveLibrary(name, b64);
      if (cb) cb(String(res).indexOf('ok:') === 0 ? 'اتحفظ: ' + name : 'اتحفظ في مكتبة التطبيق');
    }).catch(function (e) {
      if (cb) cb('مش قادر أحفظ: ' + (e && e.message || e));
    });
  }

  function rotate(cur) {
    if (!cur) return;
    App.toast('بلف الصفحات...');
    loadBytes(cur).then(function (b) { return PDFLib.PDFDocument.load(b, { ignoreEncryption: true }); })
      .then(function (doc) {
        doc.getPages().forEach(function (p) {
          var ang = (p.getRotation().angle + 90) % 360;
          p.setRotation(PDFLib.degrees(ang));
        });
        saveCopy(doc, baseName(cur.name) + '-ملفوف.pdf', function (m) { App.toast(m); });
      }).catch(function (e) { App.toast('مش قادر: ' + (e && e.message || e)); });
  }

  function pageList(cur) {
    if (!cur) return;
    loadBytes(cur).then(function (b) { return PDFLib.PDFDocument.load(b, { ignoreEncryption: true }); })
      .then(function (doc) {
        var n = doc.getPageCount();
        var html = '<div class="sheet-title">ترتيب الصفحات (' + n + ')</div>' +
          '<div class="small-note" style="padding:0 6px 10px 6px">دوس على الصفحة عشان تشيلها من النسخة الجديدة، والترتيب بيتحفظ زي ما هو.</div>';
        for (var i = 1; i <= n; i++) {
          html += '<div class="sheet-item" id="pgitem' + i + '" onclick="PdfOps.togglePage(' + i + ')">' +
            '<div class="si">' + i + '</div>صفحة ' + i + '</div>';
        }
        html += '<div class="sheet-item" onclick="PdfOps.applyPages(\'' + encodeURIComponent(baseName(cur.name)) + '\')"><div class="si">' + App.ico('save') + '</div>حفظ النسخة</div>';
        App.openSheet(html);
        PdfOps._doc = doc;
        PdfOps._removed = {};
      }).catch(function (e) { App.toast('مش قادر أفتح الملف: ' + (e && e.message || e)); });
  }

  function togglePage(i) {
    PdfOps._removed = PdfOps._removed || {};
    PdfOps._removed[i] = !PdfOps._removed[i];
    var el = document.getElementById('pgitem' + i);
    if (el) el.style.opacity = PdfOps._removed[i] ? 0.35 : 1;
  }

  function applyPages(nameEnc) {
    var doc = PdfOps._doc;
    var removed = PdfOps._removed || {};
    var total = doc.getPageCount();
    var keep = [];
    for (var i = 1; i <= total; i++) if (!removed[i]) keep.push(i - 1);
    if (!keep.length) { App.toast('لازم تسيب صفحة واحدة على الأقل'); return; }
    var out = PDFLib.PDFDocument.create();
    out.copyPages(doc, keep).then(function (pages) {
      pages.forEach(function (p) { out.addPage(p); });
      App.closeSheet();
      saveCopy(out, decodeURIComponent(nameEnc) + '-نسخة.pdf', function (m) { App.toast(m); });
    }).catch(function (e) { App.toast('مش قادر: ' + (e && e.message || e)); });
  }

  function mergeWith(cur) {
    App.state.pendingPick = 'merge2';
    PdfOps._first = cur;
    App.toast('اختار الملف التاني للدمج');
    Native.pickFile('application/pdf');
  }

  function startMerge() {
    App.state.pendingPick = 'merge1';
    App.toast('اختار أول ملف PDF');
    Native.pickFile('application/pdf');
  }

  function doMerge(a, b) {
    App.toast('بدمج الملفين...');
    loadBytes(a).then(function (ba) {
      return loadBytes(b).then(function (bb) {
        return Promise.all([
          PDFLib.PDFDocument.load(ba, { ignoreEncryption: true }),
          PDFLib.PDFDocument.load(bb, { ignoreEncryption: true })
        ]);
      });
    }).then(function (docs) {
      var out = PDFLib.PDFDocument.create();
      return out.copyPages(docs[0], docs[0].getPageIndices()).then(function (p1) {
        p1.forEach(function (p) { out.addPage(p); });
        return out.copyPages(docs[1], docs[1].getPageIndices());
      }).then(function (p2) {
        p2.forEach(function (p) { out.addPage(p); });
        saveCopy(out, 'ملف-مدموج.pdf', function (m) { App.toast(m); });
      });
    }).catch(function (e) { App.toast('مش قادر أدمج: ' + (e && e.message || e)); });
  }

  function fillForm(cur) {
    loadBytes(cur).then(function (b) { return PDFLib.PDFDocument.load(b, { ignoreEncryption: true }); })
      .then(function (doc) {
        var form = doc.getForm();
        var fields = form.getFields();
        var texts = fields.filter(function (f) { return f.constructor.name === 'PDFTextField'; });
        if (!texts.length) {
          App.toast('الملف ده مفيش فيه خانات فورم');
          return;
        }
        var html = '<div class="sheet-title">تعبئة الفورم (' + texts.length + ' خانة)</div>';
        texts.slice(0, 12).forEach(function (f, i) {
          html += '<div style="padding:6px 4px"><div class="set-sub" style="margin-bottom:6px">' + App.esc(f.getName()) + '</div>' +
            '<input id="ff' + i + '" style="width:100%;padding:12px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--text);font-family:inherit;font-size:14px;text-align:right"></div>';
        });
        html += '<div class="sheet-item" onclick="PdfOps.applyForm()"><div class="si">' + App.ico('save') + '</div>حفظ النسخة المليانة</div>';
        App.openSheet(html);
        PdfOps._form = form;
        PdfOps._formDoc = doc;
        PdfOps._fields = texts.slice(0, 12);
        PdfOps._cur = cur;
      }).catch(function (e) { App.toast('مش قادر: ' + (e && e.message || e)); });
  }

  function applyForm() {
    var form = PdfOps._form;
    var fields = PdfOps._fields;
    if (!form) return;
    fields.forEach(function (f, i) {
      var v = ((document.getElementById('ff' + i) || {}).value || '').trim();
      if (v) {
        try { f.setText(v); } catch (e) { }
      }
    });
    try { form.updateFieldAppearances(); } catch (e) { }
    App.closeSheet();
    if (!PdfOps._formDoc) { App.toast('مش قادر أحفظ الفورم'); return; }
    saveCopy(PdfOps._formDoc, 'فورم-مليان.pdf', function (m) { App.toast(m); });
  }

  function sign(cur) {
    if (!cur) return;
    App.toast('ارسم توقيعك بإصبعك على الصفحة، وبعدها احفظ نسخة');
    if (window.PdfViewer) PdfViewer.setMode('pen');
  }

  App.pickHooks.merge1 = function (obj) {
    PdfOps._first = obj;
    App.state.pendingPick = 'merge2';
    App.toast('اختار الملف التاني');
    Native.pickFile('application/pdf');
  };
  App.pickHooks.merge2 = function (obj) {
    var a = PdfOps._first;
    App.state.pendingPick = null;
    if (a && obj) doMerge(a, obj);
  };

  return {
    saveAnnotated: saveAnnotated, rotate: rotate, pageList: pageList,
    togglePage: togglePage, applyPages: applyPages,
    mergeWith: mergeWith, startMerge: startMerge, doMerge: doMerge,
    fillForm: fillForm, applyForm: applyForm, sign: sign
  };
})();
