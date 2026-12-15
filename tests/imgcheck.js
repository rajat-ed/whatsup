(function () {
  'use strict';
  var CORE = window.AK_CORE, SRC = window.AK_SOURCES, CAT = window.AK_CATALOG;
  var p = new URLSearchParams(location.search);
  var list = CAT.ENTRIES.filter(function (e) { return !p.get('cat') || e.c === p.get('cat'); });
  if (p.get('ids')) { var want = p.get('ids').split(','); list = list.filter(function (e) { return want.indexOf(e.id) >= 0; }); }
  list = list.slice(+(p.get('from') || 0), p.get('to') ? +p.get('to') : undefined);
  var N = +(p.get('n') || 16), Y = new Date().getFullYear();
  var out = document.getElementById('out'), lines = [], tot = { ok: 0, bad: 0, blank: 0 };
  function blank(img) {
    var c = document.createElement('canvas'); c.width = 24; c.height = 18;
    var x = c.getContext('2d'), d;
    try { x.drawImage(img, 0, 0, 24, 18); d = x.getImageData(0, 0, 24, 18).data; } catch (er) { return false; }
    var n = 432, s = 0, q = 0, w = 0;
    for (var i = 0; i < d.length; i += 4) { var l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; s += l; q += l * l; if (l > 250) { w++; } }
    var m = s / n, sd = Math.sqrt(Math.max(0, q / n - m * m));
    return sd < 1.5 || m > 245 || w / n > 0.15;
  }
  function load(r) {
    return new Promise(function (res) {
      var img = new Image(), done = false;
      if (r.checkBlank) { img.crossOrigin = 'anonymous'; }
      var t = setTimeout(function () { if (!done) { done = true; res('timeout'); } }, 25000);
      img.onload = function () { if (done) { return; } done = true; clearTimeout(t); res(r.checkBlank && blank(img) ? 'blank' : (img.naturalWidth ? 'ok' : 'empty')); };
      img.onerror = function () { if (done) { return; } done = true; clearTimeout(t); res('error'); };
      img.src = r.thumbUrl || '';
    });
  }
  function one(e) {
    var reqs = [];
    SRC.list.forEach(function (s) {
      if (s.applies && !s.applies(e)) { return; }
      if (s.id === 'nasa-ivl') { (e.q && e.q.length ? e.q : [e.n]).slice(0, 2).forEach(function (t) { reqs.push(s.page(t, { from: Y - 6, to: Y }, 1)); }); return; }
      if (s.search) { reqs.push(s.search(e)); }
    });
    return Promise.all(reqs.map(function (q) { return Promise.resolve(q).catch(function () { return { records: [] }; }); })).then(function (all) {
      var recs = [];
      all.forEach(function (r) { recs = recs.concat((r && r.records) || []); });
      recs = CORE.dedupe(recs).filter(function (r) { var rel = CORE.relevance(r, e); r.relevance = rel.score; r.inside = !!rel.inside; return !rel.notSky && rel.score >= 0.5 && !r.inside && ['illustration', 'event'].indexOf(r.cls) < 0; });
      recs = CORE.sortRecords(recs, 'latest', Y);
      var pick = recs.slice(0, N).concat(recs.slice(N).filter(function (r) { return r.checkBlank; }));
      return Promise.all(pick.map(function (r) { return load(r).then(function (st) { return { r: r, st: st }; }); })).then(function (res) {
        var bad = res.filter(function (x) { return x.st !== 'ok'; });
        res.forEach(function (x) { if (x.st === 'ok') { tot.ok++; } else if (x.st === 'blank') { tot.blank++; } else { tot.bad++; } });
        var L = ['## ' + e.id + ' | ' + e.n + ' | checked ' + res.length + ' | not ok ' + bad.length];
        bad.forEach(function (x) { L.push('  ' + x.st.toUpperCase() + ' ' + x.r.sourceShort + ' ' + String(x.r.title).slice(0, 70) + ' <' + String(x.r.thumbUrl || '').slice(0, 110) + '>'); });
        return L.join('\n');
      });
    }).catch(function (err) { return '## ' + e.id + ' FAILED ' + err; });
  }
  var i = 0;
  function next() {
    var head = 'loaded ' + tot.ok + ' | failed ' + tot.bad + ' | blank (dropped by the page) ' + tot.blank + '\n';
    if (i >= list.length) { out.textContent = head + lines.join('\n') + '\nDONE ' + list.length; return; }
    var e = list[i++];
    one(e).then(function (txt) { lines.push(txt); out.textContent = head + lines.join('\n') + '\n… ' + i + '/' + list.length; next(); });
  }
  next();
})();
