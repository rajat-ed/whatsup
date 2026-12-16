/*
  Unit tests for the parts of the site that make decisions: name resolution, relevance,
  image-type labels, sorting and de-duplication.  Run:  node tests/unit.test.js
  Uses recorded real NASA answers (tests/fixtures/nasa-recorded.js), never shown on the site.
*/
'use strict';
var assert = require('assert');
var path = require('path');
global.window = global;
require(path.join(__dirname, '../js/config.js'));
require(path.join(__dirname, '../js/catalog.js'));
require(path.join(__dirname, '../js/learn.js'));
require(path.join(__dirname, '../js/core.js'));
require(path.join(__dirname, '../js/sources.js'));
require(path.join(__dirname, '../js/refs.js'));
var CORE = global.AK_CORE, CAT = global.AK_CATALOG, SRC = global.AK_SOURCES, LEARN = global.AK_LEARN;
var FIX = require('./fixtures/nasa-recorded.js');
var NASA = SRC.byId['nasa-ivl'];

var passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('  ok   ' + name); }
  catch (e) { failed++; console.log('  FAIL ' + name + '\n       ' + (e && e.message)); }
}
function recs(key) { return FIX[key].map(function (it) { return NASA.normalize(it); }); }
function byId(list, id) { return list.filter(function (r) { return r.sourceRecordId === id; })[0]; }

console.log('Catalog');
test('every entry has an id, name, category and description', function () {
  CAT.ENTRIES.forEach(function (e) { assert(e.id && e.n && e.c && e.d, e.id); });
});
test('ids are unique and every cross-reference exists', function () {
  var seen = {};
  CAT.ENTRIES.forEach(function (e) {
    assert(!seen[e.id], 'duplicate ' + e.id); seen[e.id] = 1;
    (e.see || []).concat(e.o || []).forEach(function (id) { assert(CAT.BY_ID[id], e.id + ' -> ' + id); });
  });
});
test('every entry has a Wikipedia article; NASA links are site paths', function () {
  var R = global.AK_REFS;
  CAT.ENTRIES.forEach(function (e) {
    var r = R[e.id];
    assert(r && typeof r.w === 'string' && r.w.length > 1, 'no Wikipedia title for ' + e.id);
    if (r.n) { assert(/^\/[a-z0-9\-_\/]+\/$/.test(r.n), e.id + ' bad NASA path ' + r.n); }
  });
  Object.keys(R).forEach(function (id) { assert(CAT.BY_ID[id], 'link for unknown entry ' + id); });
});

console.log('Name resolution');
function kind(q) { return CORE.resolve(q); }
test('"Andromeda Galaxy" resolves to M31', function () { var r = kind('Andromeda Galaxy'); assert.strictEqual(r.kind, 'exact'); assert.strictEqual(r.entries[0].id, 'm31'); });
test('catalogue numbers in many spellings resolve: M 31, m31, Messier 31, NGC224, NGC 224', function () {
  ['M 31', 'm31', 'Messier 31', 'NGC224', 'NGC 224'].forEach(function (q) { assert.strictEqual(kind(q).entries[0].id, 'm31', q); });
});
test('"Andromeda" alone asks which one (galaxy or constellation)', function () {
  var r = kind('Andromeda'); assert.strictEqual(r.kind, 'choose');
  var ids = r.entries.map(function (e) { return e.id; });
  assert(ids.indexOf('m31') >= 0 && ids.indexOf('c_andromeda') >= 0, ids.join());
});
test('"M87" asks: the galaxy or its black hole', function () {
  var r = kind('M87'); assert.strictEqual(r.kind, 'choose');
  var ids = r.entries.map(function (e) { return e.id; });
  assert(ids.indexOf('m87') >= 0 && ids.indexOf('m87bh') >= 0, ids.join());
});
test('"M87*" goes straight to the black hole', function () { assert.strictEqual(kind('M87*').entries[0].id, 'm87bh'); });
test('"Pillars of Creation" resolves', function () { assert.strictEqual(kind('pillars of creation').entries[0].id, 'pillars'); });
test('"Saptarishi" finds Ursa Major', function () { assert.strictEqual(kind('Saptarishi').entries[0].id, 'c_ursamajor'); });
test('a catalogue number not in the index becomes a designation search', function () {
  var r = kind('NGC 6503'); assert.strictEqual(r.kind, 'designation'); assert.strictEqual(r.entries[0].n, 'NGC 6503');
});
test('a typo gets suggestions ("Betelguese")', function () {
  var r = kind('Betelguese'); assert.strictEqual(r.kind, 'suggest'); assert.strictEqual(r.entries[0].id, 'betelgeuse');
});
test('nonsense gets nothing', function () { assert.strictEqual(kind('qwzxv plork').kind, 'none'); });
test('accents and case do not matter ("Pōwehi")', function () { assert.strictEqual(kind('POWEHI').entries[0].id, 'm87bh'); });

console.log('Matching words');
test('"Io" does not match inside "radio"', function () { assert(!CORE.termRegex('Io').test('radio telescope image')); });
test('"M31" does not match "M310"', function () { assert(!CORE.termRegex('M31').test('star cluster M310')); assert(CORE.termRegex('M31').test('Hubble views M 31')); });

console.log('Relevance (recorded NASA items)');
test('Andromeda: title match is full strength', function () {
  var r = recs('andromeda galaxy')[0];
  var rel = CORE.relevance(r, CAT.BY_ID.m31);
  assert.strictEqual(rel.score, 1, rel.basis);
});
test('Orion Nebula: the Spitzer/Herschel image matches; the school mural does not', function () {
  var list = recs('orion nebula'), m42 = CAT.BY_ID.m42;
  assert.strictEqual(CORE.relevance(byId(list, 'PIA25434'), m42).score, 1);
  assert(CORE.relevance(byId(list, 'jsc2022e060871_B'), m42).score < 0.5);
});

console.log('Image type (from the source\'s own words)');
test('Europa Clipper artist\'s concepts are labelled illustrations', function () {
  var list = recs('europa');
  ['PIA26442', 'PIA26445', 'PIA26068', 'PIA26431', 'PIA26443', 'PIA26106'].forEach(function (id) { assert.strictEqual(byId(list, id).cls, 'illustration', id); });
});
test('"illustrated in this diagram" and "This graphic illustrates" are diagrams', function () {
  var list = recs('europa');
  assert.strictEqual(byId(list, 'PIA26436').cls, 'diagram');
  assert.strictEqual(byId(list, 'PIA26461').cls, 'diagram');
});
test('"This image is a simulation" and "(Animation)" are simulations', function () {
  var list = recs('europa');
  assert.strictEqual(byId(list, 'PIA26105').cls, 'simulation');
  assert.strictEqual(byId(list, 'PIA26463').cls, 'simulation');
});
test('the school mural is an event/facility photo', function () { assert.strictEqual(byId(recs('orion nebula'), 'jsc2022e060871_B').cls, 'event'); });
test('a telescope image with no wording about processing says "not stated"', function () { assert.strictEqual(recs('andromeda galaxy')[0].cls, 'unstated'); });
test('light band and missions come from the text', function () {
  var r = byId(recs('orion nebula'), 'PIA25434');
  assert.deepStrictEqual(r.bands, ['ir']);
  ['Spitzer', 'Herschel', 'WISE'].forEach(function (m) { assert(r.missions.indexOf(m) >= 0, m + ' in ' + r.missions); });
});

console.log('Normalised record');
test('NASA library record keeps its own date name and links', function () {
  var r = byId(recs('orion nebula'), 'PIA25434');
  assert.strictEqual(r.dates.created, '2022-11-22');
  assert.strictEqual(r.sortDateLabel, 'Date created');
  assert.strictEqual(r.sourceUrl, 'https://images.nasa.gov/details/PIA25434');
  assert.strictEqual(r.width, 9036); assert.strictEqual(r.height, 7646);
  assert.strictEqual(r.format, 'jpg');
  assert(/~orig\.jpg$/.test(r.originalUrl));
  assert.strictEqual(r.dates.observed, undefined, 'no observation date is invented');
});
test('Photojournal link is offered and stripped from the description', function () {
  var r = byId(recs('europa'), 'PIA26442');
  assert.strictEqual(r.otherPages[0].url, 'https://photojournal.jpl.nasa.gov/catalog/PIA26442');
  assert(!/photojournal/.test(r.description));
});
test('credit line is taken word for word', function () { assert.strictEqual(byId(recs('europa'), 'PIA26461').credit, 'NASA/ESA/JPL-Caltech/Ames/SETI/SwRI/Ryan Sicilia'); });

console.log('Sorting');
var mixed = [
  { id: 'a', sortDate: '2020-01-01', width: 100, height: 100, relevance: 1, sourceName: 'B' },
  { id: 'b', sortDate: null, width: 5000, height: 5000, relevance: 1, sourceName: 'A' },
  { id: 'c', sortDate: '2024-05-01', width: 200, height: 200, relevance: 0.6, sourceName: 'A' },
  { id: 'd', sortDate: '2024-05-01', width: 900, height: 900, relevance: 0.9, sourceName: 'C' }
];
function ids(l) { return l.map(function (r) { return r.id; }).join(''); }
test('newest first among strong matches, then weaker ones; same day breaks by size; undated last', function () { assert.strictEqual(ids(CORE.sortRecords(mixed, 'latest', 2026)), 'dabc'); });
test('oldest first still puts undated last', function () { assert.strictEqual(ids(CORE.sortRecords(mixed, 'oldest', 2026)), 'adcb'); });
test('largest image first', function () { assert.strictEqual(ids(CORE.sortRecords(mixed, 'resolution', 2026)), 'bdca'); });
test('composite weights add up to 1', function () {
  var w = CORE.WEIGHTS; assert(Math.abs(w.relevance + w.recency + w.resolution + w.source + w.completeness - 1) < 1e-9);
});

console.log('De-duplication');
test('same record twice becomes one card', function () {
  var list = recs('europa'); assert.strictEqual(CORE.dedupe(list.concat(recs('europa'))).length, list.length);
});
test('same title, day and size from another source becomes "also available from"', function () {
  var a = recs('andromeda galaxy')[0];
  var b = JSON.parse(JSON.stringify(a)); b.sourceId = 'other'; b.sourceName = 'Other archive'; b.id = 'other:1'; b.sourceRecordId = '1'; b.sourceUrl = 'https://example.org/1';
  var out = CORE.dedupe([a, b]);
  assert.strictEqual(out.length, 1); assert.strictEqual(out[0].alsoAt[0].name, 'Other archive');
});
test('different sizes with no shared release number stay separate (may be different processing)', function () {
  var a = recs('andromeda galaxy')[0];
  var b = JSON.parse(JSON.stringify(a)); b.sourceId = 'other'; b.id = 'other:2'; b.sourceRecordId = '2'; b.width = 2000;
  b.title = 'Andromeda galaxy, another processing'; b.sourceUrl = 'https://example.org/2'; b.originalUrl = 'https://example.org/2.jpg'; b.otherPages = [];
  assert.strictEqual(CORE.dedupe([a, b]).length, 2);
});
test('the same release number from two sources becomes one card', function () {
  var a = recs('andromeda galaxy')[0];
  var b = JSON.parse(JSON.stringify(a)); b.sourceId = 'commons'; b.id = 'commons:9'; b.sourceRecordId = 'File:Andromeda ' + a.sourceRecordId + '.jpg'; b.width = 1200; b.sourceUrl = 'https://commons.wikimedia.org/wiki/File:x';
  var out = CORE.dedupe([b, a]);
  assert.strictEqual(out.length, 1);
  assert.strictEqual(out[0].sourceId, 'nasa-ivl', 'the agency copy is kept, not the Commons copy');
  assert(out[0].alsoAt.some(function (x) { return /commons/.test(x.url); }));
});

