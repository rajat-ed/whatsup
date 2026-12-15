(function () {
var out = document.getElementById('out');
function line(t) { var d = document.createElement('div'); d.textContent = t; out.appendChild(d); }
var left = 0;
function hold() { left++; }
function done() { if (--left === 0) { line('DONE'); } }
function txt(name, url, fn) {
  hold();
  var ctl = new AbortController(); setTimeout(function () { ctl.abort(); }, 20000);
  fetch(url, { signal: ctl.signal }).then(function (r) {
    return r.text().then(function (x) { line(name + ' OK ' + r.status + ' len=' + x.length + ' lm=' + r.headers.get('last-modified') + ' url=' + r.url); if (fn) { try { fn(x); } catch (e) { line('  parse ' + e); } } });
  }).catch(function (e) { line(name + ' FAIL ' + e.name + ' ' + e.message); }).then(done);
}
function items(x) { return x.split('<item>').length - 1; }
function feedCheck(name, url) { txt(name, url, function (x) { var t = []; var re = /<title>([\s\S]*?)<\/title>/g, m; while ((m = re.exec(x)) && t.length < 5) { t.push(m[1].slice(0, 60)); } line('  items=' + items(x) + ' | ' + t.join(' | ')); }); }
['https://esawebb.org', 'https://www.eso.org/public', 'https://noirlab.edu/public'].forEach(function (b, k) {
  var n = ['webb', 'eso', 'noir'][k];
  feedCheck(n + '-feed-search', b + '/images/feed/?search=nebula');
  feedCheck(n + '-feed-p2', b + '/images/feed/?page=2');
  feedCheck(n + '-arch-feed', b + '/images/archive/search/feed/?adv=&title=nebula');
  txt(n + '-html-search', b + '/images/?search=Pillars', function (x) {
    var ids = []; var re = /href="\/(?:public\/)?images\/([a-z0-9-]+)\/"/g, m; while ((m = re.exec(x)) && ids.length < 12) { if (ids.indexOf(m[1]) < 0) { ids.push(m[1]); } }
    line('  ids: ' + ids.join(','));
    var j = /var images = (\[[\s\S]*?\]);/.exec(x); line('  json-array: ' + (j ? j[1].slice(0, 400) : 'none'));
  });
  txt(n + '-html-search-p2', b + '/images/page/2/?search=nebula', function (x) { var c = (x.match(/\/images\/[a-z0-9-]+\//g) || []).length; line('  links=' + c); });
});
// SOHO: last-modified exposed?
['eit_304', 'c2', 'c3', 'hmi_igr', 'hmi_mag', 'eit_171'].forEach(function (k) {
  hold();
  var ctl = new AbortController(); setTimeout(function () { ctl.abort(); }, 15000);
  fetch('https://soho.nascom.nasa.gov/data/realtime/' + k + '/1024/latest.jpg', { method: 'HEAD', signal: ctl.signal }).then(function (r) { line('soho-head ' + k + ' ' + r.status + ' lm=' + r.headers.get('last-modified')); }, function (e) { line('soho-head ' + k + ' FAIL ' + e.message); }).then(done);
});
txt('sdo-latest-times', 'https://sdo.gsfc.nasa.gov/assets/img/latest/times.txt');
txt('helio-closest', 'https://api.helioviewer.org/v2/getClosestImage/?date=2026-12-15T00:00:00Z&sourceId=14', function (x) { line('  ' + x.slice(0, 300)); });
// alasky CORS for canvas
function corsImg(name, url) {
  hold();
  var im = new Image(); im.crossOrigin = 'anonymous';
  im.onload = function () {
    try { var c = document.createElement('canvas'); c.width = 32; c.height = 24; var g = c.getContext('2d'); g.drawImage(im, 0, 0, 32, 24); var d = g.getImageData(0, 0, 32, 24).data, s = 0, mx = 0;
      for (var i = 0; i < d.length; i += 4) { var v = d[i] + d[i + 1] + d[i + 2]; s += v; if (v > mx) { mx = v; } }
      line(name + ' CANVAS OK mean=' + (s / (d.length / 4) / 3).toFixed(1) + ' max=' + mx + ' ' + im.naturalWidth + 'x' + im.naturalHeight);
    } catch (e) { line(name + ' CANVAS TAINT ' + e.message); }
    done();
  };
  im.onerror = function () { line(name + ' IMG FAIL (cors?) ' + url); done(); };
  im.src = url;
}
var H = 'https://alasky.cds.unistra.fr/hips-image-services/hips2fits?width=600&height=450&projection=TAN&format=jpg';
corsImg('ps1-m57', H + '&hips=CDS%2FP%2FPanSTARRS%2FDR1%2Fcolor-z-zg-g&fov=0.05&ra=283.396&dec=33.029');
corsImg('legacy-m57', H + '&hips=CDS%2FP%2FDESI-Legacy-Surveys%2FDR10%2Fcolor&fov=0.05&ra=283.396&dec=33.029');
corsImg('legacy-south-hole', H + '&hips=CDS%2FP%2FDESI-Legacy-Surveys%2FDR10%2Fcolor&fov=0.1&ra=201.365&dec=-43.019');
corsImg('sdss-m57', H + '&hips=CDS%2FP%2FSDSS9%2Fcolor&fov=0.05&ra=283.396&dec=33.029');
corsImg('ps1-south', H + '&hips=CDS%2FP%2FPanSTARRS%2FDR1%2Fcolor-z-zg-g&fov=0.3&ra=201.365&dec=-43.019');
corsImg('dss-cena', H + '&hips=CDS%2FP%2FDSS2%2Fcolor&fov=0.3&ra=201.365&dec=-43.019');
corsImg('hst-m57', H + '&hips=CDS%2FP%2FHST%2FEPO&fov=0.05&ra=283.396&dec=33.029');
corsImg('epic-thumb', 'https://epic.gsfc.nasa.gov/archive/natural/2026/12/12/thumbs/epic_1b_20261212004106.jpg');
corsImg('soho', 'https://soho.nascom.nasa.gov/data/realtime/c3/1024/latest.jpg');
txt('sesame-ngc2264', 'https://cds.unistra.fr/cgi-bin/nph-sesame/-oxp/SNV?NGC%202264', function (x) { line('  ' + x.replace(/\s+/g, ' ').slice(0, 300)); });
txt('sesame-ic1396', 'https://cds.unistra.fr/cgi-bin/nph-sesame/-oxp/SNV?IC%201396', function (x) { line('  ' + x.replace(/\s+/g, ' ').slice(0, 200)); });
txt('sesame-hd', 'https://cds.unistra.fr/cgi-bin/nph-sesame/-oxp/SNV?HD%20209458', function (x) { line('  ' + x.replace(/\s+/g, ' ').slice(0, 200)); });
})();
