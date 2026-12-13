/* مَلَفّي — محرر وورد جديد + حفظ DOCX */

var Editor = (function () {
  var root = null;
  var fileName = 'مستند جديد';

  function newDoc() {
    App.state.screen = 'editor';
    App.state.current = { kind: 'editor', name: fileName };
    render();
  }

  function render() {
    var el = document.getElementById('app');
    el.innerHTML =
      '<div class="screen" style="background:var(--bg)">' +
      '<div class="vtop">' +
      '<div class="vbtn" onclick="Editor.close()">' + App.ico('back') + '</div>' +
      '<div class="vbtn" onclick="Editor.saveDocx()">' + App.ico('save') + '</div>' +
      '<div class="vbtn" onclick="Editor.printPdf()">' + App.ico('pdf') + '</div>' +
      '<div class="vtitle-wrap"><div class="vtitle">صفحة وورد جديدة</div><div class="vsub" id="ed-sub">' + App.esc(fileName) + '</div></div>' +
      '</div>' +
      '<div class="ed-toolbar">' +
      '<div class="ed-btn" onclick="Editor.cmd(\'bold\')"><b>B</b></div>' +
      '<div class="ed-btn" onclick="Editor.cmd(\'italic\')"><i>I</i></div>' +
      '<div class="ed-btn" onclick="Editor.cmd(\'underline\')"><u>U</u></div>' +
      '<div class="ed-btn" onclick="Editor.cmd(\'formatBlock\',\'<h1>\')">H1</div>' +
      '<div class="ed-btn" onclick="Editor.cmd(\'formatBlock\',\'<h2>\')">H2</div>' +
      '<div class="ed-btn" onclick="Editor.cmd(\'formatBlock\',\'<p>\')">¶</div>' +
      '<div class="ed-btn" onclick="Editor.cmd(\'insertUnorderedList\')">•</div>' +
      '<div class="ed-btn" onclick="Editor.cmd(\'insertOrderedList\')">1.</div>' +
      '<div class="ed-btn" onclick="Editor.cmd(\'justifyRight\')">≡</div>' +
      '<div class="ed-btn" onclick="Editor.cmd(\'justifyCenter\')">≣</div>' +
      '<div class="ed-btn" onclick="Editor.cmd(\'justifyLeft\')">☰</div>' +
      '<div class="ed-btn" onclick="Editor.color(\'#111827\')" style="color:#111827;background:#fff">A</div>' +
      '<div class="ed-btn" onclick="Editor.color(\'#4F46E5\')" style="color:#4F46E5">A</div>' +
      '<div class="ed-btn" onclick="Editor.color(\'#C6FF3D\')" style="color:#9BC300">A</div>' +
      '<div class="ed-btn" onclick="Editor.link()">🔗</div>' +
      '<div class="ed-btn" onclick="Editor.cmd(\'undo\')">↶</div>' +
      '<div class="ed-btn" onclick="Editor.cmd(\'redo\')">↷</div>' +
      '</div>' +
      '<div class="ed-paper"><div class="ed-page" id="ed-page" contenteditable="true" data-ph="اكتب هنا..."></div></div>' +
      '</div>';
    var page = document.getElementById('ed-page');
    page.addEventListener('input', autosave);
    page.focus();
    var draft = localStorage.getItem('malaffi.draft');
    if (draft) { page.innerHTML = draft; App.toast('رجعت لك المسودة اللي كتبتها'); }
  }

  function autosave() {
    var page = document.getElementById('ed-page');
    if (!page) return;
    clearTimeout(autosave._t);
    autosave._t = setTimeout(function () {
      try { localStorage.setItem('malaffi.draft', page.innerHTML); } catch (e) { }
    }, 600);
  }

  function cmd(c, v) {
    document.execCommand(c, false, v || null);
    var page = document.getElementById('ed-page');
    if (page) page.focus();
    autosave();
  }

  function color(c) { cmd('foreColor', c); }

  function link() {
    App.openSheet('<div class="sheet-title">إضافة لينك</div>' +
      '<div style="padding:4px 4px 10px 4px"><input id="link-url" placeholder="https://..." style="width:100%;padding:14px;border-radius:14px;border:1px solid var(--line);background:var(--card);color:var(--text);font-family:inherit;font-size:15px;text-align:left;direction:ltr"></div>' +
      '<div class="sheet-item" onclick="Editor.addLink()"><div class="si">🔗</div>حط اللينك</div>');
    setTimeout(function () { var i = document.getElementById('link-url'); if (i) i.focus(); }, 200);
  }

  function addLink() {
    var u = ((document.getElementById('link-url') || {}).value || '').trim();
    App.closeSheet();
    if (!u) return;
    if (u.indexOf('http') !== 0) u = 'https://' + u;
    document.execCommand('createLink', false, u);
    var page = document.getElementById('ed-page');
    if (page) page.focus();
  }

  function close() {
    App.state.screen = 'home';
    App.state.current = null;
    App.go('home');
  }

  /* ---- DOCX export ---- */
  function htmlToDocx(html) {
    var zip = new JSZip();
    var body = convertBlocks(html);
    var doc = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" ' +
      'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<w:body>' + body + '<w:sectPr><w:bidi/><w:pgSz w:w="11906" w:h="16838"/>' +
      '<w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr></w:body></w:document>';
    zip.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
      '</Types>');
    zip.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
      '</Relationships>');
    zip.file('word/document.xml', doc);
    return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
  }

  function escX(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function runProps(node) {
    var rpr = '<w:rPr><w:rtl/>';
    var el = node.nodeType === 1 ? node : null;
    var bold = false, italic = false, under = false, color = null, size = null;
    var p = el;
    while (p && p.nodeName && p.nodeName.toLowerCase() !== 'body') {
      var tag = p.nodeName.toLowerCase();
      if (tag === 'b' || tag === 'strong') bold = true;
      if (tag === 'i' || tag === 'em') italic = true;
      if (tag === 'u') under = true;
      if (p.style && p.style.color) color = p.style.color;
      if (tag === 'h1') size = 36;
      if (tag === 'h2') size = 30;
      p = p.parentNode;
    }
    if (bold) rpr += '<w:b/>';
    if (italic) rpr += '<w:i/>';
    if (under) rpr += '<w:u w:val="single"/>';
    if (size) rpr += '<w:sz w:val="' + size + '"/><w:szCs w:val="' + size + '"/>';
    if (color) {
      var m = /rgb\((\d+),\s*(\d+),\s*(\d+)\)/.exec(color);
      if (m) {
        var hex = [1, 2, 3].map(function (i) { return ('0' + parseInt(m[i], 10).toString(16)).slice(-2); }).join('');
        rpr += '<w:color w:val="' + hex + '"/>';
      } else if (color.charAt(0) === '#') {
        rpr += '<w:color w:val="' + color.substring(1) + '"/>';
      }
    }
    return rpr + '</w:rPr>';
  }

  function runsOf(el) {
    var out = '';
    var kids = el.childNodes;
    for (var i = 0; i < kids.length; i++) {
      var n = kids[i];
      if (n.nodeType === 3) {
        var t = n.nodeValue;
        if (!t) continue;
        out += '<w:r>' + runProps(n.parentNode) + '<w:t xml:space="preserve">' + escX(t) + '</w:t></w:r>';
      } else if (n.nodeType === 1) {
        var tag = n.nodeName.toLowerCase();
        if (tag === 'br') { out += '<w:r><w:br/></w:r>'; continue; }
        if (tag === 'a') {
          out += '<w:r>' + runProps(n) + '<w:t xml:space="preserve">' + escX(n.textContent) + '</w:t></w:r>';
          continue;
        }
        out += runsOf(n);
      }
    }
    return out;
  }

  function para(textRuns, style) {
    return '<w:p><w:pPr><w:bidi/>' + (style ? '<w:pStyle w:val="' + style + '"/>' : '') +
      '<w:jc w:val="both"/></w:pPr>' + textRuns + '</w:p>';
  }

  function convertBlocks(html) {
    var div = document.createElement('div');
    div.innerHTML = html;
    var out = '';
    var blocks = div.children;
    if (!blocks.length) return para(runsOf(div), null);
    for (var i = 0; i < blocks.length; i++) {
      var b = blocks[i];
      var tag = b.nodeName.toLowerCase();
      if (tag === 'ul' || tag === 'ol') {
        var items = b.querySelectorAll('li');
        for (var k = 0; k < items.length; k++) {
          out += para('<w:r><w:t xml:space="preserve">' + (tag === 'ol' ? (k + 1) + '. ' : '• ') + '</w:t></w:r>' + runsOf(items[k]), null);
        }
      } else if (tag === 'h1') {
        out += para(runsOf(b), null);
      } else if (tag === 'h2') {
        out += para(runsOf(b), null);
      } else {
        out += para(runsOf(b), null);
      }
    }
    return out;
  }

  function askName(cb) {
    App.openSheet('<div class="sheet-title">اسم الملف</div>' +
      '<div style="padding:4px 4px 10px 4px"><input id="doc-name" value="' + App.esc(fileName) + '" style="width:100%;padding:14px;border-radius:14px;border:1px solid var(--line);background:var(--card);color:var(--text);font-family:inherit;font-size:15px;text-align:right"></div>' +
      '<div class="sheet-item" onclick="Editor.confirmSave()"><div class="si">' + App.ico('save') + '</div>حفظ DOCX</div>' +
      '<div class="sheet-item" onclick="Editor.confirmPrint()"><div class="si">' + App.ico('pdf') + '</div>حفظ PDF</div>');
    Editor._cb = cb;
  }

  function confirmSave() {
    var n = ((document.getElementById('doc-name') || {}).value || '').trim();
    if (n) fileName = n;
    App.closeSheet();
    saveDocx();
  }

  function confirmPrint() {
    var n = ((document.getElementById('doc-name') || {}).value || '').trim();
    if (n) fileName = n;
    App.closeSheet();
    printPdf();
  }

  function saveDocx() {
    var page = document.getElementById('ed-page');
    if (!page) return;
    var html = page.innerHTML;
    if (!html.replace(/<[^>]*>/g, '').trim()) { App.toast('الصفحة فاضية'); return; }
    if (!/^\S+$/.test(fileName) || fileName === 'مستند جديد') {
      // still fine, just use default name
    }
    htmlToDocx(html).then(function (bytes) {
      var b64 = b64encode(bytes);
      var name = fileName + '.docx';
      var res = Native.saveDownloads(name, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', b64);
      Native.saveLibrary(name, b64);
      if (String(res).indexOf('ok:') === 0) {
        App.toast('اتحفظ: ' + name + ' في التنزيلات والمكتبة');
        localStorage.removeItem('malaffi.draft');
      } else {
        App.toast('اتحفظ في مكتبة التطبيق بس (التنزيلات مش متاحة)');
        localStorage.removeItem('malaffi.draft');
      }
    }).catch(function (e) {
      App.toast('مش قادر أحفظ: ' + (e && e.message || e));
    });
  }

  function printPdf() {
    try {
      if (Native && Native.printPage) {
        App.toast('اختار «حفظ كـ PDF» من نافذة الطباعة');
        Native.printPage();
      } else {
        App.toast('التحويل لـPDF مش متاح على الجهاز ده');
      }
    } catch (e) {
      App.toast('مش قادر أطلع PDF');
    }
  }

  return {
    newDoc: newDoc, render: render, cmd: cmd, color: color, link: link, addLink: addLink,
    close: close, saveDocx: saveDocx, printPdf: printPdf,
    askName: askName, confirmSave: confirmSave, confirmPrint: confirmPrint
  };
})();
