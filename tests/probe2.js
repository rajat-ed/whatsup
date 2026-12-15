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
    return r.text().then(function (x) { line(name + ' OK ' + r.status + ' len=' + x.length + ' url=' + r.url); if (fn) { try { fn(x); } catch (e) { line('  parse ' + e); } } });
  }).catch(function (e) { line(name + ' FAIL ' + e.name + ' ' + e.message); }).then(done);
}
function arr(x) { var j = /var images = (\[[\s\S]*?\]);/.exec(x); return j ? j[1] : ''; }
[['hubble', 'https://esahubble.org'], ['hubble-www', 'https://www.esahubble.org'], ['webb', 'https://esawebb.org'], ['eso', 'https://www.eso.org/public'], ['noir', 'https://noirlab.edu/public']].forEach(function (b) {
  txt(b[0] + '-m16', b[1] + '/images/?search=Eagle+Nebula', function (x) {
    var a = arr(x); var n = (a.match(/\bid: '/g) || []).length;
    line('  n=' + n + ' | ' + a.slice(0, 600));
    var pg = /\/images\/page\/(\d+)\/\?search[^"]*/g, m, mx = 0; while ((m = pg.exec(x))) { mx = Math.max(mx, +m[1]); } line('  pages up to ' + mx);
    var tot = /(\d+)\s+(?:images|results)/i.exec(x); line('  total: ' + (tot ? tot[0] : '?'));
  });
});
txt('webb-detail', 'https://esawebb.org/images/weic2216b/', function (x) {
  var d = /Release date:[\s\S]{0,200}/.exec(x); line('  ' + (d ? d[0].replace(/\s+/g, ' ').slice(0, 200) : 'no date'));
  var de = /<div class="description">([\s\S]{0,400})/.exec(x); line('  desc: ' + (de ? de[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ') : 'none'));
});
})();
