/* Asks candidate image sources whether a web page on another site may read them (CORS), and shows the start of each answer. */
(function () {
  'use strict';
  var today = new Date().toISOString().slice(0, 10);
  var U = [
    'https://alasky.cds.unistra.fr/MocServer/query?expr=(ID%3D*Euclid*%7C%7CID%3D*JWST*%7C%7CID%3D*eROSITA*%7C%7CID%3D*Chandra*%7C%7CID%3D*GALEX*%7C%7CID%3D*allWISE*%7C%7CID%3D*unWISE*%7C%7CID%3D*Spitzer*%7C%7CID%3D*Herschel*%7C%7CID%3D*Rubin*%7C%7CID%3D*DESI*%7C%7CID%3D*SDSS*)%26%26dataproduct_type%3Dimage%26%26hips_tile_format%3D*jpeg*&get=record&fmt=json&fields=ID,obs_title,hips_release_date,moc_sky_fraction,hips_tile_format,em_min,em_max,t_min,t_max',
    'https://services.swpc.noaa.gov/products/animations/suvi-primary-304.json',
    'https://services.swpc.noaa.gov/products/animations/suvi-primary-171.json',
    'https://services.swpc.noaa.gov/images/animations/suvi/primary/304/',
    'https://sdo.gsfc.nasa.gov/assets/img/browse/' + today.replace(/-/g, '/') + '/',
    'https://sdo.gsfc.nasa.gov/assets/img/latest/',
    'https://archive-api.lco.global/frames/?OBJECT=M51&RLEVEL=91&public=true&limit=3',
    'https://www.flickr.com/services/feeds/photos_public.gne?id=50785054@N03&format=json&nojsoncallback=1',
    'https://cdn.star.nesdis.noaa.gov/GOES19/ABI/FD/GEOCOLOR/',
    'https://archive.stsci.edu/hst/search.php?target=M51&outputformat=JSON&max_records=3&action=Search',
    'https://archive.stsci.edu/jwst/search.php?target=M51&outputformat=JSON&max_records=3&action=Search',
    'https://hla.stsci.edu/cgi-bin/hlaSIAP.cgi?pos=202.47,47.19&size=0.1&format=image/jpeg',
    'https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetCapabilities&VERSION=1.3.0',
    'https://www.legacysurvey.org/viewer/jpeg-cutout?ra=202.47&dec=47.19&layer=ls-dr10&pixscale=1&size=64',
    'https://skyserver.sdss.org/dr18/SkyServerWS/ImgCutout/getjpeg?ra=202.47&dec=47.19&scale=1&width=64&height=64',
    'https://mars.nasa.gov/rss/api/?feed=raw_images&category=msl&feedtype=json&num=3'
  ];
  // ?u=<url>&n=<chars> probes one address and shows that much of the answer.
  var qu = /[?&]u=([^&]+)/.exec(location.search), qn = /[?&]n=(\d+)/.exec(location.search);
  if (qu) { U = [decodeURIComponent(qu[1])]; }
  var N = qn ? +qn[1] : 260;
  // &g=<regex> shows only the parts of the answer that match, from the end backwards.
  var qg = /[?&]g=([^&]+)/.exec(location.search), G = qg ? new RegExp(decodeURIComponent(qg[1]), 'g') : null;
  var out = document.getElementById('out'), st = document.getElementById('state'), rows = [];
  var i = 0, done = 0;
  function one(u) {
    return fetch(u).then(function (r) {
      return r.text().then(function (t) { return r.status + ' ' + (r.headers.get('content-type') || '') + ' ' + t.length + ' chars | ' + (G ? (t.match(G) || []).reverse().join(' ') : t).slice(0, N).replace(/\s+/g, ' '); });
    }, function (e) { return 'BLOCKED ' + e; }).then(function (s) { rows.push(u + '\n   ' + s); });
  }
  function next() { if (i >= U.length) { return; } var u = U[i++]; one(u).then(function () { done++; st.textContent = done + '/' + U.length; out.textContent = rows.join('\n'); if (done === U.length) { st.textContent = 'Done'; } next(); }); }
  for (var k = 0; k < 4; k++) { next(); }
})();