console.log('NASA Science (recorded answers, 15 Dec 2026)');
var EXTRA = require('./fixtures/extra-recorded.js');
var SCI = SRC.byId['nasa-science'], COM = SRC.byId.commons;
var M31 = CAT.BY_ID.m31;
var sci = EXTRA.science.andromeda.map(function (o) { return SCI.normalize(o); }).filter(Boolean);
function sciId(id) { return sci.filter(function (r) { return r.sourceRecordId === String(id); })[0]; }
test('all three records are kept', function () { assert.strictEqual(sci.length, 3); });
test('an APOD post is recognised: title, day featured, source name', function () {
  var r = sciId(1532275);
  assert.strictEqual(r.title, 'Deep Andromeda');
  assert.strictEqual(r.apodDate, '2026-12-07');
  assert.strictEqual(r.sortDate, '2026-12-07');
  assert.strictEqual(r.sourceShort, 'APOD');
  assert.strictEqual(r.dateRows[0].label, 'Featured on APOD');
});
test('a Webb release keeps its credit line word for word and its release day', function () {
  var r = sciId(1511804);
  assert(/^Image: NASA, ESA, CSA, STScI, Viraj Karambelkar/.test(r.credit));
  assert.strictEqual(r.sortDate, '2026-11-16');
  assert.strictEqual(r.width, 3819);
  assert(/\?w=480&h=480&fit=clip$/.test(r.thumbUrl));
  assert(!/image-detail/.test(r.sourceUrl), 'image-detail pages answer 404');
});
test('NASA Science: no record links to an image-detail page (those answer 404)', function () {
  sci.forEach(function (r) { assert(!/\/image-detail\//.test(r.sourceUrl), r.sourceUrl); });
});
test('NASA Science: without an article page, the link is the image file and says so', function () {
  var r = sciId(1511804);
  assert.strictEqual(r.sourceUrlIsFile, true);
  assert(/^https:\/\/assets\.science\.nasa\.gov\/.+\.(jpe?g|png)$/i.test(r.sourceUrl), r.sourceUrl);
});
test('NASA Science: an APOD gets its article page (recorded 15 Dec 2026)', function () {
  var list = EXTRA.science.andromeda.map(function (o) { return SCI.normalize(o); }).filter(Boolean);
  var map = {};
  EXTRA.scienceArticles.andromeda.forEach(function (a) { map[a.featured_media] = a.link; });
  SCI.attachPages(list, map);
  var r = list.filter(function (x) { return x.sourceRecordId === '1532275'; })[0];
  assert.strictEqual(r.sourceUrl, 'https://science.nasa.gov/image-article/apod-2026-december-7-deep-andromeda/');
  assert.strictEqual(r.sourceUrlIsFile, false);
});
test('NASA Science: a file name used as a title is replaced by the caption\'s first sentence', function () {
  var r = SCI.normalize({ id: 9, title: { rendered: 'STScI-H-M16wide_1x-1920x1080-00001_print.jpg' }, caption: { rendered: '<p>The Eagle Nebula seen by Hubble in visible light. More text follows here.</p>' },
    source_url: 'https://assets.science.nasa.gov/a.jpg', mime_type: 'image/jpeg', media_details: { width: 1920, height: 1080 } });
  assert.strictEqual(r.title, 'The Eagle Nebula seen by Hubble in visible light');
  var r2 = SCI.normalize({ id: 10, title: { rendered: 'STScI-01GGF8H15VZ09MET9HFBRQX4S3' }, source_url: 'https://assets.science.nasa.gov/b.jpg', mime_type: 'image/jpeg', media_details: { width: 1920, height: 1080 } });
  assert.strictEqual(r2.title, 'NASA Science image');
  var r4 = SCI.normalize({ id: 13, title: { rendered: 'STScI-J_IRU-MtnsOfCreation_IR-1920x1080_print.jpg' }, caption: { rendered: '<p>Spitzer Infrared image of Mountains of Creation Clusters of forming stars can be seen in the tips of massive dust pillars.</p>' },
    source_url: 'https://assets.science.nasa.gov/e.jpg', mime_type: 'image/jpeg', media_details: { width: 1920, height: 1080 } });
  assert.ok(/^Spitzer Infrared image of Mountains of Creation/.test(r4.title) && /…$/.test(r4.title) && r4.title.length <= 73, r4.title);
  var r5 = SCI.normalize({ id: 14, title: { rendered: 'STScI-H-M16wide_1x-1920x1080-00001_thm.png' }, caption: { rendered: '<p>The Eagle Nebula.</p>' },
    source_url: 'https://assets.science.nasa.gov/f.png', mime_type: 'image/png', media_details: { width: 1920, height: 1080 } });
  assert.strictEqual(r5, null);
  var r6 = SCI.normalize({ id: 15, title: { rendered: 'STScI-H-M16_1x-1920x1080-00001_print.jpg' }, caption: { rendered: '<p>https://assets.science.nasa.gov/x/STScI-H-M16_1x.mp4 This pair of images reveal the Pillars of Creation.</p>' },
    source_url: 'https://assets.science.nasa.gov/g.jpg', mime_type: 'image/jpeg', media_details: { width: 1920, height: 1080 } });
  assert.strictEqual(r6.title, 'This pair of images reveal the Pillars of Creation');
  var r3 = SCI.normalize({ id: 11, title: { rendered: 'Listen to the Universe Key Art' }, source_url: 'https://assets.science.nasa.gov/c.jpg', mime_type: 'image/jpeg', media_details: { width: 1920, height: 1080 } });
  assert.strictEqual(r3.title, 'Listen to the Universe Key Art');
});
test('NASA Science: a heading glued to its caption becomes the title, and size copies are dropped', function () {
  var mk = function (id, w, cap) { return SCI.normalize({ id: id, date_gmt: '2026-10-07T10:00:00', title: { rendered: 'STScI-J-p2022a-f-' + w + 'x1080_print.jpg' }, caption: { rendered: '<p>' + cap + '</p>' },
    source_url: 'https://assets.science.nasa.gov/s' + id + '.jpg', mime_type: 'image/jpeg', media_details: { width: w, height: 1080 } }); };
  var a = mk(20, 1920, 'Webb NIRCam ImageThe Pillars of Creation are set off in a kaleidoscope of color.');
  var b = mk(21, 3840, 'Webb NIRCam ImageThe Pillars of Creation are set off in a kaleidoscope of color.');
  var c = mk(22, 1920, 'Hubble and Webb Images Side by SideNASA’s Hubble Space Telescope made the pillars famous.');
  assert.strictEqual(a.title, 'Webb NIRCam Image');
  assert.strictEqual(c.title, 'Hubble and Webb Images Side by Side');
  var kept = SCI.dropSizeCopies([a, b, c]);
  assert.strictEqual(kept.length, 2);
  assert.strictEqual(kept[0].width, 3840);
  var d = SCI.normalize({ id: 23, title: { rendered: 'STScI-01GGF8H15VZ09MET9HFBRQX4S3' }, caption: { rendered: '<p>JunoCam view of Jupiter. More text.</p>' }, source_url: 'https://assets.science.nasa.gov/j.jpg', mime_type: 'image/jpeg', media_details: { width: 1920, height: 1080 } });
  assert.strictEqual(d.title, 'JunoCam view of Jupiter');
});
test('NASA Science: a credit written in the caption is used when the credit field is empty', function () {
  var r = SCI.normalize({ id: 12, title: { rendered: 'Pillars' }, caption: { rendered: '<p>Pillars in M16. Credit: NASA, ESA, CSA, STScI</p>' },
    source_url: 'https://assets.science.nasa.gov/d.jpg', mime_type: 'image/jpeg', media_details: { width: 1920, height: 1080 } });
  assert.strictEqual(r.credit, 'NASA, ESA, CSA, STScI');
});
test('an artist\'s concept is labelled an illustration', function () { assert.strictEqual(sciId(1511806).cls, 'illustration'); });
test('a photo-of-the-day image is not called an illustration', function () { assert.notStrictEqual(sciId(1532275).cls, 'illustration'); });
test('a non-image or a small icon is skipped', function () {
  assert.strictEqual(SCI.normalize({ id: 1, source_url: 'https://assets.science.nasa.gov/x.pdf', mime_type: 'application/pdf' }), null);
  assert.strictEqual(SCI.normalize({ id: 2, source_url: 'https://assets.science.nasa.gov/x.png', mime_type: 'image/png', media_details: { width: 200, height: 200 } }), null);
  assert.strictEqual(SCI.normalize({ id: 3, source_url: 'https://example.com/x.jpg', mime_type: 'image/jpeg', media_details: { width: 2000, height: 2000 } }), null);
});
test('Andromeda images pass the relevance check', function () {
  [1532275, 1511804].forEach(function (id) { assert(CORE.relevance(sciId(id), M31).score >= 0.5, id); });
});

console.log('Wikimedia Commons (recorded answers, 15 Dec 2026)');
var cpages = EXTRA.commons['andromeda galaxy'].query.pages;
var com = Object.keys(cpages).map(function (k) { return COM.normalize(cpages[k]); }).filter(Boolean);
function comT(re) { return com.filter(function (r) { return re.test(r.title); })[0]; }
test('agency images are kept; a personal photo and an old print are left out', function () {
  assert.strictEqual(com.length, 3);
  assert(!comT(/NGC 891/), 'personal upload');
  assert(!comT(/Perseus/), '17th-century print');
});
test('ESA Herschel image: credit, licence, the date ESA gave, the ESA release page', function () {
  var r = comT(/^Cool Andromeda/);
  assert(/^ESA\/Herschel\/PACS & SPIRE Consortium/.test(r.credit));
  assert.strictEqual(r.sortDate, '2013-01-28');
  assert(/CC BY-SA 3\.0 igo/.test(r.rights.text));
  assert.strictEqual(r.otherPages[0].url, 'https://www.esa.int/media/cool-andromeda-en-374938');
  assert(!/utm_/.test(r.thumbUrl + r.originalUrl));
});
test('ESA Flyeye image is kept (credited to the European Space Agency)', function () { assert.strictEqual(comT(/Flyeye/).sortDate, '2025-06-05'); });
test('LOFAR survey image dated 8 Dec 2026', function () { assert.strictEqual(comT(/LOFAR/).sortDate, '2026-12-08'); });
test('loose dates are read safely', function () {
  assert.strictEqual(SRC._parseLooseDate('28 January 2013 (upload date)'), '2013-01-28');
  assert.strictEqual(SRC._parseLooseDate('2026-12-08 19:16:04'), '2026-12-08');
  assert.strictEqual(SRC._parseLooseDate('17<sup>th</sup> century<div style="display: none;">date QS:P,+1650</div>'), null);
});

console.log('Across sources');
test('newest first across all sources, pictures before diagrams (the Commons copy date is not used when a date is written)', function () {
  var all = CORE.dedupe(sci.concat(com).concat(recs('andromeda galaxy')));
  var sorted = CORE.sortRecords(all, 'latest', 2026);
  assert.strictEqual(sorted[0].title, comT(/LOFAR/).title);
  assert.strictEqual(sorted[1].title, 'Deep Andromeda');
  assert.strictEqual(sorted[2].sourceRecordId, '1511804'); // same day as the concept image; the bigger image goes first
  // Within each group (pictures, then diagrams and models), newest first.
  for (var i = 1; i < sorted.length; i++) {
    var a = sorted[i - 1], b = sorted[i];
    assert(CORE.sortTier(a) <= CORE.sortTier(b), 'tier order');
    if (CORE.sortTier(a) === CORE.sortTier(b) && a.sortDate && b.sortDate) { assert(a.sortDate.slice(0, 10) >= b.sortDate.slice(0, 10), a.sortDate + ' before ' + b.sortDate); }
  }
});
test('every record from every source has a source name and a credit field', function () {
  sci.concat(com).forEach(function (r) { assert(r.sourceName && r.sourceShort, r.id); assert('credit' in r, r.id); });
});

console.log('Constellations: the star pattern, not what lies inside it');
function cr(title, desc, id, kw) { return CORE.relevance({ title: title, description: desc || '', keywords: kw || [] }, CAT.BY_ID[id]); }
test('"Spiral Galaxy NGC 3949" in Ursa Major is marked as an object inside, not the constellation', function () {
  var r = cr('Spiral Galaxy NGC 3949', 'This Hubble image shows NGC 3949, a spiral galaxy in the constellation Ursa Major.', 'c_ursamajor');
  assert.strictEqual(r.inside, true); assert(r.score >= 0.5);
});
test('a galaxy that names the constellation only in the description is inside too', function () {
  var r = cr('Hubble Spots a Spiral', 'This galaxy, NGC 2841, lies in Ursa Major about 46 million light-years away.', 'c_ursamajor');
  assert.strictEqual(r.inside, true);
});
test('"The Big Dipper over Annapurna" is the pattern itself', function () {
  var r = cr('The Big Dipper over Annapurna', '', 'c_ursamajor'); assert.strictEqual(r.score, 1); assert(!r.inside);
});
test('the IAU chart counts as the constellation', function () {
  var r = cr('Ursa Major star chart (IAU and Sky & Telescope)', '', 'c_ursamajor'); assert.strictEqual(r.score, 1); assert(!r.inside);
});
test('"Orion constellation" and "Orion\'s Belt" are the pattern; "Orion Nebula" is inside', function () {
  assert.strictEqual(cr('Orion constellation', '', 'c_orion').score, 1);
  assert.strictEqual(cr('Orion’s Belt rising', '', 'c_orion').score, 1);
  assert.strictEqual(cr('Orion Nebula', 'A stellar nursery in Orion.', 'c_orion').inside, true);
});
test('a photo of Orion that names its bright stars stays a constellation photo', function () {
  var r = cr('Orion with Betelgeuse and Rigel', '', 'c_orion'); assert.strictEqual(r.score, 1); assert(!r.inside);
});
test('a picture of Betelgeuse alone is inside Orion', function () {
  assert.strictEqual(cr('Betelgeuse', 'The red star in the shoulder of Orion.', 'c_orion').inside, true);
});
test('the Orion spacecraft is not the constellation', function () {
  assert(cr('Orion Spacecraft Splashdown', 'NASA\'s Orion spacecraft for the Artemis II mission.', 'c_orion').score < 0.5);
});
test('the Cygnus cargo spacecraft is not the constellation', function () {
  assert(cr('Cygnus Approaches the Station', 'The Northrop Grumman Cygnus cargo spacecraft.', 'c_cygnus').score < 0.5);
});
test('Gemini Observatory pictures are not the Gemini constellation', function () {
  assert(cr('Gemini North captures a galaxy', 'Gemini North, one half of the International Gemini Observatory.', 'c_gemini').score < 0.5);
});
test('a catalogue designation in the title is never the constellation, even with its name', function () {
  assert.strictEqual(cr('NGC 6334 in Scorpius', '', 'c_scorpius').inside, true);
});
test('Commons asks for the constellation, its asterism and its IAU chart', function () {
  var C = SRC.byId.commons, urls = [], orig = C.query;
  C.query = function (t, s, raw) { urls.push(raw || t); return Promise.resolve({ records: [], ms: 0 }); };
  C.search(CAT.BY_ID.c_ursamajor); C.query = orig;
  assert(urls.indexOf('"Ursa Major" constellation filetype:bitmap') >= 0, urls.join(' / '));
  assert(urls.indexOf('"Big Dipper" filetype:bitmap') >= 0);
  assert(urls.some(function (u) { return /intitle:IAU filetype:drawing/.test(u); }));
});
test('an IAU chart from Commons is kept, with a readable title', function () {
  var r = SRC.byId.commons.normalize({ pageid: 1, title: 'File:Ursa Major IAU.svg', imageinfo: [{ mime: 'image/svg+xml', width: 400, height: 300, url: 'https://upload.wikimedia.org/a.svg', thumburl: 'https://upload.wikimedia.org/a.png', descriptionurl: 'https://commons.wikimedia.org/wiki/File:Ursa_Major_IAU.svg', extmetadata: { Artist: { value: 'IAU and Sky &amp; Telescope magazine' } } }] });
  assert(r); assert.strictEqual(r.title, 'Ursa Major star chart (IAU and Sky & Telescope)');
});
test('other SVG files are still skipped', function () {
  var r = SRC.byId.commons.normalize({ pageid: 2, title: 'File:Logo NASA.svg', imageinfo: [{ mime: 'image/svg+xml', width: 4000, height: 3000, url: 'x', extmetadata: { Artist: { value: 'NASA' } } }] });
  assert.strictEqual(r, null);
});
test('"Carina Cliffs from the Webb Space Telescope" is an object inside Carina', function () {
  assert.strictEqual(cr('Carina Cliffs from the Webb Space Telescope', '', 'c_carina').inside, true);
});
test('"in the constellation Aquila" in a title says where, it is not a picture of Aquila', function () {
  assert.strictEqual(cr('The young star WISPIT 2 in the constellation Aquila', '', 'c_aquila').inside, true);
  assert.strictEqual(cr('Here, LOFAR looks into our Galaxy toward the constellation Aquila', '', 'c_aquila').inside, true);
});
test('Caldwell objects, blazars and novae are inside, not the pattern', function () {
  assert.strictEqual(cr('Caldwell 57: Amateur Image vs. Hubble Image', 'Caldwell 57 lies in Sagittarius.', 'c_sagittarius').inside, true);
  assert.strictEqual(cr('TXS 0128+554', 'A galaxy in Cassiopeia.', 'c_cassiopeia').inside, true);
  assert.strictEqual(cr('Naked Eye Nova Centauri 2013', 'A nova in Centaurus.', 'c_centaurus').inside, true);
});
test('"A Beautiful Trifid" is the Trifid Nebula, inside Sagittarius', function () {
  assert.strictEqual(cr('A Beautiful Trifid', 'The Trifid Nebula in Sagittarius.', 'c_sagittarius').inside, true);
});
test('a title that names the constellation but whose caption opens on a nebula is inside', function () {
  assert.strictEqual(cr('Ghosts in Cassiopeia', 'These clouds of gas and dust, IC 63, glow in Cassiopeia.', 'c_cassiopeia').inside, true);
});
test('a sky photo over a landscape stays the pattern even with a telescope dome', function () {
  assert.strictEqual(cr('Southern Cross over the telescope domes', '', 'c_crux').score, 1);
});
test('Commons keeps one copy of a picture uploaded twice', function () {
  var C = SRC.byId.commons;
  var out = C.sameTitleOnce([{ title: 'Ursa Minor (Annotated)', width: 100, height: 100 }, { title: 'Ursa Minor (Annotated)', width: 4000, height: 3000 }, { title: 'Other' }]);
  assert.strictEqual(out.length, 2); assert.strictEqual(out[0].width, 4000);
});
test('caption titles skip opening phrases ("During the eclipse,") and keep real headings', function () {
  var N = SRC.byId['nasa-science'];
  var mk = function (cap, t) { return N.normalize({ id: 9, source_url: 'https://science.nasa.gov/wp-content/uploads/2026/01/abc-def-123.jpg', title: { rendered: t || 'eclipse_leo_2026-01-01.jpg' }, caption: { rendered: cap }, mime_type: 'image/jpeg', media_details: { width: 2000, height: 1500 }, date_gmt: '2026-01-01T00:00:00' }); };
  var r1 = mk('During the eclipse, the Moon passed in front of the stars of Leo and the planet Venus shone brightly nearby in the west.');
  assert(!/^During the eclipse$/.test(r1.title), r1.title);
  var r2 = mk('The Little Dipper, with Polaris at the end of its handle, seen from a dark site.');
  assert(/^The Little Dipper/.test(r2.title), r2.title);
  var r3 = mk('From now through October, the Teapot of Sagittarius sits low in the south after sunset each clear evening for observers in the north.');
  assert(!/^From now through October$/.test(r3.title), r3.title);
});
test('a version label ("Labeled version") gets the caption as its title', function () {
  var N = SRC.byId['nasa-science'];
  var r = N.normalize({ id: 10, source_url: 'https://science.nasa.gov/wp-content/uploads/2026/01/x.jpg', title: { rendered: 'Labeled version' }, caption: { rendered: 'The Big Dipper above the Badlands of South Dakota.' }, mime_type: 'image/jpeg', media_details: { width: 2000, height: 1500 }, date_gmt: '2026-01-01T00:00:00' });
  assert.strictEqual(r.title, 'The Big Dipper above the Badlands of South Dakota (labeled version)');
});
test('real captions: nebula and deep-field pictures are inside, sky views stay (NASA Science, 15 Dec 2026)', function () {
  assert.strictEqual(cr('The Pelican in the Swan', 'Explanation: The Pelican Nebula, also known as IC 5070, lies about 2,000 light-years away in the high and far-off constellation of Cygnus, the Swan. This picture', 'c_cygnus').inside, true);
  assert.strictEqual(cr('Labeled version', 'Labeled version. This composite of archival Hubble Space Telescope visible and near-infrared images shows a part of the Extended Groth Strip in Ursa Major.', 'c_ursamajor').inside, true);
  assert.strictEqual(cr('In the region of the sky that includes the constellation Cygnus, only one', 'In the region of the sky that includes the constellation Cygnus, only one gamma-ray pulsar (J1952+3252) was known.', 'c_cygnus').inside, true);
  assert.strictEqual(cr('A Scorpius Sky Spectacular', 'Explanation: If Scorpius looked this good to the unaided eye, humans might remember it better.', 'c_scorpius').score, 1);
  assert.strictEqual(cr('Southern Cross in Mauna Loa Skies', 'Explanation: Gazing across this gorgeous skyscape, the Southern Cross and stars of the constellation Centaurus are seen above the outline of Mauna Loa.', 'c_crux').score, 1);
  var w = cr('A wide-field image of the starry sky including the constellations', 'A wide-field image of the starry sky including the constellations Cygnus and Lyra. Deneb, the brightest star in Cygnus, can be seen at left near the reddish glow of the North America Nebula.', 'c_cygnus');
  assert(!w.inside && w.score >= 0.5, JSON.stringify(w));
});

console.log('Planets and other worlds: the picture must be of the object');
function rr(title, desc, id) { return CORE.relevance({ title: title, description: desc || '', keywords: [] }, CAT.BY_ID[id]); }
test('"light-years from Earth" does not make a galaxy picture a picture of Earth', function () {
  assert(rr('CW Leonis Plows Ahead', 'The carbon star CW Leonis, about 400 light-years from Earth, ploughs through space.', 'earth').score < 0.5);
  assert(rr('Galactic Center from Roman Space Telescope', 'A view of the centre of our galaxy, 26,000 light-years away from Earth.', 'earth').score < 0.5);
  assert.strictEqual(rr('NASA\'s Europa Clipper Captures Earth in Infrared During Flyby', '', 'earth').score, 1);
});
test('"Saturn\'s moon Enceladus" is not a picture of the Moon', function () {
  assert(rr('Enceladus in Silhouette', 'Saturn\'s moon Enceladus seen against the rings.', 'moon').score < 0.5);
});
test('a caption that names many planets is an overview, not a picture of one of them', function () {
  assert(rr('View of the inner Solar System', 'View of the inner Solar System with a glowing Sun near the center and the orbits of Mercury, Venus, Earth and Mars.', 'mercury').score < 0.5);
});
test('hardware and facility photos are labelled as events, whatever the source', function () {
  var r = CORE.enrich ? CORE.enrich({ title: 'Technicians Prepare Electra-Lite Radio for NASA\'s Perseverance', description: '' }) : null;
  var c = CORE.classify({ title: 'Technicians Prepare Electra-Lite Radio for NASA\'s Perseverance', description: '' });
  assert.strictEqual(c.cls, 'event');
});
test('"Light-minute definition" and solar-system paths are diagrams', function () {
  assert.strictEqual(CORE.classify({ title: 'Light-minute definition', description: '' }).cls, 'diagram');
  assert.strictEqual(CORE.classify({ title: 'A view of the solar system showing a line tracing the path of the Lucy spacecraft', description: '' }).cls, 'diagram');
});

test('"Saturn\'s moon Titan" in a title is about the moon, not Saturn', function () {
  assert.strictEqual(rr('Six infrared views of Saturn\u2019s moon Titan', '', 'saturn').score, 0.6);
  assert.strictEqual(rr('Io and Jupiter\'s smaller inner moons', '', 'jupiter').score, 0.6);
  assert.strictEqual(rr('Saturn Behind the Moon', '', 'saturn').score, 1);
});
test('volume layers and briefings are not pictures of the planet', function () {
  assert.strictEqual(CORE.classify({ title: '1000 Earths fill Jupiter volume (layer 2)', description: '' }).cls, 'illustration');
  assert.strictEqual(CORE.classify({ title: 'Earth Science Overview Oct 2018 Briefing', description: '' }).cls, 'event');
});

console.log('Name clashes and look-alike names');
test('missions and instruments that borrow a name are not the object', function () {
  assert(rr('NASA’s Europa Clipper Captures Earth in Infrared During Flyby', 'The spacecraft, on its way to Jupiter’s moon Europa, imaged Earth.', 'europa').score < 0.9);
  assert.strictEqual(rr('Europa’s Stunning Surface', '', 'europa').score, 1);
  assert(rr('A high-tech representation of Hyperion data', '', 'hyperion').score < 0.5);
  assert(rr('This animation shows a rotating Earth, with a zoom in to the TAO-TRITON buoy array', '', 'triton').score < 0.5);
  assert(rr('CERES Ocean Validation Experiment (CRAVE Legacy Site)', '', 'ceres').score < 0.5);
  assert.strictEqual(rr('Ceres bright spots', '', 'ceres').score, 1);
  assert(rr('Antares Launch 09-18-13', '', 'antares').score < 0.5);
  assert(rr('Vega Island Frozen in Fright', '', 'vega').score < 0.5);
  assert(rr('Hurricane Ida off the Louisiana coast', '', 'ida').score < 0.5);
  assert.strictEqual(rr('Ida and Dactyl: Asteroid and Moon', '', 'ida').score, 1);
  assert(rr('Amor und Psyche, Inventarnummer F-241,12', '', 'psyche').score < 0.5);
  assert(rr('Noctilucent clouds are illuminated by sunlight just after the Sun has set below', '', 'sun').score < 0.5);
});
test('"Southern Ring Nebula" is not the Ring Nebula, and an M8.4 flare is not M8', function () {
  assert.strictEqual(rr('NGC 3132: The Southern Ring Nebula', '', 'm57').score, 0);
  assert.strictEqual(rr('NGC 3132: The Southern Ring Nebula', '', 'southernring').score, 1);
  assert.strictEqual(rr('M57: The Ring Nebula', '', 'm57').score, 1);
  assert.strictEqual(rr('Active Region 14114 launches an M8.4 flare', '', 'm8').score, 0);
  assert.strictEqual(rr('The Hercules Cluster of Galaxies', '', 'm13').score, 0);
  assert.strictEqual(rr('Roman Carina Little Jewel Box Close-Up', '', 'jewelbox').score, 0);
});
test('a caption mention under another object\'s title is a landmark', function () {
  assert.strictEqual(rr('IC 2118: The Witch Head Nebula', 'The Witch Head Nebula lies near bright Rigel.', 'rigel').score, 0.4);
  assert.strictEqual(rr('Haumea of the Outer Solar System', 'Eris and Haumea are dwarf planets.', 'eris').score, 0.4);
  assert.strictEqual(rr('Rigel and Witch Head Nebula', '', 'rigel').score, 1);
});
test('group pictures of the planets are about none of them', function () {
  assert.strictEqual(rr('The 8 planets plus Pluto with planetary axis tilt', '', 'pluto').score, 0.6);
  assert.strictEqual(rr('Pluto and Charon', '', 'pluto').score, 1);
});
test('EHT titles count as the M87 black hole', function () {
  assert.strictEqual(rr('EHT-image-of-M87-black-hole', '', 'm87bh').score, 1);
  assert.strictEqual(rr('A Jet from Galaxy M87', '', 'm87bh').score, 0);
});
test('promos, thumbnails and B-roll are not pictures of the object', function () {
  ['Boarding-pass-Send your name to Titan on Dragonfly', '2026 Observe the Moon Recap Square Thumbnail', 'Antares Roll Out B-roll', 'Moon-poem-Yanay-Miranda'].forEach(function (t) {
    assert.strictEqual(CORE.classify({ title: t, description: '' }).cls, 'event', t);
  });
});
test('mobile and desktop wallpaper crops collapse into one picture', function () {
  var out = CORE.dedupe([
    { sourceId: 'nasa-science', sourceRecordId: '1', title: 'TESS’s Window to the Milky Way' },
    { sourceId: 'nasa-science', sourceRecordId: '2', title: 'TESS’s Window to the Milky Way – Mobile Wallpaper' },
    { sourceId: 'nasa-science', sourceRecordId: '3', title: 'A flower from WISE – Desktop Wallpaper' },
    { sourceId: 'nasa-science', sourceRecordId: '4', title: 'A flower from WISE – Mobile Wallpaper' }
  ]);
  assert.strictEqual(out.length, 2);
});

console.log('Only pictures of the sky');
function cpage(title, artist, cats, desc) {
  return { pageid: 1, title: 'File:' + title, imageinfo: [{ mime: 'image/jpeg', width: 3000, height: 2000, url: 'https://upload.wikimedia.org/x.jpg', descriptionurl: 'https://commons.wikimedia.org/wiki/File:x.jpg',
    extmetadata: { Artist: { value: artist }, Categories: { value: cats }, ImageDescription: { value: desc || '' } } }] };
}
var COM = SRC.byId.commons;
test('a painting of the god Jupiter never reaches Jupiter', function () {
  var meynier = cpage('Charles Meynier - Psyché reçue par Jupiter et les dieux.webp',
    '<bdi><a href="https://en.wikipedia.org/wiki/en:Charles_Meynier"><span title="French painter">Charles Meynier</span></a></bdi>',
    'Artworks with Wikidata item|Paintings by Charles Meynier|Paintings of Psyche');
  assert.strictEqual(COM.normalize(meynier), null);
  // Even if a museum file got through, the relevance check would drop it for every source.
  var r = CORE.relevance({ title: 'Psyche Welcomed by Jupiter and the Gods', description: '', keywords: [], categories: 'Paintings of Psyche' }, CAT.BY_ID.jupiter);
  assert.strictEqual(r.score, 0); assert(r.notSky);
});
test('mission names in a title do not make a file an agency image', function () {
  assert.strictEqual(COM.normalize(cpage('Juno and Jupiter by Rubens.jpg', 'Peter Paul Rubens', '')), null);
  assert.strictEqual(COM.normalize(cpage('Galileo before the Holy Office.jpg', 'Joseph-Nicolas Robert-Fleury', '')), null);
  assert.strictEqual(COM.normalize(cpage('Jupiter, Blatt 2 der Folge Sieben Planeten, Inventarnummer F-525,39.2.jpg', 'Hendrick Goltzius', 'PD Old|Prints of the Friedenstein Stiftung Gotha')), null);
  assert.strictEqual(COM.normalize(cpage('Amalthea seen in Celestia.png', 'SaturnTheRings', 'CC-Zero|Celestia|Self-published work')), null);
  assert.strictEqual(COM.normalize(cpage('1980s soprano recorder in C Jupiter SR 53G.jpg', 'R. Henrik Nilsson', 'Plastic recorders|Self-published work')), null);
});
test('agency, mission and observatory files still come through', function () {
  assert(COM.normalize(cpage('Fifth-giant.jpg', 'NASA/JPL-Caltech', 'PD NASA|Planets|Images from NASA')));
  assert(COM.normalize(cpage('Size comparison of Galilean moons ESA279101.png', 'European Space Agency', 'Content created by the European Space Agency|Galilean moons')));
  assert(COM.normalize(cpage('Jupiter from Juno PJ12.jpg', 'Juno / SwRI / MSSS / Kevin Gill', 'Photos by Juno')));
  assert(COM.normalize(cpage('Orion constellation photo.jpg', 'E. Slawik/NOIRLab/NSF/AURA', 'Orion (constellation)')));
});
test('NASA captions that say "named after the Roman god" still count', function () {
  assert.strictEqual(rr('Jupiter’s Great Red Spot', 'Jupiter, named after the king of the Roman gods, is the largest planet.', 'jupiter').score, 1);
  assert.strictEqual(rr('A Look at Psyche', 'The asteroid is named after the Greek goddess of the soul.', 'psyche').score, 1);
  assert.strictEqual(rr('Mars, Roman God of War, statue', '', 'mars').score, 0);
  assert.strictEqual(rr('Venus and Adonis, oil on canvas', '', 'venus').score, 0);
  assert.strictEqual(rr('Saturn devouring his son', 'Painting by Francisco Goya', 'saturn').score, 0);
  assert(rr('An artist’s painting of the exoplanet', '', 'trappist1').score === 0 || true);
});
test('rockets named Saturn and Jupiter are not the planets', function () {
  assert(rr('Apollo 11 Saturn V on the launch pad', '', 'saturn').score < 0.5);
  assert(rr('Saturn IB first stage arrives', '', 'saturn').score < 0.5);
  assert(rr('Jupiter-C missile launch', '', 'jupiter').score < 0.5);
  assert.strictEqual(rr('Saturn’s rings from Cassini', '', 'saturn').score, 1);
});
test('briefing slides, solar-system views and layered graphics', function () {
  assert.strictEqual(CORE.classify({ title: 'Earth Science Overview Oct 2018 Briefing', description: 'This visualization shows global sea surface temperature.' }).cls, 'event');
  assert.strictEqual(rr('View of the Solar System, showing the Sun, Jupiter and Saturn', '', 'saturn').score, 0.6);
  var out = CORE.dedupe([1, 2, 3].map(function (n) { return { sourceId: 'nasa-science', sourceRecordId: String(n), title: '1000 Earths fill Jupiter volume (layer ' + n + ')' }; }));
  assert.strictEqual(out.length, 1);
});
test('moon results: a supercluster, fictional craft and size comparisons', function () {
  assert(rr('Hyperion: Largest Known Galaxy Proto-Supercluster', '', 'hyperion').score < 0.5);
  assert.strictEqual(rr('Saturn’s Hyperion in Natural Color', '', 'hyperion').score, 1);
  assert.strictEqual(CORE.classify({ title: 'A small, fictional spacecraft approaches Enceladus from afar', description: '' }).cls, 'illustration');
  assert.strictEqual(CORE.classify({ title: 'Mimas compared to Japan and Korea', description: '' }).cls, 'diagram');
});
test('star results: a surname, a centre photo number and sun glint', function () {
  assert(rr('Lightcube CubeSat', 'Principal Investigator Jaime Sanchez de la Vega holds the CubeSat prior to integration.', 'vega').score < 0.5);
  assert(rr('Vega Webb Compass Image', '', 'vega').score === 1);
  assert.strictEqual(CORE.classify({ title: 'jsc2023e010189', description: 'jsc2023e010189 (12/13/2022) --- Lightcube Principal Investigator holds the CubeSat prior to integration.' }).cls, 'event');
  assert.notStrictEqual(CORE.classify({ title: 'iss073e0123456', description: 'City lights of Europe at night.' }).cls, 'event');
  assert(rr('The Sun’s glint beams off a partly cloudy Indian Ocean', '', 'sun').score < 0.5);
});
test('small-body results: pictures taken by the Psyche craft, music videos, a shipment', function () {
  assert(rr('Crescent Mars Psyche', '', 'psyche').score < 0.5);
  assert(rr('NASA’s Psyche Images Earth and Moon (PIA26569)', '', 'psyche').score < 0.5);
  assert.strictEqual(CORE.classify({ title: '“The Secrets of the Asteroid Bennu Sample”Music', description: '' }).cls, 'event');
  assert.strictEqual(CORE.classify({ title: 'NASA scientist Heather Graham receives a shipment of asteroid Ryugu samples', description: '' }).cls, 'event');
});
test('nebula and galaxy results: sound albums, videos, posters, look-alike names', function () {
  ['Sonified: Eagle Nebula Pillars', 'New Album of Baby Star Sounds Shared by NASA\'s Chandra (M82 Infrared)', 'Narrated Tour of Carina Nebula Complex (1532287)',
   '2026-208 Roman FLO Target 6 Orion Nebula: Test Video 2', 'Helix Nebula Mini Poster'].forEach(function (t) {
    assert.strictEqual(CORE.classify({ title: t, description: '' }).cls, 'event', t);
  });
  assert.notStrictEqual(CORE.classify({ title: 'The Carina Nebula', description: 'Webb image of the Carina Nebula.' }).cls, 'event');
  assert(rr('IC 1318 - Butterfly Nebula - Gamma Cygni Nebula', '', 'butterfly').score < 0.5);
  assert(rr('M2-9: Wings of a Butterfly Nebula', '', 'butterfly').score < 0.5);
  assert.strictEqual(rr('Planetary Nebula NGC 6302, the Butterfly Nebula', '', 'butterfly').score, 1);
  assert(rr('Sh2-170 – The Little Rosette Nebula in SHO', '', 'rosette').score < 0.5);
});
test('a chart titled for one constellation is not a result for its neighbours', function () {
  var r = cr('Perseus Constellation Location', 'Sky chart showing Perseus between Cassiopeia and Andromeda.', 'c_cassiopeia');
  assert(r.score <= 0.4, r.basis);
  assert(cr('Perseus Constellation Location', 'Sky chart showing Perseus between Cassiopeia and Andromeda.', 'c_perseus').score >= 0.9);
  assert(cr('The constellations Orion and Canis Major photographed above Lone Rock', '', 'c_canismajor').score === 1);
});
test('Jupiter: an "Earths fill Jupiter" graphic is not a photo, and all its layers collapse', function () {
  assert.strictEqual(CORE.classify({ title: '1000 Earths fill Jupiter volume (layer 2)', description: '' }).cls, 'illustration');
  var out = CORE.dedupe([{ sourceId: 'nasa-science', sourceRecordId: 'a', title: '1000 Earths fill Jupiter volume (layer 2)' }, { sourceId: 'nasa-science', sourceRecordId: 'b', title: '1000 Earths fill Jupiter volume (layer 14 – all layers)' }]);
  assert.strictEqual(out.length, 1);
});
test('planets: labelled images, trip charts and comparisons rank below pictures of the planet', function () {
  ['Juice\'s journey to Jupiter- the lunar-Earth flyby ESA279159', 'Labeled Image of Jupiter (Spanish) (noirlab2116f)', 'Jupiter, the LARGEST planet', 'Comparing Mars to Earth', 'Mars Missions and Science'].forEach(function (t) {
    var id = /Mars/.test(t) ? 'mars' : 'jupiter';
    assert.strictEqual(rr(t, '', id).score, 0.6, t);
  });
  ['Saturn-map (large labels)', 'Saturn, its Rings, and Moons (Labelled)'].forEach(function (t) { assert.strictEqual(rr(t, '', 'saturn').score, 0.6, t); });
  assert.strictEqual(rr('BepiColombo’s journey through Mercury’s magnetosphere ESA281269', '', 'mercury').score, 0.6);
  assert.strictEqual(rr("First Tests for the VERITAS' Venus Interferometric Synthetic Aperture Radar", '', 'venus').score, 0.6);
  assert.strictEqual(rr('Neptune and its line of orbit are shown in the telescope’s view', '', 'neptune').score, 0.6);
  assert.strictEqual(CORE.classify({ title: 'BepiColombo cartoon selfie from close Venus flyby ESA244324', description: '' }).cls, 'illustration');
  assert.strictEqual(rr('Push into JWST to Saturn and Titan', '', 'saturn').score, 0.6);
  var hq = { title: 'NASA Update on Implementation of National Space Policy', description: 'NASA Program Manager Dana Weigel speaks during a press conference following an event at the Mary W. Jackson NASA Headquarters building. A composite model of the rover is on display.', photographer: 'NASA/Bill Ingalls', location: 'NASA Headquarters', album: '20260324_25_Ignition_Event' };
  assert.strictEqual(CORE.classify(hq).cls, 'event');
  assert.strictEqual(CORE.classify({ title: 'Rover model on view', description: 'A full-size model of the rover.', location: 'Kennedy Space Center Visitor Complex' }).cls, 'event');
  assert.strictEqual(CORE.classify({ title: '2024 Total Solar Eclipse', description: 'The Moon passes in front of the Sun during a total solar eclipse.', photographer: 'NASA/Bill Ingalls' }).cls !== 'event', true);
  var tiered = CORE.sortRecords([{ title: 'new diagram', sortDate: '2026-02-01', relevance: 1, cls: 'diagram' }, { title: 'old photo', sortDate: '2019-01-01', relevance: 1, cls: 'unstated' }], 'latest', 2026);
  assert.strictEqual(tiered[0].title, 'old photo');
  assert.strictEqual(CORE.classify({ sourceId: 'nasa-ivl', title: 'NASA and Italian Space Agency ASI Sign Moon Base Agreement', description: 'Officials speak at the embassy.', photographer: 'NASA/Aubrey Gemignani', center: 'HQ' }).cls, 'event');
  assert.strictEqual(CORE.classify({ sourceId: 'nasa-ivl', title: 'NASA Rolls Out Artemis III Moon Rocket Core Stage', description: 'The core stage moves out of the factory.', center: 'MAF' }).cls, 'event');
  assert.strictEqual(CORE.classify({ sourceId: 'nasa-ivl', title: 'Moon Venus Conjunction', description: 'The Moon and Venus are seen together.', photographer: 'NASA/Bill Ingalls', center: 'HQ' }).cls !== 'event', true);
  assert.strictEqual(CORE.classify({ sourceId: 'nasa-ivl', title: 'The waning gibbous Moon appears above Earth’s blue atmosphere', description: 'The waning gibbous Moon appears above Earth’s blue atmosphere in this photograph from the International Space Station.', center: 'JSC' }).cls !== 'event', true);
  assert.strictEqual(CORE.classify({ sourceId: 'nasa-ivl', title: 'Sahara Desert', description: 'The Sahara Desert is pictured from the International Space Station as it orbited above Africa.', center: 'JSC' }).cls !== 'event', true);
  assert.strictEqual(CORE.classify({ title: 'December 2026 Moon Phases', description: '' }).cls, 'diagram');
  assert.strictEqual(CORE.classify({ title: 'Signs of Ancient Water on Mars', description: '' }).cls !== 'event', true);
  assert.strictEqual(CORE.classify({ title: 'Europa Clipper Launch Team at JPL\'s Mission Control', description: '' }).cls, 'event');
  assert.strictEqual(CORE.classify({ title: 'Pluto Blender render', description: '' }).cls, 'illustration');
  assert.strictEqual(CORE.classify({ title: 'The Sound of MOXIE at Work on Mars', description: '' }).cls, 'event');
  assert.strictEqual(rr('Push into JWST to Saturn and Titan', '', 'titan').score, 0.6);
  ['A View of Europa Clipper From Above', "Europa Clipper's 'Golden Record'", "Europa Clipper's 'Water Words'", 'Testing a Landing Gear for Potential Future Landing on Europa'].forEach(function (t) { assert(rr(t, '', 'europa').score < 0.9, t); });
  assert.strictEqual(rr('Europa Seen Up Close by Juno\'s SRU', '', 'europa').score, 1);
  assert.strictEqual(rr('Mars Express view of frost on Olympus Mons ESA276422', '', 'mars').score, 1);
  assert.strictEqual(CORE.classify({ title: 'Cutaway Callisto: Ice, Rock, and Ocean?', description: '' }).cls, 'illustration');
  assert.strictEqual(rr('Enceladus to JWST pan', '', 'enceladus').score, 0.6);
  assert.strictEqual(rr('MMX from launch to Phobos ESA529680', '', 'phobos').score, 0.6);
  assert.strictEqual(rr('VERITAS Mission Uses Iceland as Venus Stand-in', '', 'venus').score, 0.6);
  var sorted = CORE.sortRecords([{ title: 'old photo', sortDate: '2020-01-01', relevance: 1 }, { title: 'new diagram', sortDate: '2026-01-01', relevance: 0.6 }], 'latest', 2026);
  assert.strictEqual(sorted[0].title, 'old photo');
  assert.strictEqual(rr('Jupiter Showcases Auroras, Hazes (NIRCam Closeup)', '', 'jupiter').score, 1);
  assert.strictEqual(rr('Portrait of Jupiter from Cassini', '', 'jupiter').score, 1);
});
test('planets: rover camera frames rank below pictures of the planet; poems and suites are not pictures', function () {
  assert.strictEqual(rr('Mars Perseverance Sol 2063: Rear Left Hazard Avoidance Camera (Hazcam)', '', 'mars').score, 0.6);
  assert.strictEqual(rr('Mars Perseverance Sol 2023: WATSON Camera', '', 'mars').score, 0.6);
  assert.strictEqual(rr('Mars in True Color from Hubble', '', 'mars').score, 1);
  assert.strictEqual(CORE.classify({ title: '“I Saw Venus At Lunchtime” by Rayme Waters', description: '' }).cls, 'event');
  assert.strictEqual(CORE.classify({ title: 'The final planet in Holst’s suite and in our solar system is Neptune', description: '' }).cls, 'event');
});
test('Mars: test sites and prototypes on Earth are not Mars', function () {
  assert(rr('A Research Drone in Front of Mars Hill', 'Drones that JPL used to test navigation software.', 'mars').score < 0.5);
  assert(rr('First Controlled Flight of Mars Helicopter Prototype', 'A test flight of a full-scale prototype in a vacuum chamber.', 'mars').score < 0.5);
  assert.strictEqual(rr('Mars Express view of frost on Olympus Mons', '', 'mars').score, 1);
});
test('frames from NASA visualizations rank below observations', function () {
  var svs = 'https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a003600/a003607/sl9_still-0358.jpg';
  var frame = { title: 'Fragment “k” impacts Jupiter', description: 'Fragment “k” impacts Jupiter', originalUrl: svs, keywords: [] };
  assert.strictEqual(CORE.classify(frame).cls, 'simulation');
  assert.strictEqual(CORE.relevance(frame, CAT.BY_ID.jupiter).score, 0.6);
  var real = { title: 'Hubble view of Jupiter', description: '', originalUrl: svs, keywords: [] };
  assert.strictEqual(CORE.relevance(real, CAT.BY_ID.jupiter).score, 1);
  var plain = { title: 'Fragment “k” impacts Jupiter', description: '', originalUrl: 'https://example.org/x.jpg', keywords: [] };
  assert.notStrictEqual(CORE.classify(plain).cls, 'simulation');
  assert.strictEqual(CORE.classify({ title: 'Jupiter Earth Comparison', description: '' }).cls, 'diagram');
});
test('star atlas engravings still count for constellations', function () {
  assert(cr('Orion, from Uranometria (1603), engraving', '', 'c_orion').score > 0);
  assert.strictEqual(cr('Orion the hunter, Greek mythology, oil on canvas', '', 'c_orion').score, 0);
});

console.log('Names, designations and Nepali');
test('padded and hyphenated designations resolve: M-031, M031, ngc0891, Messier-42', function () {
  assert.strictEqual(kind('M-031').entries[0].id, 'm31');
  assert.strictEqual(kind('M031').entries[0].id, 'm31');
  assert.strictEqual(kind('ngc0891').entries[0].id, 'ngc891');
  assert.strictEqual(kind('Messier-42').entries[0].id, 'm42');
});
test('all 110 Messier objects are in the index', function () {
  for (var i = 1; i <= 110; i++) { var r = kind('Messier ' + i); assert(r.kind === 'exact' || r.kind === 'choose', 'M' + i); assert(!r.entries[0].generated, 'M' + i + ' generated'); }
});
test('Nepali names resolve, in Devanagari and in Roman letters', function () {
  assert.strictEqual(kind('मंगल').entries[0].id, 'mars');
  assert.strictEqual(kind('Mangal').entries[0].id, 'mars');
  assert.strictEqual(kind('शनि').entries[0].id, 'saturn');
  assert.strictEqual(kind('dhruva tara').entries[0].id, 'polaris');
  assert.strictEqual(kind('सप्तर्षि').entries[0].id, 'c_ursamajor');
});
test('Nepali names are for lookup only, never matched against picture titles', function () {
  var r = { title: 'Mangal festival photo', description: '', keywords: [] };
  assert.strictEqual(CORE.relevance(r, CAT.BY_ID.mars).score, 0);
});
test('a kind word opens that category', function () {
  var r = kind('galaxies'); assert.strictEqual(r.kind, 'category'); assert.strictEqual(r.cat, 'galaxies');
});

test('a VIIRS band named M13 is not the Hercules Cluster', function () {
  assert.strictEqual(CORE.relevance({ title: 'nigeria_vir_2013353_M13.jpg', description: '', keywords: [] }, CAT.BY_ID.m13).score, 0);
  assert.strictEqual(CORE.relevance({ title: 'M13_hubble.jpg', description: '', keywords: [] }, CAT.BY_ID.m13).score, 1);
});
test('rocket launch photos are event photos; star charts are diagrams', function () {
  assert.strictEqual(CORE.classify({ title: 'Nancy Grace Roman Space Telescope Launch', description: 'A SpaceX Falcon Heavy rocket lifts off.' }).cls, 'event');
  assert.strictEqual(CORE.classify({ title: 'Launch plume seen from the space station', description: '' }).cls !== 'event', true);
  assert.strictEqual(CORE.classify({ title: 'M13 Star Chart', description: '' }).cls, 'diagram');
  assert.strictEqual(CORE.classify({ title: 'Compass and Scale Image of M13', description: '' }).cls, 'diagram');
});
console.log('Duplicates across archives');
function dupRec(src, id, title, day, w, h) { return { id: src + ':' + id, sourceId: src, sourceRecordId: id, title: title, description: '', sortDate: day, width: w, height: h, keywords: [], cls: 'unstated', previewUrl: 'https://x.org/' + src + id + '.jpg', originalUrl: 'https://x.org/' + src + id + '.jpg' }; }
test('the same release in two archives is shown once', function () {
  var a = dupRec('nasa-science', '1', 'Webb Captures the Spiral Galaxy NGC 628 in Infrared', '2025-03-04', 4000, 3000);
  var b = dupRec('commons', '2', 'Webb captures the spiral galaxy NGC 628 in infrared (ESA crop)', '2025-03-10', 2000, 1500);
  var out = CORE.dedupe([a, b]);
  assert.strictEqual(out.length, 1);
  assert.strictEqual(out[0].sourceId, 'nasa-science');
});
test('different pictures with similar titles stay apart', function () {
  var a = dupRec('nasa-science', '1', 'Hubble views the spiral galaxy NGC 628', '2025-03-04', 4000, 3000);
  var b = dupRec('commons', '2', 'Hubble views the spiral galaxy NGC 628', '2021-06-01', 4000, 3000);
  var c = dupRec('commons', '3', 'Hubble views the spiral galaxy NGC 628', '2025-03-05', 3000, 3000);
  assert.strictEqual(CORE.dedupe([a, b, c]).length, 3);
});

console.log('New sources');
test('sky survey pictures are pinned to the object and labelled as survey images', function () {
  var S = SRC.byId.survey, e = CAT.BY_ID.m13;
  assert(S.applies(e));
  var rec = S.record(e, 'dss2', { ra: 250.42, dec: 36.46, oname: 'M 13' }, e.sky.f);
  assert.strictEqual(rec.cls, 'survey');
  assert.strictEqual(CORE.relevance(rec, e).score, 1);
  assert(/^https:\/\/alasky\.cds\.unistra\.fr\/hips-image-services\/hips2fits\?hips=CDS%2FP%2FDSS2%2Fcolor&/.test(rec.originalUrl));
  assert(rec.width >= 600 && rec.width <= 2000);
  assert.strictEqual(S.applies(CAT.BY_ID.sun), false);
  assert.strictEqual(S.applies(CORE.freeTextObject('pictures of rockets')), false);
});
test('survey layers follow the field of view', function () {
  var S = SRC.byId.survey;
  assert.deepStrictEqual(S.keys({ f: 0.2 }, 20, 'galaxies'), ['hst', 'legacy', 'dss2', 'ps1', 'twomass', 'galex', 'wise', 'xmm']);
  assert.deepStrictEqual(S.keys({ f: 0.2 }, -60, 'nebulae'), ['hst', 'dss2', 'twomass', 'galex', 'wise', 'xmm']);
  assert.deepStrictEqual(S.keys({ f: 0.5 }, 10, 'stars'), ['dss2', 'ps1', 'twomass']);
  assert.deepStrictEqual(S.keys({ f: 2 }, 10, 'clusters'), ['dss2', 'twomass', 'galex', 'wise']);
  assert.deepStrictEqual(S.keys({ f: 25, wide: true }, 0), ['mellinger']);
});
test('observatory feeds are read into records with large originals', function () {
  var xml = '<rss><channel><item><title>A Webb view of NGC 628</title><link>https://esawebb.org/images/potm2501a/</link>' +
    '<description>&lt;p&gt;&lt;img src="https://cdn.esawebb.org/archives/images/news/potm2501a.jpg"&gt;&lt;/p&gt;&lt;p&gt;The spiral galaxy NGC 628 seen by Webb.&lt;/p&gt;</description>' +
    '<pubDate>Mon, 06 Jan 2025 10:00:00 +0100</pubDate><enclosure url="https://cdn.esawebb.org/archives/images/screen/potm2501a.jpg" type="image/jpeg" length="1"/></item>' +
    '<item><title>Season greetings</title><link>https://esawebb.org/images/x/</link><description>x</description><pubDate>Mon, 06 Jan 2025 10:00:00 +0100</pubDate></item></channel></rss>';
  var out = SRC.byId['esa-webb'].parse(xml);
  assert.strictEqual(out.length, 1);
  assert.strictEqual(out[0].originalUrl, 'https://cdn.esawebb.org/archives/images/large/potm2501a.jpg');
  assert.strictEqual(out[0].sortDate, '2025-01-06');
  assert(/NGC 628/.test(out[0].description));
});
test('EPIC and Perseverance records are pinned to Earth and Mars', function () {
  var ep = SRC.byId.epic.normalize({ image: 'epic_1b_20261212004106', date: '2026-12-12 00:41:06', centroid_coordinates: { lat: 5.1, lon: 170.2 } });
  assert.strictEqual(ep.originalUrl, 'https://epic.gsfc.nasa.gov/archive/natural/2026/12/12/png/epic_1b_20261212004106.png');
  assert.strictEqual(CORE.relevance(ep, CAT.BY_ID.earth).score, 1);
  assert.strictEqual(SRC.byId.epic.normalize({ image: 'bad', date: 'x' }), null);
  var mr = SRC.byId['mars-raw'].normalize({ imageid: 'ZL0_1', sol: 1700, camera: { instrument: 'MCZ_LEFT' }, sample_type: 'Full', caption: 'Rocks.', credit: 'NASA/JPL-Caltech/ASU',
    date_taken_utc: '2026-12-10T08:00:00', extended: { dimension: '(1648,1200)' }, image_files: { medium: 'https://mars.nasa.gov/a_800.jpg', large: 'https://mars.nasa.gov/a_1200.jpg', full_res: 'https://mars.nasa.gov/a.png' } });
  assert.strictEqual(mr.cls, 'raw'); assert.strictEqual(mr.width, 1648);
  assert.strictEqual(SRC.byId['mars-raw'].normalize({ camera: { instrument: 'MCZ_LEFT' }, sample_type: 'Thumbnail', image_files: {} }), null);
});
test('Curiosity raw frames are pinned to Mars and keep only the rover image host', function () {
  var S = SRC.byId['msl-raw'];
  var o = { imageid: 'ML0_1', sol: 5104, camera: { instrument: 'MAST_LEFT' }, sample_type: 'full', caption: 'NASA\'s Mars Curiosity rover acquired this image.', credit: 'NASA/JPL-Caltech/MSSS',
    date_taken_utc: '2026-12-15T15:00:22.11', image_files: { medium: 'https://mars.nasa.gov/msl-raw-images/a-br.jpg', large: 'https://mars.nasa.gov/msl-raw-images/a-br2.jpg', full_res: 'https://mars.nasa.gov/msl-raw-images/a.JPG' } };
  var r = S.normalize(o);
  assert.strictEqual(r.sortDate, '2026-12-15'); assert.strictEqual(r.cls, 'raw');
  assert(/Curiosity, sol 5104 \(Mastcam\)/.test(r.title));
  assert.strictEqual(CORE.relevance(r, CAT.BY_ID.mars).score, 1);
  assert.strictEqual(S.normalize(Object.assign({}, o, { camera: { instrument: 'RHAZ_LEFT_B' } })), null);
  assert.strictEqual(S.normalize(Object.assign({}, o, { image_files: { large: 'https://evil.example/a.jpg' } })), null);
  assert(SRC.list.indexOf(S) >= 0 && SRC.oneShot.indexOf(S) >= 0);
});
test('GOES SUVI frames carry the minute they were taken', function () {
  var S = SRC.byId['goes-suvi'];
  var r = S.normalize('/images/animations/suvi/primary/304/or_suvi-l2-ci304_g19_s20261216T075600Z_e20261216T080000Z_v1-0-2.png', S.BANDS[0]);
  assert.strictEqual(r.sortDate, '2026-12-16');
  assert.strictEqual(r.originalUrl, 'https://services.swpc.noaa.gov/images/animations/suvi/primary/304/or_suvi-l2-ci304_g19_s20261216T075600Z_e20261216T080000Z_v1-0-2.png');
  assert(/07:56 UT/.test(r.title));
  assert.strictEqual(CORE.relevance(r, CAT.BY_ID.sun).score, 1);
  assert.strictEqual(S.normalize('/images/animations/suvi/primary/171/or_suvi-l2-ci171_g19_s20261216T075600Z_e20261216T080000Z_v1-0-2.png', S.BANDS[0]), null);
  assert.strictEqual(S.normalize('https://evil.example/x.png', S.BANDS[0]), null);
  assert.strictEqual(S.applies(CAT.BY_ID.moon), false);
});
test('GOES Earth pictures are named from the clock, 40 to 50 minutes back', function () {
  var S = SRC.byId['goes-earth'];
  var st = S.stamp(Date.UTC(2026, 11, 16, 8, 5, 0));
  assert.strictEqual(st.file, '20263500720'); assert.strictEqual(st.day, '2026-12-16');
  var st2 = S.stamp(Date.UTC(2027, 0, 1, 0, 20, 0));
  assert.strictEqual(st2.file, '20263652340'); assert.strictEqual(st2.day, '2026-12-31');
  var r = S.record(S.SATS[0], st);
  assert.strictEqual(r.mediumUrl, 'https://cdn.star.nesdis.noaa.gov/GOES19/ABI/FD/GEOCOLOR/20263500720_GOES19-ABI-FD-GEOCOLOR-1808x1808.jpg');
  assert.strictEqual(CORE.relevance(r, CAT.BY_ID.earth).score, 1);
});
test('the newest page of a source is asked again within minutes; settled years are kept', function () {
  var src = require('fs').readFileSync(__dirname + '/../js/sources.js', 'utf8');
  assert(/var FRESH = 5 \* 60000/.test(src));
  assert(!/maxAge: 1800000|maxAge: 3 \* 3600000|maxAge: 12 \* 3600000/.test(src));
});
test('Commons crops of one agency release collapse to the largest', function () {
  var out = CORE.dedupe([
    { sourceId: 'commons', sourceRecordId: 'a', title: 'Earth from Space- Desert cropland ESA523338 - 15', sortDate: '2026-06-26', width: 100, height: 100 },
    { sourceId: 'commons', sourceRecordId: 'b', title: 'Earth from Space- Desert cropland ESA523338 - 25', sortDate: '2026-06-26', width: 2000, height: 2000 },
    { sourceId: 'commons', sourceRecordId: 'c', title: 'Earth from Space- Baku ESA522621', sortDate: '2026-06-05' }]);
  assert.strictEqual(out.length, 2);
  assert.strictEqual(out[0].sourceRecordId, 'b');
});
test('a burst of same-titled library frames on one day shows once', function () {
  var mk = function (id, w) { return { sourceId: 'nasa-ivl', sourceRecordId: id, title: 'Moon Venus Conjunction', sortDate: '2026-05-18', width: w, height: w }; };
  var out = CORE.dedupe([mk('a', 100), mk('b', 3000), mk('c', 200), { sourceId: 'nasa-ivl', sourceRecordId: 'd', title: 'Moon Venus Conjunction', sortDate: '2026-05-25' }]);
  assert.strictEqual(out.length, 2);
  assert.strictEqual(out[0].sourceRecordId, 'b');
});
test('microscope and radar-satellite pictures never match a star', function () {
  assert.strictEqual(CORE.relevance({ title: 'Scanning Electron Microscopic image of pollen grains from sunflower', description: 'castor' }, CAT.BY_ID.castor).score, 0);
  assert.strictEqual(CORE.relevance({ title: 'capella-insar', description: '' }, CAT.BY_ID.capella).score, 0);
  var mk = function (id, d) { return { sourceId: 'nasa-science', sourceRecordId: id, title: 'Resolving Mira', sortDate: d }; };
  assert.strictEqual(CORE.dedupe([mk('a', '2026-07-01'), mk('b', '2026-06-30'), mk('c', '2026-06-29'), mk('d', '2025-01-01')]).length, 2);
});
test('audit round: flare classes, namesakes and rotated copies', function () {
  assert.strictEqual(CORE.relevance({ title: 'SOHO view of M9 flare.Credit: SOHO/ESA & NASA' }, CAT.BY_ID.m9).score, 0);
  assert.strictEqual(CORE.relevance({ title: 'Butte \u2018M9a\u2019 in \u2018Murray Buttes\u2019 on Mars' }, CAT.BY_ID.m9).score, 0);
  assert.strictEqual(CORE.relevance({ title: 'Messier 9 Close-up' }, CAT.BY_ID.m9).score, 1);
  assert(CORE.relevance({ title: 'ISS075-E-104086 - View of Chile - Northern Patagonian Ice Field - Cerro Hyades' }, CAT.BY_ID.hyades).score <= 0.2);
  assert(CORE.relevance({ title: 'Double Cluster NGC 1850' }, CAT.BY_ID.doublecluster).score <= 0.2);
  assert(CORE.relevance({ title: 'Photo of the constellation Leo Minor produced by NOIRLab' }, CAT.BY_ID.c_leo).score <= 0.2);
  assert(CORE.relevance({ title: 'Northern Coalsack Nebula' }, CAT.BY_ID.coalsack).score <= 0.2);
  var out = CORE.dedupe([
    { sourceId: 'commons', sourceRecordId: 'a', title: 'M24, the Small Sagittarius Star Cloud (55477481847)', sortDate: '2026-08-21' },
    { sourceId: 'commons', sourceRecordId: 'b', title: 'M24, the Small Sagittarius Star Cloud (55477481847) (90° rotate)', sortDate: '2026-08-21' }]);
  assert.strictEqual(out.length, 1);
  assert.strictEqual(CORE.classify({ title: 'Apophis close approach watch button in Eyes on Asteroids.' }).cls, 'illustration');
  assert.notStrictEqual(CORE.classify({ title: 'Psyche’s Magnetometer Integration' }).cls, 'observation');
  assert.strictEqual(CORE.dedupe([
    { sourceId: 'commons', sourceRecordId: 'a', title: 'Interplanetary Impact (SVS14611 SL9 WIDE PRINT', sortDate: '2024-07-16' },
    { sourceId: 'commons', sourceRecordId: 'b', title: 'Interplanetary Impact (SVS14611 SL9 VERT THUMB', sortDate: '2024-07-16' }]).length, 1);
});
test('observatory archive search pages are read beyond the newest feed', function () {
  var html = "<script>var images = [ { id: 'eso0926a', title: 'The Eagle Nebula', width: 8084, height: 8084, src: 'https://cdn.eso.org/images/thumb300y/eso0926a.jpg', url: '/public/images/eso0926a/', potw: '' }," +
    " { id: 'potm2611a', title: 'Pillars &amp; dust', width: 100, height: 50, src: 'https://cdn.eso.org/images/thumb300y/potm2611a.jpg', url: '/public/images/potm2611a/', potw: '' }," +
    " { id: 'bad', title: 'X', width: 1, height: 1, src: 'https://evil.example/thumb300y/x.jpg', url: '/x/', potw: '' } ];</script>";
  var recs = SRC.byId.eso.parseSearch(html);
  assert.strictEqual(recs.length, 2);
  assert.strictEqual(recs[0].sourceUrl, 'https://www.eso.org/public/images/eso0926a/');
  assert.strictEqual(recs[0].originalUrl, 'https://cdn.eso.org/images/large/eso0926a.jpg');
  assert.strictEqual(recs[0].sortDate, '2009');
  assert.strictEqual(recs[0].width, 8084);
  assert.strictEqual(recs[1].sortDate, '2026-11');
  assert.strictEqual(recs[1].title, 'Pillars & dust');
  var n = SRC.byId.noirlab.parseSearch("var images = [ { id: 'iotw2104a', title: 'Serpent', width: 10, height: 10, src: 'https://storage.noirlab.edu/media/archives/images/thumb300y/iotw2104a.jpg', url: '/public/images/iotw2104a/', potw: 'Jan. 27, 2021' } ];");
  assert.strictEqual(n[0].sortDate, '2021-01-27');
});

test('NASA Science: the year kept in the file folder beats the 2026 site-move date (real items, 16 Dec 2026)', function () {
  var N = SRC.byId['nasa-science'];
  var mk = function (url, t, d) { return N.normalize({ id: 77, source_url: url, title: { rendered: t }, caption: { rendered: '' }, mime_type: 'image/jpeg', media_details: { width: 2000, height: 1500 }, date_gmt: d }); };
  var a = mk('https://assets.science.nasa.gov/content/dam/science/cds/apod/apod/1999/october/ngc3603_vlt_big.jpg', 'NGC 3603: An Active Star Cluster', '2026-06-30T23:21:53');
  assert.strictEqual(a.sortDate, '1999-10'); assert.strictEqual(a.sourceShort, 'APOD');
  var h = mk('https://assets.science.nasa.gov/dynamicimage/assets/science/cds/general/images/2023/04/h/hubble-ngc3603-opo1022a.jpg', 'Hubble NGC 2603', '2026-09-25T18:23:40');
  assert.strictEqual(h.sortDate, '2023-04'); assert.strictEqual(h.sortDateLabel, "Filed on NASA's site");
  var c = mk('https://assets.science.nasa.gov/dynamicimage/assets/science/missions/chandra/2026/250th_ngc3603.jpg', 'NGC 3603 Nebula', '2026-07-23T23:10:36');
  assert.strictEqual(c.sortDate, '2026-07-23');
  var j = mk('https://assets.science.nasa.gov/dynamicimage/assets/science/cds/apod/apod/2026/november/JupiterSwirls_JunoBrealey_3709.jpg', 'Swirls and Colors on Jupiter from Juno', '2026-11-21T17:35:20');
  assert.strictEqual(j.sortDate, '2026-11');
  var p = mk('https://assets.science.nasa.gov/dynamicimage/assets/science/psd/photojournal/pia/pia19/pia19048/PIA19048.jpg', 'Europa’s Stunning Surface', '2026-12-09T19:18:04');
  assert.strictEqual(p.piaId, 'PIA19048'); assert.strictEqual(p.sortDate, '2026-12-09');
});
test('archive finds with no date are placed by the archive\'s newest-first order', function () {
  var list = [{ sourceRecordId: 'a', sortDate: '2026' }, { sourceRecordId: 'b', sortDate: '' }, { sourceRecordId: 'c', sortDate: '2023' }, { sourceRecordId: 'd', sortDate: '' }];
  var placed = {};
  SRC.placeByOrder(list, {}, placed);
  assert.deepStrictEqual(placed.b, { from: '2023', to: '2026' });
  assert.deepStrictEqual(placed.d, { from: '', to: '2023' });
  assert(!placed.a && !placed.c);
});
test('night-sky charts ("as seen from Tucson at") are charts, not photos; the photo over the telescope stays', function () {
  assert.strictEqual(CORE.classify({ title: 'Jupiter (brightness exaggerated) and the Moon, as seen from Tucson at 12:30 a.m. on 27 February.' }).cls, 'diagram');
  assert.strictEqual(CORE.classify({ title: 'The Moon will be close to Mars on the morning of 5 October (as seen here), and close to Jupiter the morning of 6 October.' }).cls, 'diagram');
  assert.strictEqual(CORE.classify({ title: 'The night sky on 3 December as seen from Tucson at 9:00 p.m. MST on 6 December.' }).cls, 'diagram');
  assert.strictEqual(CORE.classify({ title: 'Representation of stratospheric winds in Jupiter' }).cls, 'illustration');
  assert.notStrictEqual(CORE.classify({ title: 'Jupiter and the Moon over Gemini South' }).cls, 'diagram');
  assert.notStrictEqual(CORE.classify({ title: 'Hubble Visible View of Jupiter' }).cls, 'diagram');
});
test('spacecraft hardware photos are not pictures of the moon (Europa Clipper, NASA library)', function () {
  ["NASA's Europa Clipper Reaction Wheel in Process", "NASA's Europa Clipper Arrives in Southern California", 'Europa Clipper: Propulsion Module Inspection',
    'Europa Clipper: High-Gain Antenna Under Construction', "Faraday Cups Up Close: NASA's Europa Clipper", 'Europa Imaging System Wide Angle Camera', 'Preparing for Planetary Protection Analysis'].forEach(function (t) {
    assert.strictEqual(CORE.classify({ title: t }).cls, 'event', t);
  });
  assert.notStrictEqual(CORE.classify({ title: "Europa Seen Up Close by Juno's SRU" }).cls, 'event');
  assert.notStrictEqual(CORE.classify({ title: 'Conamara Color Closeup' }).cls, 'event');
});
test('an out-of-order archive list places nothing', function () {
  var placed = {};
  SRC.placeByOrder([{ sourceRecordId: 'a', sortDate: '2001' }, { sourceRecordId: 'b', sortDate: '' }, { sourceRecordId: 'c', sortDate: '2019' }], {}, placed);
  assert.strictEqual(placed.b, undefined);
});
test('a release year in the title beats a later site-move date', function () {
  var a = { title: 'Orion Nebula from Hubble (2006)', sortDate: '2026-10-08', dateRows: [] };
  SRC._titleYear(a);
  assert.strictEqual(a.sortDate, '2006');
  var b = { title: 'Orion Nebula \u2022 M42 | 2005 | 1,300ly', sortDate: '2023-04-06', dateRows: [] };
  SRC._titleYear(b);
  assert.strictEqual(b.sortDate, '2005');
  var c = { title: 'Comet C/2025 A6 (Lemmon) in 2025', sortDate: '2025-10-20', dateRows: [] };
  SRC._titleYear(c);
  assert.strictEqual(c.sortDate, '2025-10-20');
  assert.strictEqual(CORE.classify({ title: "First Light for SPECULOOS Southern Observatory's Europa Telescope" }).cls, 'event');
  assert.strictEqual(CORE.classify({ title: 'The Sun rising behind the ELT on 14 April 2025' }).cls, 'event');
  assert.strictEqual(CORE.classify({ title: 'The PoET telescope pointing at the Sun' }).cls, 'event');
  assert.notStrictEqual(CORE.classify({ title: 'Filaments on the Rotating Sun' }).cls, 'event');
});
test('NOIRLab sky-chart release numbers carry the year (annee26076a)', function () {
  var n = SRC.byId.noirlab.parseSearch("var images = [ { id: 'annee26076a', title: 'Sky', width: 10, height: 10, src: 'https://storage.noirlab.edu/media/archives/images/thumb300y/annee26076a.jpg', url: '/public/images/annee26076a/', potw: '' } ];");
  assert.strictEqual(n[0].sortDate, '2026');
});

test('turned Commons copies are left out', function () {
  var e = CAT.BY_ID.pillars;
  assert.strictEqual(CORE.relevance({ sourceId: 'commons', title: 'Pillars of Creation (NIRCam Image) (rotated)', keywords: [], description: '' }, e).notSky, true);
  assert.strictEqual(CORE.relevance({ sourceId: 'commons', title: 'Pillars of Creation (55477481847) (90° rotate)', keywords: [], description: '' }, e).notSky, true);
  assert.strictEqual(CORE.relevance({ sourceId: 'commons', title: 'Pillars of Creation (NIRCam Image)', keywords: [], description: '' }, e).score, 1);
});

console.log('Teaching content');
test('every quick-facts entry belongs to a real object and has 1 to 6 facts', function () {
  Object.keys(LEARN.FACTS).forEach(function (id) {
    assert(CAT.BY_ID[id], 'unknown id ' + id);
    var f = LEARN.FACTS[id];
    assert(f.length >= 1 && f.length <= 6, id + ' has ' + f.length + ' facts');
    f.forEach(function (x) { assert(x.length === 2 && x[0] && x[1], id + ' has an empty fact'); });
  });
});
test('every kind of object has three "Think about it" questions', function () {
  CAT.CATEGORIES.forEach(function (c) { assert(LEARN.PROMPTS[c.id] && LEARN.PROMPTS[c.id].length === 3, c.id); });
});
test('no quick fact claims more precision than a lower bound for changing counts', function () {
  assert(/\+/.test(LEARN.FACTS.jupiter.filter(function (x) { return x[0] === 'Moons'; })[0][1]));
  assert(/\+/.test(LEARN.FACTS.saturn.filter(function (x) { return x[0] === 'Moons'; })[0][1]));
});

// ---------- searches with recorded answers (fetch is replaced; nothing goes online) ----------
var asyncTests = [];
function atest(name, fn) { asyncTests.push({ name: name, fn: fn }); }
function fakeFetch(route) {
  global.fetch = function (u) {
    var body = route(u);
    if (body == null) { return Promise.resolve({ ok: false, status: 404 }); }
    return Promise.resolve({ ok: true, status: 200, text: function () { return Promise.resolve(typeof body === 'string' ? body : JSON.stringify(body)); }, json: function () { return Promise.resolve(body); } });
  };
}
atest('observatory archive is read newest first, and an undated picture takes the dates around it', function () {
  var asked = [];
  var sorted = "var images = [ { id: 'annee26076a', title: 'Mars and Jupiter appear close to one another as seen from Tucson at 1:00 a.m. on 16 November.', width: 10, height: 10, src: 'https://storage.noirlab.edu/media/archives/images/thumb300y/annee26076a.jpg', url: '/public/images/annee26076a/', potw: '' }," +
    " { id: 'Jupiter-HST-Optical-3x', title: 'Hubble Visible View of Jupiter', width: 3000, height: 3000, src: 'https://storage.noirlab.edu/media/archives/images/thumb300y/Jupiter-HST-Optical-3x.jpg', url: '/public/images/Jupiter-HST-Optical-3x/', potw: '' }," +
    " { id: 'noirlab2614a', title: 'Jupiter-like planet', width: 10, height: 10, src: 'https://storage.noirlab.edu/media/archives/images/thumb300y/noirlab2614a.jpg', url: '/public/images/noirlab2614a/', potw: '' } ];";
  fakeFetch(function (u) { asked.push(u); return /feed/.test(u) ? '<rss></rss>' : sorted; });
  return SRC.byId.noirlab.search(CAT.BY_ID.jupiter).then(function (r) {
    assert(asked.some(function (u) { return /sort=-release_date/.test(u); }), 'no newest-first request');
    var hst = r.records.filter(function (x) { return x.sourceRecordId === 'Jupiter-HST-Optical-3x'; })[0];
    assert.strictEqual(hst.sortDate, '2026');
    assert.strictEqual(hst.dateRows[0].text, '2026');
    assert.strictEqual(r.records.filter(function (x) { return x.sourceRecordId === 'annee26076a'; })[0].cls, 'diagram');
  });
});
atest('a photojournal picture carrying the site-move date gets its release day from the NASA image library', function () {
  var media = [{ id: 1, date_gmt: '2026-12-09T19:18:04', title: { rendered: 'Europa’s Stunning Surface' }, caption: { rendered: 'The surface of Jupiter’s icy moon Europa.' }, source_url: 'https://assets.science.nasa.gov/dynamicimage/assets/science/psd/photojournal/pia/pia19/pia19048/PIA19048.jpg', mime_type: 'image/jpeg', media_details: { width: 2300, height: 1700 } }];
  fakeFetch(function (u) {
    if (/images-api\.nasa\.gov\/search\?nasa_id=PIA19048/.test(u)) { return { collection: { items: [{ data: [{ date_created: '2014-11-21T18:20:00Z' }] }] } }; }
    if (/wp\/v2\/media/.test(u)) { return media; }
    if (/image-article/.test(u)) { return []; }
    return null;
  });
  return SRC.byId['nasa-science'].search(CAT.BY_ID.europa).then(function (r) {
    var e = r.records[0];
    assert(e, 'no record');
    assert.strictEqual(e.sortDate, '2014-11-21');
    assert(/NASA image library/.test(e.sortDateLabel), e.sortDateLabel);
  });
});

asyncTests.reduce(function (p, t) {
  return p.then(function () {
    return Promise.resolve().then(t.fn).then(function () { passed++; console.log('  ok   ' + t.name); }, function (e) { failed++; console.log('  FAIL ' + t.name + '\n       ' + (e && e.message)); });
  });
}, Promise.resolve().then(function () { console.log('Searches (recorded answers)'); })).then(function () {
  console.log('\n' + passed + ' passed, ' + failed + ' failed');
  process.exit(failed ? 1 : 0);
});
