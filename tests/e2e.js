/*
  Browser tests for What's up? (Aakash ma K chha?), run with Playwright against a local copy of the site.

    npx http-server . -p 8765 -s      (in the site folder, in another terminal)
    CHROME=/path/to/chrome node tests/e2e.js

  NASA's servers are replaced by tests/fixtures/nasa-recorded.js and tests/fixtures/extra-recorded.js
  (recorded real answers from the NASA library, NASA Science and Wikimedia Commons). The APOD service
  answers with a 503 error (as it did on 14 Dec 2026), NASA Science fails on purpose for Orion searches,
  and image files are replaced by plain grey placeholders of the right size. None of this is used by the site itself.
*/
'use strict';
var path = require('path');
var pw;
try { pw = require('playwright'); } catch (e) { pw = require('/opt/node22/lib/node_modules/playwright'); }
var FIX = require('./fixtures/nasa-recorded.js');
var EXTRA = require('./fixtures/extra-recorded.js');
var BASE = process.env.BASE || 'http://127.0.0.1:8765/';
var CHROME = process.env.CHROME || undefined;

var sizes = {};
Object.keys(FIX).forEach(function (k) { FIX[k].forEach(function (it) { it.links.forEach(function (l) { sizes[l.href] = [l.width, l.height]; }); }); });

function nasaSearch(url) {
  var u = new URL(url);
  var q = (u.searchParams.get('q') || '').toLowerCase();
  var y1 = +u.searchParams.get('year_start') || 0, y2 = +u.searchParams.get('year_end') || 9999;
  var page = +u.searchParams.get('page') || 1;
  var items = (FIX[q] || []).filter(function (it) { var y = +it.data[0].date_created.slice(0, 4); return y >= y1 && y <= y2; });
  return { collection: { version: '1.1', href: url, items: page === 1 ? items : [], metadata: { total_hits: items.length } } };
}
function placeholder(url) {
  var s = sizes[url] || [800, 600];
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + s[0] + '" height="' + s[1] + '" viewBox="0 0 ' + s[0] + ' ' + s[1] + '">' +
    '<rect width="100%" height="100%" fill="#2a3038"/><circle cx="50%" cy="50%" r="' + Math.min(s[0], s[1]) / 4 + '" fill="#4a5563"/></svg>';
}

function scienceAnswer(url) {
  var q = (new URL(url).searchParams.get('search') || '').toLowerCase();
  if (/\/image-article/.test(url)) { return { status: 200, body: JSON.stringify(/andromeda|m31/.test(q) ? EXTRA.scienceArticles.andromeda : []) }; }
  if (/orion|m42/.test(q)) { return { status: 503, body: '<html><body>Service Unavailable</body></html>', type: 'text/html' }; }
  var list = EXTRA.science.andromeda;
  if (q === 'apod:') { return { status: 200, body: JSON.stringify(list.filter(function (o) { return /^APOD:/.test(o.title.rendered); })) }; }
  return { status: 200, body: JSON.stringify(/andromeda|m31/.test(q) ? list : []) };
}
function commonsAnswer(url) {
  var q = (new URL(url).searchParams.get('gsrsearch') || '').toLowerCase();
  return /andromeda|m31/.test(q) ? EXTRA.commons['andromeda galaxy'] : { batchcomplete: '' };
}

var results = [], failures = 0;
function check(name, ok, extra) {
  results.push((ok ? '  ok   ' : '  FAIL ') + name + (ok || !extra ? '' : '\n       ' + extra));
  if (!ok) { failures++; }
}

async function setup(ctx) {
  await ctx.route(/https:\/\/images-api\.nasa\.gov\/search.*/, function (route) {
    route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(nasaSearch(route.request().url())) });
  });
  await ctx.route(/https:\/\/api\.nasa\.gov\/.*/, function (route) {
    route.fulfill({ status: 503, contentType: 'text/plain', headers: { 'access-control-allow-origin': '*' }, body: 'upstream connect error or disconnect/reset before headers. reset reason: connection timeout' });
  });
  await ctx.route(/https:\/\/(images-assets\.nasa\.gov|assets\.science\.nasa\.gov|thumb\.wikimedia\.org|upload\.wikimedia\.org)\/.*/, function (route) {
    route.fulfill({ status: 200, contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: placeholder(route.request().url()) });
  });
  await ctx.route(/https:\/\/science\.nasa\.gov\/wp-json\/.*/, function (route) {
    var a = scienceAnswer(route.request().url());
    route.fulfill({ status: a.status, contentType: a.type || 'application/json', headers: { 'access-control-allow-origin': '*' }, body: a.body });
  });
  await ctx.route(/https:\/\/commons\.wikimedia\.org\/w\/api\.php.*/, function (route) {
    route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(commonsAnswer(route.request().url())) });
  });
}

