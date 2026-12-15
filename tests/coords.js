(function () {
  var pre = document.getElementById('out');
  window.onerror = function (m) { pre.textContent = 'ERROR ' + m; };
  var list = window.AK_CATALOG.ENTRIES.filter(function (e) { return e.sky && e.sky.t && e.sky.ra == null; });
  var out = [], i = 0, active = 0, done = 0;
  function one(e) {
    active++;
    var ctrl = new AbortController(); var t = setTimeout(function () { ctrl.abort(); }, 15000);
    fetch('https://cds.unistra.fr/cgi-bin/nph-sesame/-oxp/SNV?' + encodeURIComponent(e.sky.t), { signal: ctrl.signal }).then(function (r) { return r.text(); }).then(function (x) {
      var ra = /<jradeg>([-\d.]+)</.exec(x), de = /<jdedeg>([-\d.]+)</.exec(x), ot = /<otype>([^<]+)</.exec(x);
      out.push(e.id + ' ' + (ra ? (+ra[1]).toFixed(4) + ' ' + (+de[1]).toFixed(4) + ' ' + (ot ? ot[1] : '-') : 'NONE') + ' ' + e.sky.t);
    }, function () { out.push(e.id + ' FAIL ' + e.sky.t); }).then(function () { clearTimeout(t); active--; done++; next(); });
  }
  function next() {
    while (active < 4 && i < list.length) { one(list[i++]); }
    pre.textContent = 'working ' + done + ' / ' + list.length;
    if (done === list.length) { out.sort(); pre.textContent = out.join('\n') + '\nDONE ' + list.length; }
  }
  next();
})();
