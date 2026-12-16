/* Finds the real Wikipedia article and NASA Science page for every catalogue object, through each site's own API.
   Mode ?find lists candidates; the default mode checks the links stored in js/refs.js. */
(function () {
  'use strict';
  var E = window.AK_CATALOG.ENTRIES, out = document.getElementById('out'), st = document.getElementById('state');
  var MODE = /[?&]find\b/.test(location.search) ? 'find' : 'check';
  var ONLY = (/[?&]only=([^&]+)/.exec(location.search) || [])[1];
  var SUFFIX = { planets: 'planet', moons: 'moon', dwarf: 'dwarf planet', stars: 'star', constellations: 'constellation', small: 'asteroid', galaxies: 'galaxy', nebulae: 'nebula' };
  function j(u) { return fetch(u).then(function (r) { if (!r.ok) { throw new Error('HTTP ' + r.status); } return r.json(); }); }
  function wikiQuery(titles) {
    return j('https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&redirects=1&prop=pageprops|info&ppprop=disambiguation&inprop=url&titles=' + encodeURIComponent(titles.join('|')));
  }
  function wikiFind(e) {
    var c = [], s = SUFFIX[e.c];
    if (s) { c.push(e.n + ' (' + s + ')'); }
    if (e.c === 'small' || e.c === 'dwarf') { e.a.forEach(function (a) { if (/^\d+ /.test(a)) { c.push(a); } }); }
    c.push(e.n);
    e.a.slice(0, 4).forEach(function (a) { if (c.indexOf(a) < 0) { c.push(a); } });
    c = c.slice(0, 8);
    return wikiQuery(c).then(function (d) {
      var q = d.query || {}, map = {};
      (q.normalized || []).forEach(function (x) { map[x.from] = x.to; });
      var red = {}; (q.redirects || []).forEach(function (x) { red[x.from] = x.to; });
      var pages = {}; (q.pages || []).forEach(function (p) { pages[p.title] = p; });
      for (var i = 0; i < c.length; i++) {
        var t = map[c[i]] || c[i]; t = red[t] || t;
        var p = pages[t];
        if (p && !p.missing && !p.invalid && !(p.pageprops && p.pageprops.disambiguation !== undefined)) { return { from: c[i], title: p.title, url: p.fullurl }; }
      }
      return null;
    });
  }
  var NTYPES = 'topic,page,exoplanet,star,reference';
  function clean(s) { var d = document.createElement('textarea'); d.innerHTML = s; return d.value.replace(/[‘’]/g, "'").replace(/[–—]/g, '-').trim(); }
  function nasaFind(e) {
    var terms = [e.n]; e.a.forEach(function (a) { if (/^Messier \d+$/.test(a) && terms.indexOf(a) < 0) { terms.push(a); } });
    return Promise.all(terms.map(function (t) {
      return j('https://science.nasa.gov/wp-json/wp/v2/search?search=' + encodeURIComponent(t) + '&subtype=' + NTYPES + '&per_page=6&_fields=title,url,subtype');
    })).then(function (lists) {
      var all = [].concat.apply([], lists);
      var names = [e.n].concat(e.a).map(function (x) { return x.toLowerCase().replace(/[–—]/g, '-'); });
      var pick = all.filter(function (r) { return names.indexOf(clean(r.title).toLowerCase()) >= 0; })[0];
      return { pick: pick, all: all };
    });
  }
  function short(u) { return u.replace('https://science.nasa.gov', ''); }
  function pool(items, n, fn) {
    var i = 0, done = 0;
    return new Promise(function (res) {
      function next() {
        if (i >= items.length) { if (done === items.length) { res(); } return; }
        var it = items[i++];
        fn(it).then(function () {}, function () {}).then(function () { done++; st.textContent = done + ' / ' + items.length; if (done === items.length) { res(); } else { next(); } });
      }
      for (var k = 0; k < n; k++) { next(); }
    });
  }
  var rows = {};
  var list = ONLY ? E.filter(function (e) { return ONLY.split(',').indexOf(e.id) >= 0; }) : E;
  if (MODE === 'find') {
    pool(list, 6, function (e) {
      return Promise.all([wikiFind(e).catch(function (x) { return { err: String(x) }; }), nasaFind(e).catch(function (x) { return { err: String(x) }; })]).then(function (r) {
        var w = r[0], n = r[1];
        rows[e.id] = e.id + ' | W: ' + (w ? (w.err || w.title) : 'NONE') + ' | N: ' + (n.err ? n.err : (n.pick ? short(n.pick.url) : '-')) +
          (n.pick || n.err ? '' : ' | ' + n.all.slice(0, 4).map(function (x) { return clean(x.title) + ' ' + short(x.url); }).join(' ; '));
      });
    }).then(function () { out.textContent = list.map(function (e) { return rows[e.id]; }).join('\n'); st.textContent = 'Done: ' + list.length; });
  } else {
    var R = window.AK_REFS || {};
    var bad = [];
    pool(list, 6, function (e) {
      var r = R[e.id] || {}, jobs = [];
      if (r.w) {
        jobs.push(wikiQuery([r.w]).then(function (d) {
          var p = (d.query.pages || [])[0];
          if (!p || p.missing || (d.query.redirects && d.query.redirects.length) || (p.pageprops && p.pageprops.disambiguation !== undefined)) { bad.push(e.id + ' wiki ' + r.w); }
        }));
      }
      if (r.n) {
        var slug = r.n.replace(/\/$/, '').split('/').pop();
        jobs.push(Promise.all(NTYPES.split(',').map(function (t) {
          var base = t === 'page' ? 'pages' : t;
          return j('https://science.nasa.gov/wp-json/wp/v2/' + base + '?slug=' + encodeURIComponent(slug) + '&_fields=link').catch(function () { return []; });
        })).then(function (ls) {
          var links = [].concat.apply([], ls).map(function (x) { return x.link; });
          if (links.indexOf('https://science.nasa.gov' + r.n) < 0) { bad.push(e.id + ' nasa ' + r.n + ' (found: ' + links.join(', ') + ')'); }
        }));
      }
      return Promise.all(jobs).catch(function (x) { bad.push(e.id + ' error ' + x); });
    }).then(function () {
      var nw = list.filter(function (e) { return R[e.id] && R[e.id].w; }).length, nn = list.filter(function (e) { return R[e.id] && R[e.id].n; }).length;
      out.textContent = 'Wikipedia links: ' + nw + ' of ' + list.length + '\nNASA links: ' + nn + ' of ' + list.length + '\nProblems: ' + bad.length + '\n' + bad.join('\n');
      st.textContent = bad.length ? 'FAIL' : 'PASS';
    });
  }
})();
