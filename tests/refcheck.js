/* Finds the real Wikipedia article and NASA Science page for every catalogue object, through each site's own API.
   Mode ?find lists candidates; the default mode checks the links stored in js/refs.js. */
(function () {
  'use strict';
  var E = window.AK_CATALOG.ENTRIES, out = document.getElementById('out'), st = document.getElementById('state');
  var MODE = /[?&]find\b/.test(location.search) ? 'find' : 'check';
  var JSONOUT = /[?&]json\b/.test(location.search);
  var ONLY = (/[?&]only=([^&]+)/.exec(location.search) || [])[1];
  var SUFFIX = { planets: 'planet', moons: 'moon', dwarf: 'dwarf planet', stars: 'star', constellations: 'constellation', small: 'asteroid', galaxies: 'galaxy', nebulae: 'nebula' };
  function j(u) { return fetch(u).then(function (r) { if (!r.ok) { throw new Error('HTTP ' + r.status); } return r.json(); }); }
  function wikiQuery(titles) {
    return j('https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&redirects=1&prop=pageprops|info&ppprop=disambiguation&inprop=url&titles=' + encodeURIComponent(titles.join('|')));
  }
  var PREFER = { m102: ['NGC 5866'] };
  function wikiCands(e) {
    var c = (PREFER[e.id] || []).slice(), s = SUFFIX[e.c];
    if (s) { c.push(e.n + ' (' + s + ')'); }
    if (e.c === 'small' || e.c === 'dwarf') { e.a.forEach(function (a) { if (/^\d+ /.test(a)) { c.push(a); } }); }
    c.push(e.n);
    e.a.slice(0, 4).forEach(function (a) { if (c.indexOf(a) < 0) { c.push(a); } });
    return c.slice(0, 8);
  }
  // All candidate titles go in batches of 50, one request at a time (Wikipedia limits bursts).
  function wikiAll(list) {
    var titles = [];
    list.forEach(function (e) { wikiCands(e).forEach(function (t) { if (titles.indexOf(t) < 0) { titles.push(t); } }); });
    var map = {}, red = {}, pages = {}, chunks = [];
    for (var i = 0; i < titles.length; i += 50) { chunks.push(titles.slice(i, i + 50)); }
    return chunks.reduce(function (p, ch) {
      return p.then(function () {
        return wikiQuery(ch).then(function (d) {
          var q = d.query || {};
          (q.normalized || []).forEach(function (x) { map[x.from] = x.to; });
          (q.redirects || []).forEach(function (x) { red[x.from] = x.to; });
          (q.pages || []).forEach(function (pg) { pages[pg.title] = pg; });
        });
      });
    }, Promise.resolve()).then(function () {
      var res = {};
      list.forEach(function (e) {
        var c = wikiCands(e);
        for (var k = 0; k < c.length; k++) {
          var t = map[c[k]] || c[k]; t = red[t] || t;
          var pg = pages[t];
          if (pg && !pg.missing && !pg.invalid && !(pg.pageprops && pg.pageprops.disambiguation !== undefined)) { res[e.id] = pg.title; return; }
        }
      });
      return res;
    });
  }
  var NTYPES = 'topic,mission,exoplanet,star,page';
  function clean(s) { var d = document.createElement('textarea'); d.innerHTML = s; return d.value.replace(/[\u2018\u2019]/g, "'").replace(/[\u2013\u2014]/g, '-').trim(); }
  function slugify(x) { return x.toLowerCase().replace(/[\u2013\u2014]/g, '-').replace(/['\u2019*]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function slugs(e) {
    var s = [slugify(e.n)];
    e.a.forEach(function (a) { var x = slugify(a); if (x && s.indexOf(x) < 0) { s.push(x); } });
    var m = /^m(\d+)$/.exec(e.id); if (m && s.indexOf('messier-' + m[1]) < 0) { s.push('messier-' + m[1]); }
    return s.slice(0, 10);
  }
  var JUNK = /^\/(3d-resources|apod|photojournal|astrophysics\/programs|eclips|citizen-science|about-us|learn\/basics|researchers|kids)\//;
  function nasaFind(e) {
    var sl = slugs(e);
    var bySlug = Promise.all(NTYPES.split(',').map(function (t) {
      var base = t === 'page' ? 'pages' : t;
      return j('https://science.nasa.gov/wp-json/wp/v2/' + base + '?slug=' + encodeURIComponent(sl.join(',')) + '&per_page=20&_fields=link,slug,title').then(function (r) { return r.map(function (x) { return { url: x.link, title: x.title && x.title.rendered, type: t, slug: x.slug }; }); }).catch(function () { return []; });
    }));
    var search = j('https://science.nasa.gov/wp-json/wp/v2/search?search=' + encodeURIComponent(e.n) + '&per_page=8&_fields=title,url,subtype').catch(function () { return []; });
    return Promise.all([bySlug, search]).then(function (r) {
      var hits = [].concat.apply([], r[0]).filter(function (x) { return !JUNK.test(short(x.url)); });
      hits.sort(function (a, b) { return sl.indexOf(a.slug) - sl.indexOf(b.slug); });
      var other = r[1].filter(function (x) { return !JUNK.test(short(x.url)); }).slice(0, 3);
      return { hits: hits, other: other };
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
    var W = {};
    wikiAll(list).then(function (w) { W = w; }, function (x) { W = { _err: String(x) }; }).then(function () {
      return pool(list, 4, function (e) {
        return nasaFind(e).then(function (n) {
          if (JSONOUT) { rows[e.id] = { w: W[e.id] || '', n: n.hits.map(function (x) { return x.type + ' ' + short(x.url); }) }; return; }
          rows[e.id] = e.id + ' | W: ' + (W[e.id] || W._err || 'NONE') + ' | N: ' + (n.hits.length ? n.hits.map(function (x) { return short(x.url); }).join(' , ') : '-') +
            (n.hits.length ? '' : ' | ' + n.other.map(function (x) { return clean(x.title) + ' ' + short(x.url); }).join(' ; '));
        }, function (x) { rows[e.id] = e.id + ' | N: ' + x; });
      });
    }).then(function () { if (JSONOUT) { out.textContent = JSON.stringify(rows); st.textContent = 'Done: ' + list.length; return; } out.textContent = list.map(function (e) { return rows[e.id]; }).join('\n'); st.textContent = 'Done: ' + list.length; });
  } else {
    var R = window.AK_REFS || {};
    var bad = [];
    // Wikipedia: every stored title must be an existing article under that exact title (no redirect, not a disambiguation page).
    var wl = list.filter(function (e) { return R[e.id] && R[e.id].w; }), chunks = [];
    for (var i = 0; i < wl.length; i += 50) { chunks.push(wl.slice(i, i + 50)); }
    chunks.reduce(function (p, ch) {
      return p.then(function () {
        return wikiQuery(ch.map(function (e) { return R[e.id].w; })).then(function (d) {
          var q = d.query || {}, norm = {}, red = {}, pages = {};
          (q.normalized || []).forEach(function (x) { norm[x.from] = x.to; });
          (q.redirects || []).forEach(function (x) { red[x.from] = x.to; });
          (q.pages || []).forEach(function (pg) { pages[pg.title] = pg; });
          ch.forEach(function (e) {
            var t = R[e.id].w, pg = pages[t];
            if (norm[t]) { bad.push(e.id + ' wiki ' + t + ' is spelled ' + norm[t]); }
            else if (red[t]) { bad.push(e.id + ' wiki ' + t + ' redirects to ' + red[t]); }
            else if (!pg || pg.missing || pg.invalid) { bad.push(e.id + ' wiki ' + t + ' missing'); }
            else if (pg.pageprops && pg.pageprops.disambiguation !== undefined) { bad.push(e.id + ' wiki ' + t + ' is a disambiguation page'); }
          });
        });
      });
    }, Promise.resolve()).catch(function (x) { bad.push('wiki error ' + x); }).then(function () {
      // NASA: the page's own address must come back from NASA Science's API for its slug and post type.
      return pool(list.filter(function (e) { return R[e.id] && R[e.id].n; }), 4, function (e) {
        var n = R[e.id].n, slug = n.replace(/\/$/, '').split('/').pop();
        var type = /^\/mission\//.test(n) ? 'mission' : /^\/exoplanet-catalog\//.test(n) ? 'exoplanet' : /^\/exoplanets\/star-catalog\//.test(n) ? 'star' : 'topic';
        var u = 'https://science.nasa.gov/wp-json/wp/v2/' + type + '?slug=' + encodeURIComponent(slug) + '&_fields=link';
        return j(u).catch(function () { return new Promise(function (r) { setTimeout(r, 1500); }).then(function () { return j(u); }); }).then(function (ls) {
          var links = ls.map(function (x) { return x.link; });
          if (links.indexOf('https://science.nasa.gov' + n) < 0) { bad.push(e.id + ' nasa ' + n + ' (found: ' + (links.join(', ') || 'nothing') + ')'); }
        }, function (x) { bad.push(e.id + ' nasa error ' + x); });
      });
    }).then(function () {
      var nw = list.filter(function (e) { return R[e.id] && R[e.id].w; }).length, nn = list.filter(function (e) { return R[e.id] && R[e.id].n; }).length;
      out.textContent = 'Wikipedia links: ' + nw + ' of ' + list.length + '\nNASA links: ' + nn + ' of ' + list.length + '\nProblems: ' + bad.length + '\n' + bad.join('\n');
      st.textContent = bad.length ? 'FAIL' : 'PASS';
    });
  }
})();