async function run() {
  var browser = await pw.chromium.launch({ executablePath: CHROME });
  var errors = [];

  /* ---------------- desktop ---------------- */
  var ctx = await browser.newContext({ viewport: { width: 1366, height: 860 } });
  await setup(ctx);
  var p = await ctx.newPage();
  p.on('pageerror', function (e) { errors.push('pageerror: ' + e.message); });
  p.on('console', function (m) { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) { errors.push('console: ' + m.text()); } });

  await p.goto(BASE);
  check('home: heading and tagline', (await p.textContent('h1')).trim() === 'What\'s up?' && (await p.textContent('.hero-dev')).trim() === 'Aakash ma K chha?');
  check('page title', /^What's up\? · Aakash ma K chha\?/.test(await p.title()), await p.title());
  check('header name', (await p.textContent('.brand-text')).trim() === 'What\'s up?');
  check('home: "Designed by Rajat" in footer', /Designed by Rajat/.test(await p.textContent('footer')));
  check('home: 12 category tiles', (await p.$$('.cat')).length === 12);
  check('home: 3 picks', (await p.$$('.pick')).length === 3);
  check('home: no Latest pictures section', !(await p.$('#recentGrid')) && !/Latest pictures|APOD archive/.test(await p.textContent('#v-home')));
  check('home: no Settings button', !(await p.$('#openSettings')));
  await p.waitForTimeout(1500);
  await p.screenshot({ path: path.join(__dirname, 'shots/desktop-home.png') });

  // autocomplete
  await p.fill('#bigQ', 'andro');
  await p.waitForSelector('#bigSug li');
  var sug = await p.$$eval('#bigSug li', function (l) { return l.map(function (x) { return x.textContent; }); });
  check('autocomplete offers Andromeda Galaxy', sug.some(function (s) { return /Andromeda Galaxy/.test(s); }), sug.join(' | '));

  // ambiguous search -> chooser
  await p.fill('#bigQ', 'Andromeda');
  await p.press('#bigQ', 'Enter');
  await p.waitForSelector('.choice');
  var choices = await p.$$eval('.choice .choice-name', function (l) { return l.map(function (x) { return x.textContent; }); });
  check('"Andromeda" shows a chooser (galaxy and constellation)', choices.indexOf('Andromeda Galaxy') >= 0 && choices.indexOf('Andromeda') >= 0, choices.join(', '));
  await p.click('.choice:has-text("Andromeda Galaxy")');
  await p.waitForSelector('#grid .card:not(.skel)', { timeout: 30000 });
  check('chooser leads to ?o=m31', /\?o=m31/.test(p.url()), p.url());
  // sources answer one at a time; wait for the NASA library's answer to join the list
  await p.waitForFunction(function () { return [].some.call(document.querySelectorAll('#grid .card-title'), function (x) { return x.textContent === 'The Infrared Face of the Andromeda Galaxy'; }); }, null, { timeout: 20000 }).catch(function () {});
  var titles = await p.$$eval('#grid .card-title', function (l) { return l.map(function (x) { return x.textContent; }); });
  check('Andromeda: recorded Spitzer image is shown', titles.indexOf('The Infrared Face of the Andromeda Galaxy') >= 0, titles.join(' | '));
  await p.waitForFunction(function () { return !/searching/.test(document.getElementById('sourceStatus').textContent); }, null, { timeout: 30000 });
  var status = await p.textContent('#sourceStatus');
  check('APOD service is not asked without a key (APOD comes through NASA Science)', !/APOD/.test(status), status);
  check('source line lists NASA Science, NASA Library and Commons', /NASA Science\s*\d+/.test(status) && /NASA Library\s*\d+/.test(status) && /Commons\s*\d+/.test(status), status);
  check('source line sits below the pictures', await p.evaluate(function () { return document.getElementById('grid').getBoundingClientRect().top < document.getElementById('sourceStatus').getBoundingClientRect().top; }));
  check('desktop: filters start closed, results use the full width', !(await p.isVisible('#facetBox input')) && await p.isVisible('#openFilters'));
  check('Andromeda: newest first across sources (LOFAR 8 Dec, APOD 7 Dec, Webb 16 Nov 2026)',
    /LOFAR/.test(titles[0]) && titles[1] === 'Deep Andromeda' && titles[2] === 'AT 2025abao in the Andromeda Galaxy', titles.slice(0, 4).join(' | '));
  var subs = await p.$$eval('#grid .card-sub', function (l) { return l.slice(0, 3).map(function (x) { return x.textContent; }); });
  check('cards name their source (Commons, APOD, NASA Science)', /Commons/.test(subs[0]) && /APOD/.test(subs[1]) && /NASA Science/.test(subs[2]), subs.join(' | '));
  var credits = await p.$$eval('#grid .card-credit', function (l) { return l.map(function (x) { return x.textContent; }); });
  var nCards = (await p.$$('#grid .card')).length;
  check('cards show a credit when the source gives one, and no placeholder text otherwise', credits.length > 0 && credits.length <= nCards && !/No credit given/.test(await p.textContent('#grid')), credits.length + ' of ' + nCards);
  check('ESA Herschel credit shown on its card', credits.some(function (c) { return /^ESA\/Herschel/.test(c); }), credits.join(' | '));
  check('Webb credit shown without the "Image:" prefix', credits.some(function (c) { return /^NASA, ESA, CSA, STScI/.test(c); }), credits.join(' | '));
  check('object header is compact: pictures start within 400px of the page top (title, facts, questions)', await p.evaluate(function () { return document.querySelector('#grid .card').getBoundingClientRect().top + window.scrollY < 400; }), await p.evaluate(function () { return String(document.querySelector('#grid .card').getBoundingClientRect().top + window.scrollY); }));
  check('personal upload and old print from Commons are left out', titles.every(function (t) { return !/NGC 891|Perseus/.test(t); }), titles.join(' | '));
  check('Webb artist\'s concept is hidden (illustrations are off)', titles.indexOf('Andromeda Star Merger (Artist\'s Concept)') < 0);
  await p.screenshot({ path: path.join(__dirname, 'shots/desktop-andromeda.png') });
  check('look-further links to ESA/Hubble, ESA/Webb, ESO', (await p.$$('#further a')).length >= 3);

  // viewer, NASA Science record
  await p.click('#grid .card[data-id="nasa-science:1511804"]');
  await p.waitForSelector('#viewer:not([hidden])');
  await p.click('#vInfoBtn');
  var sinfo = await p.textContent('#vInfo');
  check('details (NASA Science): release day under its own name', /Published on NASA Science\s*16 Nov(ember)? 2026/.test(sinfo), sinfo.slice(0, 400));
  check('details (NASA Science): full credit line', /Image Processing: Alyssa Pagan \(STScI\)/.test(sinfo));
  check('details: plain note on what the picture shows, and a Copy credit button', /What you are seeing\s*Andromeda Galaxy:/.test(sinfo) && !!(await p.$('#vInfo [data-act="credit"]')), sinfo.slice(0, 300));
  await p.click('#vInfoBtn');
  await p.click('#vPresent');
  check('Present: viewer goes to the class view with only the credit caption', await p.$eval('#viewer', function (v) { return v.classList.contains('presenting'); }) && /Andromeda Galaxy ·/.test(await p.textContent('#vCap')), await p.textContent('#vCap'));
  await p.keyboard.press('p');
  check('Present: P leaves the class view', !(await p.$eval('#viewer', function (v) { return v.classList.contains('presenting'); })));
  await p.click('#vInfoBtn');
  check('NASA Science image without an article links to the image file, never an image-detail page',
    !(await p.$('#viewer a[href*="/image-detail/"]')) && /Open image at source/.test(await p.textContent('#viewer')));
  await p.click('#vInfoBtn');
  await p.keyboard.press('Escape');
  await p.click('#grid .card[data-id="nasa-science:1532275"]');
  await p.waitForSelector('#viewer:not([hidden])');
  await p.click('#vInfoBtn');
  check('APOD on NASA Science links to its article page',
    !!(await p.$('#viewer a[href="https://science.nasa.gov/image-article/apod-2026-december-7-deep-andromeda/"]')),
    (await p.$$eval('#viewer a', function (l) { return l.map(function (x) { return x.href; }); })).join(' | '));
  await p.click('#vInfoBtn');
  await p.keyboard.press('Escape');
  // viewer, Commons record
  await p.click('#grid .card[data-id="commons:204740211"]');
  await p.waitForSelector('#viewer:not([hidden])');
  await p.click('#vInfoBtn');
  var cinfo = await p.textContent('#vInfo');
  check('details (Commons): date as written, licence, ESA release page', /Date, as written on Commons\s*28 Jan(uary)? 2013/.test(cinfo) && /CC BY-SA 3\.0 igo/.test(cinfo) && !!(await p.$('#vInfo a[href="https://www.esa.int/media/cool-andromeda-en-374938"]')), cinfo.slice(0, 500));
  await p.click('#vInfoBtn');
  await p.keyboard.press('Escape');

  // viewer, NASA library record
  await p.click('#grid .card[data-id="nasa-ivl:PIA26276"]');
  await p.waitForSelector('#viewer:not([hidden])');
  await p.waitForFunction(function () { var i = document.getElementById('vImg'); return i.complete && !i.classList.contains('v-hide'); });
  var pct0 = await p.textContent('#vPct');
  await p.click('#vIn'); await p.click('#vIn');
  var pct1 = await p.textContent('#vPct');
  check('viewer: zoom in changes the zoom level', parseInt(pct1, 10) > parseInt(pct0, 10), pct0 + ' -> ' + pct1);
  var t0 = await p.$eval('#vImg', function (i) { return i.style.transform; });
  var box = await p.$eval('#vStage', function (s) { var r = s.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await p.mouse.move(box.x, box.y); await p.mouse.down(); await p.mouse.move(box.x - 150, box.y - 60, { steps: 5 }); await p.mouse.up();
  var t1 = await p.$eval('#vImg', function (i) { return i.style.transform; });
  check('viewer: dragging pans the zoomed image', t0 !== t1, t0 + ' / ' + t1);
  await p.click('#vFit');
  check('viewer: Fit returns to the whole image', !(await p.$eval('#viewer', function (v) { return v.classList.contains('zoomed'); })));
  await p.click('#vInfoBtn');
  var info = await p.textContent('#vInfo');
  check('details: date shown under the source\'s own name', /Date created \(NASA library\)\s*9 May 2024/.test(info), info.slice(0, 300));
  check('details: missing observation date says "Not provided by source"', /Date the observation was made\s*Not provided by source/.test(info));
  check('details: credit line verbatim', /NASA\/JPL-Caltech/.test(info));
  check('details: link to the source page', !!(await p.$('#vInfo a[href="https://images.nasa.gov/details/PIA26276"]')));
  await p.screenshot({ path: path.join(__dirname, 'shots/desktop-viewer.png') });
  await p.keyboard.press('Escape');
  check('viewer closes with Escape', await p.$eval('#viewer', function (v) { return v.hidden; }));

  // Europa: illustrations hidden by default, filters, URL state
  await p.goto(BASE + '?o=europa');
  await p.waitForSelector('#grid .card:not(.skel)', { timeout: 30000 });
  await p.waitForFunction(function () { return !document.getElementById('hiddenNote').hidden; });
  var hidden = await p.textContent('#hiddenNote');
  check('Europa: artist illustrations are hidden and counted', /\d+ illustrations?/.test(hidden), hidden);
  var badges = await p.$$eval('#grid .badge', function (l) { return l.map(function (x) { return x.textContent; }); });
  check('Europa: no illustration cards by default', badges.indexOf('Artist illustration') < 0, badges.join(', '));
  check('Europa: diagram and simulation badges shown', badges.indexOf('Diagram or chart') >= 0 && badges.indexOf('Simulation or model') >= 0, badges.join(', '));
  var n0 = (await p.$$('#grid .card')).length;
  await p.click('#hiddenNote [data-show="ill"]');
  var n1 = (await p.$$('#grid .card')).length;
  check('one click shows the illustrations, each labelled', n1 > n0 && (await p.$$('#grid .b-illustration')).length === n1 - n0, n0 + ' -> ' + n1);
  check('that choice is kept in the address', /ill=1/.test(p.url()), p.url());
  await p.click('#openFilters');
  await p.waitForTimeout(300);
  await p.check('#facetBox input[data-f="typ"][value="diagram"]');
  await p.click('#closeFilters');
  await p.waitForTimeout(300);
  var n2 = (await p.$$('#grid .card')).length;
  check('image type filter: only diagrams', n2 === 2, 'got ' + n2);
  check('filter kept in the address', /typ=diagram/.test(p.url()), p.url());
  await p.reload();
  await p.waitForSelector('#grid .card:not(.skel)', { timeout: 30000 });
  check('reloading the address restores the filters', (await p.$$('#grid .card')).length === 2 && await p.isChecked('#facetBox input[data-f="typ"][value="diagram"]') && /Diagram/.test(await p.textContent('#activeFilters')));
  await p.click('#activeFilters [data-k="all"]');
  await p.selectOption('#sort', 'resolution');
  var firstTitle = await p.textContent('#grid .card .card-title');
  check('sort by largest image puts a 3840 × 2160 image first', /Science Objectives/.test(firstTitle), firstTitle);
  await p.screenshot({ path: path.join(__dirname, 'shots/desktop-europa.png') });

  // Orion Nebula: newest window is empty, older years load by themselves; the mural is not shown
  await p.goto(BASE + '?q=Orion+Nebula');
  await p.waitForSelector('#grid .card:not(.skel)', { timeout: 30000 });
  check('typed name is turned into ?o=m42', /\?o=m42/.test(p.url()), p.url());
  // Survey cards show at once, so wait for the older NASA years to arrive.
  await p.waitForFunction(function () { return Array.prototype.some.call(document.querySelectorAll('#grid .card-title'), function (x) { return x.textContent === 'Orion Nebula in Infrared'; }); }, null, { timeout: 20000 }).catch(function () {});
  titles = await p.$$eval('#grid .card-title', function (l) { return l.map(function (x) { return x.textContent; }); });
  check('Orion Nebula: older years loaded automatically', titles.indexOf('Orion Nebula in Infrared') >= 0, titles.join(' | '));
  check('Orion Nebula: the school mural is not shown', titles.indexOf('Elements of the Dream') < 0);
  await p.waitForFunction(function () { return !/searching/.test(document.getElementById('sourceStatus').textContent); }, null, { timeout: 30000 });
  check('a source that fails gets its own "Try again" while the others still show',
    !!(await p.$('#sourceStatus [data-retry="nasa-science"]')) && titles.length > 0, await p.textContent('#sourceStatus'));

  // nonsense
  await p.goto(BASE + '?q=qwzxv+plork');
  await p.waitForSelector('#objHead h1');
  check('nonsense: says it is not in the index', /not in the index/.test(await p.textContent('#objHead')));
  await p.click('#objHead a.btn');
  await p.waitForSelector('#empty:not([hidden])', { timeout: 30000 });
  check('nonsense text search: "No images found"', /No images found/.test(await p.textContent('#empty')));

  // M87 chooser, browse, index, about
  await p.goto(BASE + '?q=M87');
  await p.waitForSelector('.choice');
  check('"M87" asks galaxy or black hole', (await p.$$('.choice')).length === 2);
  await p.goto(BASE + '?browse=constellations');
  check('browse: constellations listed with objects to find', (await p.$$('#browseList .entry')).length > 10 && (await p.$$('#browseList .objs a')).length > 10);
  await p.goto(BASE + '?index');
  await p.fill('#indexFilter', 'saptarishi');
  check('index filter finds Ursa Major by its Nepali name', /Ursa Major/.test(await p.textContent('#indexList')));
  // teaching content: quick facts, questions, tours
  await p.goto(BASE + '?o=jupiter');
  await p.waitForSelector('.facts');
  check('Jupiter page shows quick facts', /142,984 km/.test(await p.textContent('.facts')) && (await p.$$('.facts > div')).length <= 4);
  check('Jupiter page offers its next tour stop, Saturn', await p.$eval('.rel', function (n) { return /Next: Saturn/.test(n.textContent); }));
  check('"Think about it" starts closed and opens on click', !(await p.$eval('.think', function (d) { return d.open; })) && (await p.click('.think summary'), await p.$eval('.think', function (d) { return d.open; })) && (await p.$$('.think li')).length === 3);
  await p.goto(BASE + '?tours');
  check('tours page lists every tour with numbered steps', (await p.$$('.tour')).length >= 6 && (await p.$$('#tour-solar .tour-step')).length === 11);
  check('tours page marks Tours in the menu', await p.$eval('.nav a[data-nav="tours"]', function (a) { return a.getAttribute('aria-current') === 'page'; }));
  await p.click('#tour-solar .tour-step:has-text("Mercury")');
  await p.waitForSelector('.obj-name');
  check('a tour step opens that object', /\?o=mercury/.test(p.url()));
  await p.goto(BASE + '?about');
  check('about page has "Designed by Rajat"', /Designed by Rajat/.test(await p.textContent('#v-about')));
  await p.fill('#keyInput', 'test-key-123');
  await p.click('#keySave');
  check('about page saves a NASA key in this browser', /Saved/.test(await p.textContent('#keyState')) && await p.evaluate(function () { return localStorage.getItem('ak:apodKey') === 'test-key-123'; }));
  await p.click('#keyClear');
  check('about page removes the key', await p.evaluate(function () { return !localStorage.getItem('ak:apodKey'); }));
  await ctx.close();

  /* ---------------- phone ---------------- */
  var mctx = await browser.newContext({ viewport: { width: 375, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await setup(mctx);
  var m = await mctx.newPage();
  m.on('pageerror', function (e) { errors.push('mobile pageerror: ' + e.message); });
  await m.goto(BASE);
  await m.waitForTimeout(500);
  var overflow = await m.evaluate(function () { return document.documentElement.scrollWidth - window.innerWidth; });
  check('phone: home page has no sideways scrolling', overflow <= 0, 'overflow ' + overflow);
  await m.screenshot({ path: path.join(__dirname, 'shots/phone-home.png'), fullPage: true });
  await m.goto(BASE + '?o=europa&ill=1');
  await m.waitForSelector('#grid .card:not(.skel)', { timeout: 30000 });
  overflow = await m.evaluate(function () { return document.documentElement.scrollWidth - window.innerWidth; });
  check('phone: results page has no sideways scrolling', overflow <= 0, 'overflow ' + overflow);
  check('phone: two cards per row', await m.evaluate(function () { var c = document.querySelectorAll('#grid .card'); return c.length > 1 && c[0].getBoundingClientRect().top === c[1].getBoundingClientRect().top; }));
  check('phone: filters are behind a button', await m.isVisible('#openFilters') && !(await m.isVisible('#facetBox input')));
  await m.screenshot({ path: path.join(__dirname, 'shots/phone-results.png') });
  await m.tap('#openFilters');
  await m.waitForTimeout(300);
  check('phone: filter drawer opens', await m.isVisible('#facetBox input[data-f="typ"]'));
  await m.screenshot({ path: path.join(__dirname, 'shots/phone-filters.png') });
  await m.tap('#facetBox input[data-f="typ"][value="simulation"]');
  await m.tap('#closeFilters');
  await m.waitForTimeout(300);
  check('phone: filter applied after closing the drawer', (await m.$$('#grid .card')).length === 2);
  await m.tap('#grid .card');
  await m.waitForSelector('#viewer:not([hidden])');
  await m.waitForFunction(function () { var i = document.getElementById('vImg'); return i.complete && !i.classList.contains('v-hide'); });
  var vis = await m.evaluate(function () {
    return ['vClose', 'vInfoBtn', 'vPrev', 'vNext', 'vIn', 'vOut'].every(function (id) { var r = document.getElementById(id).getBoundingClientRect(); return r.width > 30 && r.right <= window.innerWidth && r.bottom <= window.innerHeight; });
  });
  check('phone: viewer buttons are on screen and big enough to tap', vis);
  // double tap to zoom
  var st = await m.$eval('#vStage', function (s) { var r = s.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await m.touchscreen.tap(st.x, st.y); await m.waitForTimeout(80); await m.touchscreen.tap(st.x, st.y);
  await m.waitForTimeout(200);
  check('phone: double tap zooms in', await m.$eval('#viewer', function (v) { return v.classList.contains('zoomed'); }));
  await m.tap('#vInfoBtn');
  await m.waitForTimeout(200);
  check('phone: details open as a bottom panel', await m.isVisible('#vInfo'));
  await m.screenshot({ path: path.join(__dirname, 'shots/phone-viewer.png') });
  await mctx.close();

  await browser.close();
  check('no script errors', errors.length === 0, errors.join('\n       '));
  console.log(results.join('\n'));
  console.log('\n' + (results.length - failures) + ' passed, ' + failures + ' failed');
  process.exit(failures ? 1 : 0);
}
require('fs').mkdirSync(path.join(__dirname, 'shots'), { recursive: true });
run().catch(function (e) { console.log(results.join('\n')); console.error('ERROR', e.message); process.exit(1); });
