(function () {
  var list = window.AK_CATALOG.ENTRIES.filter(function (e) { return e.sky && e.sky.t && e.sky.ra == null; });
  var out = [], i = 0, active = 0, done = 0;
  function one(e) {
    active++;
    fetch('https://cds.unistra.fr/cgi-bin/nph-sesame/-oxp/SNV?' + encodeURIComponent(e.sky.t)).then(function (r) { return r.text(); }).then(function (x) {
      var ra = /<jradeg>([-\d.]+)</.exec(x), de = /<jdedeg>([-\d.]+)</.exec(x), ot = /<otype>([^<]+)</.exec(x);
      out.push(e.id + ' ' + (ra ? (+ra[1]).toFixed(4) + ' ' + (+de[1]).toFixed(4) + ' ' + (ot ? ot[1] : '-') : 'NONE') + ' ' + e.sky.t);
    }, function () { out.push(e.id + ' FAIL ' + e.sky.t); }).then(function () { active--; done++; next(); });
  }
  function next() {
    while (active < 4 && i < list.length) { one(list[i++]); }
    if (done === list.length) { out.sort(); document.getElementById('out').textContent = out.join('\n') + '\nDONE ' + list.length; }
  }
  next();
})();
