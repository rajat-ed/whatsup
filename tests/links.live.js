/*
  Live link check: asks the real sources for a few objects and opens every "source page" link
  the site would show. Fails if any link answers with an error or lands on a "Page not found" page.
  Needs internet access and Node 18 or later.  Run:  node tests/links.live.js
  (Not part of the normal test run, because it depends on the sources being up.)
*/
'use strict';
var path = require('path');
global.window = global;
global.localStorage = { getItem: function () { return null; }, setItem: function () {}, removeItem: function () {} };
global.sessionStorage = global.localStorage;
require(path.join(__dirname, '../js/config.js'));
require(path.join(__dirname, '../js/catalog.js'));
require(path.join(__dirname, '../js/core.js'));
require(path.join(__dirname, '../js/sources.js'));
var CAT = global.AK_CATALOG, SRC = global.AK_SOURCES;

var OBJECTS = ['m31', 'pillars', 'europa', 'jupiter'];
var PER_SOURCE = 6;

function entry(id) {
  return CAT.ENTRIES.filter(function (e) { return e.id === id || e.n.toLowerCase().indexOf(id) === 0; })[0];
}

async function check(url) {
  try {
    var res = await fetch(url, { redirect: 'follow', headers: { 'user-agent': 'whatsup-link-check' } });
    var body = res.headers.get('content-type') && /html/.test(res.headers.get('content-type')) ? await res.text() : '';
    var notFound = /<title>[^<]*(page not found|404)[^<]*<\/title>/i.test(body);
    return { ok: res.ok && !notFound, status: res.status, final: res.url, notFound: notFound };
  } catch (e) {
    return { ok: false, status: 0, error: String(e && e.message || e) };
  }
}

(async function () {
  var bad = 0, seen = 0, done = {};
  for (var i = 0; i < OBJECTS.length; i++) {
    var e = entry(OBJECTS[i]);
    if (!e) { console.log('  skip ' + OBJECTS[i] + ' (not in catalogue)'); continue; }
    var adapters = [SRC.byId['nasa-science'], SRC.byId['nasa-ivl'], SRC.byId.commons];
    for (var j = 0; j < adapters.length; j++) {
      var a = adapters[j];
      var r = await (a.search ? a.search(e) : a.page(e.n, 1));
      if (r.error) { console.log('  ' + a.short + ' did not answer for ' + e.n + ': ' + r.error); continue; }
      var recs = (r.records || []).slice(0, PER_SOURCE);
      for (var k = 0; k < recs.length; k++) {
        var u = recs[k].sourceUrl;
        if (!u || done[u]) { continue; }
        done[u] = true; seen++;
        var c = await check(u);
        if (!c.ok) { bad++; console.log('  FAIL ' + a.short + ' ' + u + ' -> ' + (c.status || c.error) + (c.notFound ? ' (Page not found)' : '') + (c.final && c.final !== u ? ' via ' + c.final : '')); }
        else { console.log('  ok   ' + a.short + ' ' + u); }
      }
    }
  }
  console.log('\n' + (seen - bad) + ' of ' + seen + ' source links open');
  process.exit(bad ? 1 : 0);
})();
