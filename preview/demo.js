/* عرض تجريبي للتصميم — للفحص البصري بس، مش جزء من التطبيق */

(function () {
  var q = new URLSearchParams(location.search);
  var s = q.get('s') || 'home';
  var now = Date.now();

  function fav(name, size, mime) {
    return { uri: 'demo:' + name, name: name, size: size, mime: mime, at: now };
  }

  App.state.recents = [
    fav('تقرير المشروع النهائي.pdf', 4.8 * 1024 * 1024, 'application/pdf'),
    fav('خطاب عرض شركة النيل.docx', 114 * 1024, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'),
    fav('حسابات ديسمبر.xlsx', 24 * 1024, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'),
    fav('صور التصميم.png', 3.1 * 1024 * 1024, 'image/png')
  ];
  App.state.recents[0].at = now - 40 * 60 * 1000;
  App.state.recents[1].at = now - 3 * 3600 * 1000;
  App.state.recents[2].at = now - 26 * 3600 * 1000;
  App.state.recents[3].at = now - 50 * 3600 * 1000;

  App.state.favs = [
    fav('عقد الشقة.pdf', 2.4 * 1024 * 1024, 'application/pdf'),
    fav('ميزانية 2027.xlsx', 18 * 1024, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  ];

  if (s === 'light') {
    App.state.theme = 'light';
    document.body.className = 'theme-light';
    App.render();
  } else if (s === 'pdf') {
    App.state.current = {
      kind: 'pdf', name: 'تقرير المشروع النهائي.pdf',
      demoUrl: 'sample.pdf', uri: 'demo:pdf', size: 4.8 * 1024 * 1024, mime: 'application/pdf'
    };
    App.state.favs.unshift(fav('تقرير المشروع النهائي.pdf', 4.8 * 1024 * 1024, 'application/pdf'));
    App.state.current.uri = App.state.favs[0].uri;
    App.state.screen = 'viewer';
    App.render();
  } else if (s === 'doc') {
    App.state.current = {
      kind: 'doc', name: 'خطاب عرض شركة النيل.docx',
      demoUrl: 'sample.docx', uri: 'demo:doc', size: 114 * 1024, mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    };
    App.state.screen = 'viewer';
    App.render();
  } else if (s === 'editor') {
    Editor.newDoc();
  } else if (s === 'linkpdf') {
    App.state.current = {
      kind: 'pdf', name: 'اتصال تجريبي.pdf',
      demoUrl: 'sample2.pdf', uri: 'demo:linkpdf', size: 2480, mime: 'application/pdf'
    };
    App.state.screen = 'viewer';
    App.render();
  } else if (s === 'files') {
    App.state.screen = 'files';
    App.render();
  } else if (s === 'settings') {
    App.state.screen = 'settings';
    App.render();
  } else {
    App.render();
  }
})();
