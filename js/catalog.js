/*
  What's up? (Aakash ma K chha?) — object catalog
  ---------------------------------
  Every object the site knows by name. Each entry gives:
    id    short unique id (used in URLs)
    n     display name
    c     category id (see CATEGORIES)
    a     other names and catalogue designations (used for search and for matching image titles)
    d     one-line description
    l     "look for": what a student can spot in the images
    q     search terms sent to the image archives (defaults to the name)
    x     phrases that mean an image is about something else (e.g. "Orion spacecraft")
    k     constellation id, where it helps
    see   ids of other objects people often mean by the same word (shown as a chooser)
    o     for constellations: ids of notable objects inside it

  Adding an object: copy a line, give it a new id, and it appears in search, browse and the index.
*/
(function (root) {
  'use strict';

  var CATEGORIES = [
    { id: 'planets', name: 'Planets', blurb: 'The eight planets that orbit the Sun.' },
    { id: 'dwarf', name: 'Dwarf planets', blurb: 'Round worlds that share their orbits with other bodies.' },
    { id: 'moons', name: 'Moons', blurb: 'Natural satellites, from our Moon to the ocean worlds of Jupiter and Saturn.' },
    { id: 'stars', name: 'Sun and stars', blurb: 'Our Sun and some of the best-known stars in the sky.' },
    { id: 'small', name: 'Asteroids', blurb: 'Rocky and metal bodies, many visited by spacecraft.' },
    { id: 'comets', name: 'Comets', blurb: 'Icy visitors that grow tails near the Sun, and interstellar objects.' },
    { id: 'galaxies', name: 'Galaxies', blurb: 'Island universes of billions of stars, plus famous deep fields.' },
    { id: 'nebulae', name: 'Nebulae', blurb: 'Clouds of gas and dust where stars are born, and what dying stars leave behind.' },
    { id: 'clusters', name: 'Star clusters', blurb: 'Families of stars born together.' },
    { id: 'blackholes', name: 'Black holes', blurb: 'Places where gravity is so strong that light cannot escape.' },
    { id: 'exoplanets', name: 'Exoplanets', blurb: 'Planets around other stars. Most pictures of them are illustrations, and the site labels them.' },
    { id: 'constellations', name: 'Constellations', blurb: 'Star patterns in the night sky, with the objects worth finding in each.' }
  ];

  var E = [];
  function add(id, n, c, a, d, l, opt) {
    var o = { id: id, n: n, c: c, a: a ? a.split('|') : [], d: d, l: l || '' };
    if (opt) { for (var k in opt) { if (Object.prototype.hasOwnProperty.call(opt, k)) { o[k] = opt[k]; } } }
    E.push(o);
  }

  /* ---------- Planets ---------- */
  add('mercury', 'Mercury', 'planets', '', 'Smallest planet and closest to the Sun.', 'Craters everywhere, long cliffs called scarps, and bright rays around young craters.',
    { x: ['Project Mercury', 'Mercury-Atlas', 'Mercury-Redstone', 'Mercury Seven', 'Mercury 7', 'Mercury capsule', 'Freedom 7', 'Friendship 7', 'astronaut'] });
  add('venus', 'Venus', 'planets', '', 'Hottest planet, wrapped in thick clouds of sulfuric acid.', 'Smooth cloud tops in ultraviolet, and radar maps of volcanoes under the clouds.');
  add('earth', 'Earth', 'planets', 'Blue Marble|Pale Blue Dot', 'Our home planet, seen from space.', 'Weather systems, city lights at night, and Earth as a tiny dot from far away.',
    { q: ['Earth from space', 'Blue Marble', 'Pale Blue Dot'] });
  add('mars', 'Mars', 'planets', 'Red Planet', 'The red planet, explored by orbiters and rovers.', 'Olympus Mons, Valles Marineris, polar ice caps, dust storms and rover tracks.',
    { x: ['Mars Desert Research', 'Mars rover model', 'mockup', 'mock-up', 'Mars Hill', 'Mars Yard', 'prototype', 'research drone', 'Mars analog'] });
  add('jupiter', 'Jupiter', 'planets', '', 'Largest planet, a gas giant with a storm bigger than Earth.', 'The Great Red Spot, striped cloud belts, polar cyclones seen by Juno, and faint rings.');
  add('saturn', 'Saturn', 'planets', '', 'Gas giant famous for its bright rings.', 'Ring gaps such as the Cassini Division, the hexagon storm at the north pole, and ring shadows.');
  add('uranus', 'Uranus', 'planets', '', 'Ice giant that spins on its side.', 'Faint rings, a pale cyan colour, and bright storms in infrared images.');
  add('neptune', 'Neptune', 'planets', '', 'Farthest planet, an ice giant with supersonic winds.', 'Dark storms, bright methane clouds, and thin rings in Webb images.');

  /* ---------- Dwarf planets ---------- */
  add('pluto', 'Pluto', 'dwarf', '134340 Pluto', 'Dwarf planet in the Kuiper Belt, visited by New Horizons in 2015.', 'The heart-shaped plain Sputnik Planitia, ice mountains, and blue haze layers.');
  add('ceres', 'Ceres', 'dwarf', '1 Ceres', 'Largest object in the asteroid belt, visited by Dawn.', 'Bright salt deposits in Occator Crater and the lone mountain Ahuna Mons.',
    { see: ['vesta'] });
  add('eris', 'Eris', 'dwarf', '136199 Eris', 'Distant dwarf planet about the size of Pluto.', 'Only small, blurry points of light exist. Larger pictures are illustrations.');
  add('haumea', 'Haumea', 'dwarf', '136108 Haumea', 'Fast-spinning, egg-shaped dwarf planet with a ring.', 'Mostly illustrations. Real images show only a point of light.');
  add('makemake', 'Makemake', 'dwarf', '136472 Makemake', 'Bright dwarf planet in the Kuiper Belt.', 'Mostly illustrations. Real images show only a point of light.');

  /* ---------- Moons ---------- */
  add('moon', 'Moon', 'moons', 'the Moon|Luna|Earth\'s Moon', 'Earth\'s only natural satellite.', 'Dark maria, bright highland craters, the far side, and Apollo landing sites.',
    { q: ['Moon', 'lunar surface', 'full moon'], x: ['moonwalk', 'astronaut', 'Moon Tree', 'Moon rock sample', 'mockup', 'mock-up', 'Saturn\'s moon', 'Jupiter\'s moon', 'Saturnian moon', 'Jovian moon', 'moon of Saturn', 'moon of Jupiter', 'Martian moon', 'moons of', 'Neptune\'s moon', 'Pluto\'s moon', 'Uranus\' moon', 'icy moon', 'moon Titan', 'moon Europa', 'moon Enceladus'] });
  add('phobos', 'Phobos', 'moons', '', 'Larger, lumpy moon of Mars.', 'Stickney Crater and long grooves across the surface.');
  add('deimos', 'Deimos', 'moons', '', 'Small outer moon of Mars.', 'A smooth surface with crater-filling dust.');
  add('io', 'Io', 'moons', 'Jupiter I', 'Jupiter\'s volcanic moon, the most volcanically active world known.', 'Lava lakes, volcanic plumes, and yellow-orange sulfur deposits.',
    { x: ['Iowa', 'I/O'] });
  add('europa', 'Europa', 'moons', 'Jupiter II', 'Icy moon of Jupiter with a hidden ocean under its crust.', 'Cracks and ridges called lineae, and chaos terrain such as Conamara Chaos.',
    { x: ['Europa Clipper spacecraft in', 'cleanroom', 'clean room', 'technicians'] });
  add('ganymede', 'Ganymede', 'moons', 'Jupiter III', 'Largest moon in the solar system, bigger than Mercury.', 'Bright grooved terrain beside dark, older regions.');
  add('callisto', 'Callisto', 'moons', 'Jupiter IV', 'Heavily cratered moon of Jupiter.', 'Valhalla, a huge multi-ring impact basin.');
  add('titan', 'Titan', 'moons', 'Saturn VI', 'Saturn\'s largest moon, with a thick orange haze and methane lakes.', 'Lakes near the north pole in radar images, and the Huygens probe\'s surface view.',
    { x: ['Titan rocket', 'Titan II', 'Titan III', 'Titan IV', 'Titan-Centaur', 'Gemini-Titan', 'DragonCam'] });
  add('enceladus', 'Enceladus', 'moons', 'Saturn II', 'Small icy moon of Saturn that sprays water into space.', 'Jets from the "tiger stripe" cracks near the south pole.');
  add('mimas', 'Mimas', 'moons', 'Saturn I', 'Small moon of Saturn with one giant crater.', 'Herschel Crater, which makes Mimas look like a "Death Star".');
  add('iapetus', 'Iapetus', 'moons', 'Saturn VIII', 'Two-toned moon of Saturn.', 'One side dark, one side bright, and a ridge along its equator.');
  add('rhea', 'Rhea', 'moons', 'Saturn V', 'Saturn\'s second-largest moon.', 'Bright wispy cliffs and old craters.');
  add('dione', 'Dione', 'moons', 'Saturn IV', 'Icy moon of Saturn.', 'Bright ice cliffs and views with Saturn\'s rings behind it.');
  add('hyperion', 'Hyperion', 'moons', 'Saturn VII', 'Spongy-looking, tumbling moon of Saturn.', 'Deep, sharp-edged craters that look like a sponge.',
    { x: ['Landsat', 'EO-1', 'Earth Observing', 'supercluster', 'proto-supercluster', 'galaxies'] });
  add('miranda', 'Miranda', 'moons', 'Uranus V', 'Small moon of Uranus with a patchwork surface.', 'Verona Rupes, one of the tallest cliffs in the solar system.');
  add('triton', 'Triton', 'moons', 'Neptune I', 'Neptune\'s largest moon, orbiting backwards.', 'Pink nitrogen ice and dark streaks from geysers, seen by Voyager 2.',
    { x: ['buoy', 'bouy', 'El Nino', 'El Niño', 'Pacific Ocean'] });
  add('charon', 'Charon', 'moons', 'Pluto I', 'Pluto\'s largest moon.', 'The reddish polar cap nicknamed Mordor Macula.');

  /* ---------- Sun and stars ---------- */
  add('sun', 'Sun', 'stars', 'the Sun|Sol', 'Our star, observed every day by solar observatories.', 'Sunspots, solar flares, prominences, and coronal loops in ultraviolet.',
    { q: ['Sun', 'solar flare', 'solar prominence'], x: ['sunrise', 'sunset', 'sunshade', 'sunshield', 'Sun-Earth Day', 'noctilucent', 'glint', 'sunglint', 'sun glint'] });
  add('sirius', 'Sirius', 'stars', 'Alpha Canis Majoris|Dog Star|Sirius A', 'Brightest star in the night sky, with a white-dwarf companion.', 'Sirius B, the faint white dwarf beside the bright star.', { k: 'canismajor' });
  add('betelgeuse', 'Betelgeuse', 'stars', 'Alpha Orionis', 'Red supergiant in Orion that dimmed sharply in 2019–2020.', 'The red glow of a dying giant star and the dust it sheds.', { k: 'orion' });
  add('rigel', 'Rigel', 'stars', 'Beta Orionis', 'Blue supergiant marking Orion\'s foot.', 'Nearby reflection nebulae such as the Witch Head Nebula.', { k: 'orion' });
  add('proxima', 'Proxima Centauri', 'stars', 'Alpha Centauri C|Proxima', 'Nearest star to the Sun, a small red dwarf.', 'Only a bright point in Hubble images. Planet pictures are illustrations.',
    { k: 'centaurus', see: ['proximab'] });
  add('alphacen', 'Alpha Centauri', 'stars', 'Rigil Kentaurus|Alpha Centauri A|Alpha Centauri B', 'Closest star system to the Sun, a pair of Sun-like stars.', 'The two bright stars close together.', { k: 'centaurus' });
  add('polaris', 'Polaris', 'stars', 'North Star|Alpha Ursae Minoris|Pole Star', 'The North Star, almost directly above Earth\'s North Pole.', 'Star-trail photos that circle around it.', { k: 'ursaminor' });
  add('vega', 'Vega', 'stars', 'Alpha Lyrae', 'Bright blue-white star with a dusty disk around it.', 'The smooth debris disk seen in infrared.', { k: 'lyra', x: ['Vega Island', 'Collado-Vega', 'Collado', 'Vega rocket', 'Vega launcher', 'Vega-C', 'VV0', 'Entrevista', 'Presentación'] });
  add('antares', 'Antares', 'stars', 'Alpha Scorpii', 'Red supergiant at the heart of Scorpius.', 'Colourful clouds of the Rho Ophiuchi region beside it.', { k: 'scorpius', x: ['Antares rocket', 'Antares launch', 'Hot Fire', 'Broll', 'B-roll', 'flames', 'engine', 'Apollo 14', 'lunar module', 'Heliospheric', 'Orbital Sciences', 'Orbital ATK', 'Northrop Grumman', 'Wallops', 'Cygnus', 'Mid-Atlantic Regional Spaceport', 'launch'] });
  add('aldebaran', 'Aldebaran', 'stars', 'Alpha Tauri', 'Orange giant star, the eye of Taurus.', 'Its place in front of the Hyades cluster.', { k: 'taurus' });
  add('fomalhaut', 'Fomalhaut', 'stars', 'Alpha Piscis Austrini', 'Young star with a wide dusty ring.', 'The dust belts imaged by Hubble and Webb.');
  add('etacar', 'Eta Carinae', 'stars', 'Eta Car|η Carinae', 'Massive, unstable star system that erupted in the 1840s.', 'The Homunculus Nebula, two lobes of gas thrown out by the eruption.', { k: 'carina' });
  add('wr124', 'WR 124', 'stars', 'Wolf-Rayet 124|Wolf–Rayet 124', 'Rare, massive Wolf-Rayet star shedding its outer layers.', 'The clumpy halo of gas and dust in Webb\'s image.', { k: 'sagitta' });
  add('earendel', 'Earendel', 'stars', 'WHL0137-LS', 'Most distant single star ever seen, magnified by a galaxy cluster.', 'A dot along the stretched "Sunrise Arc" galaxy.');
  add('mira', 'Mira', 'stars', 'Omicron Ceti', 'Pulsing red giant that leaves a comet-like tail.', 'The long tail seen in ultraviolet by GALEX.', { x: ['Mira este', 'canal de YouTube', 'en español', 'Créditos'] });

  /* ---------- Asteroids and small bodies ---------- */
  add('vesta', 'Vesta', 'small', '4 Vesta', 'Second-largest object in the asteroid belt, visited by Dawn.', 'Rheasilvia, a giant impact basin at the south pole with a central peak.');
  add('bennu', 'Bennu', 'small', '101955 Bennu', 'Rubble-pile asteroid sampled by OSIRIS-REx in 2020.', 'Boulders everywhere and the sample site Nightingale.');
  add('ryugu', 'Ryugu', 'small', '162173 Ryugu', 'Diamond-shaped asteroid sampled by Japan\'s Hayabusa2.', 'The spinning-top shape and the ridge around its equator.');
  add('itokawa', 'Itokawa', 'small', '25143 Itokawa', 'Peanut-shaped asteroid visited by Hayabusa.', 'Smooth areas beside rough, boulder-covered ground.');
  add('eros', 'Eros', 'small', '433 Eros', 'Near-Earth asteroid where NEAR Shoemaker landed in 2001.', 'The saddle-shaped crater Himeros.',
    { x: ['Cupid', 'Amor', 'Psyche', 'painting', 'sculpture', 'statue', 'mythology', 'Inventarnummer'] });
  add('dimorphos', 'Dimorphos', 'small', 'Didymos B', 'Small moon of Didymos that the DART spacecraft hit in 2022.', 'The debris trail after the impact, seen by Hubble.', { see: ['didymos'] });
  add('didymos', 'Didymos', 'small', '65803 Didymos', 'Near-Earth asteroid with a small moon, Dimorphos.', 'DART\'s last images before impact.');
  add('psyche', 'Psyche', 'small', '16 Psyche', 'Metal-rich asteroid being visited by the Psyche spacecraft.', 'Until arrival in 2029 most pictures are illustrations.',
    { q: ['16 Psyche', 'Psyche asteroid'], x: ['butterfly', 'Cupid', 'Amor', 'Jupiter and the Gods', 'Inventarnummer', 'painting', 'sculpture', 'statue', 'mythology', 'Eros and Psyche', 'Fuseli', 'von Max', 'Befreite', 'the fates', 'fairing', 'solar array', 'stowed', 'logos'] });
  add('apophis', 'Apophis', 'small', '99942 Apophis', 'Near-Earth asteroid that passes very close to Earth in 2029.', 'Radar images and illustrations of its 2029 flyby.');
  add('arrokoth', 'Arrokoth', 'small', '486958 Arrokoth|Ultima Thule|2014 MU69', 'Two-lobed Kuiper Belt object visited by New Horizons in 2019.', 'The two flattened lobes joined at a narrow neck.');
  add('ida', 'Ida', 'small', '243 Ida|Dactyl', 'Asteroid with a tiny moon, Dactyl, found by Galileo.', 'Dactyl, the small moon beside it.',
    { x: ['Hurricane', 'Tropical Storm', 'storm', 'Louisiana', 'Gulf Coast', 'TRMM', 'New Orleans', 'flood', 'floods', 'flash flood', 'flash floods', 'rainfall', 'remnants'] });
  add('lutetia', 'Lutetia', 'small', '21 Lutetia', 'Large asteroid photographed by ESA\'s Rosetta.', 'Crater-covered surface and landslides.');

  /* ---------- Comets ---------- */
  add('halley', 'Halley\'s Comet', 'comets', '1P/Halley|Comet Halley|Halley', 'The most famous periodic comet, back every 75–76 years.', 'The dark nucleus photographed by Giotto in 1986.');
  add('67p', 'Comet 67P/Churyumov–Gerasimenko', 'comets', '67P|Churyumov-Gerasimenko|Churyumov–Gerasimenko|Comet 67P', 'Duck-shaped comet orbited by ESA\'s Rosetta.', 'The two lobes, jets of gas, and the Philae lander\'s site.', { q: ['67P', 'Churyumov-Gerasimenko'] });
  add('halebopp', 'Comet Hale-Bopp', 'comets', 'C/1995 O1|Hale-Bopp|Hale–Bopp', 'Great comet of 1997, visible to the eye for 18 months.', 'Two tails: a blue ion tail and a white dust tail.');
  add('neowise', 'Comet NEOWISE', 'comets', 'C/2020 F3', 'Bright comet of July 2020.', 'A curved dust tail over the horizon in astronaut and ground photos.', { q: ['Comet NEOWISE', 'C/2020 F3'] });
  add('sl9', 'Comet Shoemaker–Levy 9', 'comets', 'Shoemaker-Levy 9|D/1993 F2|SL9', 'Comet that broke apart and hit Jupiter in 1994.', 'The "string of pearls" fragments and dark impact scars on Jupiter.');
  add('tempel1', 'Comet Tempel 1', 'comets', '9P/Tempel|Tempel 1', 'Comet struck by NASA\'s Deep Impact probe in 2005.', 'The bright flash and plume from the impact.');
  add('hartley2', 'Comet Hartley 2', 'comets', '103P/Hartley|Hartley 2', 'Small, active comet visited by EPOXI in 2010.', 'Jets of carbon dioxide from the small nucleus.');
  add('wild2', 'Comet Wild 2', 'comets', '81P/Wild|Wild 2', 'Comet whose dust was brought to Earth by Stardust.', 'Flat-floored pits on the nucleus.');
  add('tsuchinshan', 'Comet Tsuchinshan–ATLAS', 'comets', 'C/2023 A3|Tsuchinshan-ATLAS', 'Bright comet of October 2024.', 'Long tail photographed from the ground and the space station.', { q: ['Tsuchinshan-ATLAS', 'C/2023 A3'] });
  add('3iatlas', '3I/ATLAS', 'comets', 'C/2025 N1|3I ATLAS', 'Third known interstellar object, a comet found in July 2025.', 'A small fuzzy coma in Hubble and spacecraft images.', { q: ['3I/ATLAS', 'interstellar comet'] });
  add('oumuamua', '\'Oumuamua', 'comets', 'Oumuamua|1I/2017 U1|ʻOumuamua', 'First known interstellar object, found in 2017.', 'Only a faint point was ever seen. Long, cigar-shaped pictures are illustrations.');

  /* ---------- Galaxies ---------- */
  add('milkyway', 'Milky Way', 'galaxies', 'our galaxy|Galactic Center', 'Our home galaxy, seen edge-on from inside.', 'Dark dust lanes and the bright galactic centre toward Sagittarius.', { see: ['sgra'] });
  add('m31', 'Andromeda Galaxy', 'galaxies', 'Andromeda|M31|Messier 31|NGC 224', 'Nearest large spiral galaxy, 2.5 million light-years away.', 'Dust lanes, its two companion galaxies M32 and M110, and single stars in Hubble mosaics.',
    { q: ['Andromeda Galaxy', 'M31'], k: 'andromeda', see: ['c_andromeda'], x: ['Andromeda constellation'] });
  add('m33', 'Triangulum Galaxy', 'galaxies', 'M33|Messier 33|NGC 598', 'Third-largest galaxy in our Local Group.', 'Pink star-forming regions such as NGC 604.', { q: ['Triangulum Galaxy', 'M33'] });
  add('lmc', 'Large Magellanic Cloud', 'galaxies', 'LMC', 'Satellite galaxy of the Milky Way, seen from the southern hemisphere.', 'The Tarantula Nebula, the brightest star-forming region nearby.');
  add('smc', 'Small Magellanic Cloud', 'galaxies', 'SMC', 'Small satellite galaxy near the Large Magellanic Cloud.', 'Young star clusters such as NGC 346.');
  add('m51', 'Whirlpool Galaxy', 'galaxies', 'M51|Messier 51|NGC 5194|M51a', 'Face-on spiral pulling on a smaller companion galaxy.', 'Sharp spiral arms and the companion NGC 5195.', { q: ['Whirlpool Galaxy', 'M51'] });
  add('m104', 'Sombrero Galaxy', 'galaxies', 'M104|Messier 104|NGC 4594', 'Spiral galaxy seen almost edge-on, shaped like a hat.', 'The bright bulge and the dark dust ring.', { q: ['Sombrero Galaxy', 'M104'] });
  add('m101', 'Pinwheel Galaxy', 'galaxies', 'M101|Messier 101|NGC 5457', 'Large face-on spiral galaxy in Ursa Major.', 'Lopsided arms dotted with star-forming regions.', { q: ['Pinwheel Galaxy', 'M101'], k: 'ursamajor' });
  add('m82', 'Cigar Galaxy', 'galaxies', 'M82|Messier 82|NGC 3034', 'Starburst galaxy blowing out red filaments of gas.', 'Red plumes of hydrogen above and below the disk.', { q: ['Cigar Galaxy', 'M82'], k: 'ursamajor' });
  add('m81', 'Bode\'s Galaxy', 'galaxies', 'M81|Messier 81|NGC 3031', 'Bright spiral galaxy beside the Cigar Galaxy.', 'Smooth, tightly wound spiral arms.', { q: ['M81', 'Bode\'s Galaxy'], k: 'ursamajor' });
  add('m83', 'Southern Pinwheel Galaxy', 'galaxies', 'M83|Messier 83|NGC 5236', 'Barred spiral galaxy full of star birth.', 'Pink star-forming knots along the arms.', { q: ['M83', 'Southern Pinwheel'] });
  add('m87', 'Messier 87', 'galaxies', 'M87|Virgo A|NGC 4486', 'Giant elliptical galaxy in Virgo with a jet from its central black hole.', 'The blue jet of particles shooting out of the core.',
    { q: ['M87', 'Messier 87'], see: ['m87bh'], k: 'virgo' });
  add('cena', 'Centaurus A', 'galaxies', 'NGC 5128|Cen A', 'Nearby active galaxy with a dark dust lane and huge radio jets.', 'The dust lane across the middle and jets in X-ray and radio composites.',
    { see: ['c_centaurus'], k: 'centaurus' });
  add('cartwheel', 'Cartwheel Galaxy', 'galaxies', 'ESO 350-40', 'Ring galaxy formed by a collision.', 'The outer ring and inner ring, like a wagon wheel.');
  add('stephans', 'Stephan\'s Quintet', 'galaxies', 'Hickson Compact Group 92|HCG 92', 'Group of five galaxies, four of them interacting.', 'Shock waves and tidal tails between the galaxies.');
  add('antennae', 'Antennae Galaxies', 'galaxies', 'NGC 4038|NGC 4039', 'Two colliding galaxies.', 'Long tidal tails and bright star clusters made by the crash.');
  add('ngc1300', 'NGC 1300', 'galaxies', '', 'Classic barred spiral galaxy.', 'The straight central bar and the spiral inside the core.');
  add('ngc1365', 'NGC 1365', 'galaxies', 'Great Barred Spiral Galaxy', 'Large barred spiral galaxy in Fornax.', 'Dust lanes along the bar in Webb\'s infrared image.');
  add('m64', 'Black Eye Galaxy', 'galaxies', 'M64|Messier 64|NGC 4826', 'Spiral galaxy with a dark band of dust in front of its core.', 'The dark "eye" of dust.', { q: ['Black Eye Galaxy', 'M64'] });
  add('hoag', 'Hoag\'s Object', 'galaxies', 'PGC 54559', 'Rare ring galaxy with a nearly perfect ring.', 'The yellow core inside a blue ring.');
  add('tadpole', 'Tadpole Galaxy', 'galaxies', 'UGC 10214|Arp 188', 'Disrupted spiral with a long tail of stars.', 'A tail of stars about 280,000 light-years long.');
  add('hudf', 'Hubble Ultra Deep Field', 'galaxies', 'HUDF|Ultra Deep Field|Hubble Deep Field|Hubble eXtreme Deep Field|XDF', 'Thousands of distant galaxies in a tiny patch of sky.', 'Small red smudges, some of the oldest galaxies seen.', { q: ['Hubble Ultra Deep Field', 'Hubble Deep Field'] });
  add('smacs0723', 'Webb\'s First Deep Field', 'galaxies', 'SMACS 0723|SMACS J0723', 'Galaxy cluster SMACS 0723, Webb\'s first full-colour image.', 'Arcs of light from galaxies bent by the cluster\'s gravity.', { q: ['SMACS 0723', 'Webb First Deep Field'] });
  add('abell2744', 'Pandora\'s Cluster', 'galaxies', 'Abell 2744', 'Merging galaxy cluster used as a cosmic magnifying glass.', 'Lensed, stretched galaxies behind the cluster.', { q: ['Abell 2744', 'Pandora\'s Cluster'] });
  add('bullet', 'Bullet Cluster', 'galaxies', '1E 0657-558|1E 0657-56', 'Two colliding galaxy clusters, key evidence for dark matter.', 'Pink hot gas (X-ray) separated from blue mapped mass.');

  /* ---------- Nebulae ---------- */
  add('m42', 'Orion Nebula', 'nebulae', 'M42|Messier 42|NGC 1976|Great Orion Nebula', 'Nearest large star-forming region, visible to the naked eye in Orion\'s sword.', 'The Trapezium stars at the centre and young stars with dusty disks.',
    { q: ['Orion Nebula', 'M42'], k: 'orion', x: ['Orion spacecraft', 'Orion capsule', 'Orion crew', 'Artemis'] });
  add('m16', 'Eagle Nebula', 'nebulae', 'M16|Messier 16|NGC 6611', 'Star-forming region home to the Pillars of Creation.', 'The Pillars of Creation and the Spire.', { q: ['Eagle Nebula', 'M16'], k: 'serpens', see: ['pillars'] });
  add('pillars', 'Pillars of Creation', 'nebulae', 'Pillars of Creation in M16', 'Three columns of gas and dust inside the Eagle Nebula (M16).', 'Newborn stars at the pillar tips, in Hubble and Webb views.', { k: 'serpens' });
  add('carina', 'Carina Nebula', 'nebulae', 'NGC 3372|Eta Carinae Nebula|Great Carina Nebula', 'Huge star-forming nebula in the southern sky.', 'The Cosmic Cliffs, Mystic Mountain and Eta Carinae.', { q: ['Carina Nebula', 'NGC 3372'], k: 'carina', see: ['cosmiccliffs'] });
  add('cosmiccliffs', 'Cosmic Cliffs', 'nebulae', 'NGC 3324', 'Edge of a star-forming cavity in the Carina Nebula, Webb\'s first images.', 'Jets from young stars along the cliff edge.', { q: ['Cosmic Cliffs', 'NGC 3324'], k: 'carina' });
  add('m1', 'Crab Nebula', 'nebulae', 'M1|Messier 1|NGC 1952|Taurus A', 'Remains of a star that exploded in 1054.', 'Glowing filaments and the spinning pulsar at the centre.', { q: ['Crab Nebula', 'M1'], k: 'taurus' });
  add('m57', 'Ring Nebula', 'nebulae', 'M57|Messier 57|NGC 6720', 'Planetary nebula: the gas shed by a dying Sun-like star.', 'The ring of gas and the white dwarf in the middle.', { q: ['Ring Nebula', 'M57'], k: 'lyra' });
  add('helix', 'Helix Nebula', 'nebulae', 'NGC 7293|Eye of God', 'One of the closest planetary nebulae.', 'Comet-shaped knots in the inner ring.');
  add('catseye', 'Cat\'s Eye Nebula', 'nebulae', 'NGC 6543', 'Complex planetary nebula with nested shells.', 'Rings like tree rings around the centre.');
  add('horsehead', 'Horsehead Nebula', 'nebulae', 'Barnard 33|B33', 'Dark cloud shaped like a horse\'s head in Orion.', 'The dark head against red glowing gas.', { k: 'orion' });
  add('m8', 'Lagoon Nebula', 'nebulae', 'M8|Messier 8|NGC 6523', 'Bright star-forming nebula in Sagittarius.', 'Twisting dark lanes and the Hourglass region.', { q: ['Lagoon Nebula', 'M8'], k: 'sagittarius' });
  add('m20', 'Trifid Nebula', 'nebulae', 'M20|Messier 20|NGC 6514', 'Nebula split into three lobes by dark dust.', 'Red emission gas beside blue reflection nebula.', { q: ['Trifid Nebula', 'M20'], k: 'sagittarius' });
  add('southernring', 'Southern Ring Nebula', 'nebulae', 'NGC 3132|Eight-Burst Nebula', 'Planetary nebula imaged by Webb in 2022.', 'The second, dusty star at the centre.');
  add('tarantula', 'Tarantula Nebula', 'nebulae', '30 Doradus|NGC 2070|30 Dor', 'Brightest star-forming region in the Local Group, in the Large Magellanic Cloud.', 'The young cluster R136 and its cavity.');
  add('butterfly', 'Butterfly Nebula', 'nebulae', 'NGC 6302|Bug Nebula', 'Planetary nebula with two wing-like lobes.', 'The wings and the dark dust band at the waist.',
    { x: ['IC 1318', 'Gamma Cygni', 'Sadr', 'M2-9', 'Minkowski 2-9', 'Twin Jet', 'Wings of a Butterfly'] });
  add('veil', 'Veil Nebula', 'nebulae', 'Cygnus Loop|NGC 6960|NGC 6992', 'Remains of a supernova in Cygnus.', 'Thin, lace-like filaments.', { k: 'cygnus' });
  add('rosette', 'Rosette Nebula', 'nebulae', 'NGC 2237|Caldwell 49', 'Rose-shaped star-forming region in Monoceros.', 'The hollow centre carved out by hot young stars.',
    { x: ['Little Rosette', 'Sh2-170', 'Sh 2-170'] });
  add('m17', 'Omega Nebula', 'nebulae', 'M17|Messier 17|Swan Nebula|NGC 6618', 'Bright star-forming region in Sagittarius.', 'Ridges of gas lit by young massive stars.', { q: ['Omega Nebula', 'M17'], k: 'sagittarius' });
  add('m27', 'Dumbbell Nebula', 'nebulae', 'M27|Messier 27|NGC 6853', 'Bright planetary nebula in Vulpecula.', 'The hourglass shape and knots in the gas.', { q: ['Dumbbell Nebula', 'M27'] });
  add('casa', 'Cassiopeia A', 'nebulae', 'Cas A|3C 461', 'Young supernova remnant, about 340 years old.', 'Expanding shell in X-ray and the "Green Monster" in Webb\'s image.', { k: 'cassiopeia' });
  add('rhooph', 'Rho Ophiuchi', 'nebulae', 'Rho Ophiuchi cloud complex|Rho Oph', 'One of the closest star-forming regions to Earth.', 'Webb\'s 2023 anniversary image of jets and young stars.');
  add('bubble', 'Bubble Nebula', 'nebulae', 'NGC 7635', 'Bubble of gas blown by one massive star.', 'The round shell and the bright star off-centre.', { k: 'cassiopeia' });
  add('northamerica', 'North America Nebula', 'nebulae', 'NGC 7000', 'Emission nebula shaped like the continent.', 'The dark "Gulf of Mexico" and the Cygnus Wall.', { k: 'cygnus' });

  /* ---------- Star clusters ---------- */
  add('m45', 'Pleiades', 'clusters', 'M45|Messier 45|Seven Sisters|Krittika', 'Bright young star cluster in Taurus, seen with the naked eye.', 'Blue reflection nebula around the brightest stars.', { q: ['Pleiades', 'M45'], k: 'taurus' });
  add('omegacen', 'Omega Centauri', 'clusters', 'NGC 5139|ω Centauri', 'Largest globular cluster of the Milky Way, about 10 million stars.', 'Crowded core of red and blue stars.', { k: 'centaurus' });
  add('47tuc', '47 Tucanae', 'clusters', 'NGC 104|47 Tuc', 'Bright globular cluster near the Small Magellanic Cloud.', 'The dense core and blue stragglers.');
  add('m13', 'Hercules Cluster', 'clusters', 'M13|Messier 13|NGC 6205|Great Hercules Cluster', 'Brightest globular cluster in the northern sky.', 'Hundreds of thousands of stars packed into a ball.', { q: ['M13', 'Hercules Cluster'], k: 'hercules' });
  add('m44', 'Beehive Cluster', 'clusters', 'M44|Messier 44|Praesepe|NGC 2632', 'Open cluster in Cancer, visible as a faint smudge.', 'A loose swarm of stars.', { q: ['Beehive Cluster', 'M44'] });
  add('westerlund1', 'Westerlund 1', 'clusters', 'Wd1', 'One of the most massive young clusters in our galaxy.', 'Giant stars shedding gas in Webb\'s image.');
  add('westerlund2', 'Westerlund 2', 'clusters', 'Wd2', 'Young cluster in the nebula Gum 29, Hubble\'s 25th-anniversary image.', 'Pillars of gas around the cluster.', { k: 'carina' });
  add('r136', 'R136', 'clusters', 'RMC 136', 'Super star cluster at the heart of the Tarantula Nebula.', 'Some of the most massive stars known.');
  add('jewelbox', 'Jewel Box', 'clusters', 'NGC 4755|Kappa Crucis Cluster', 'Colourful open cluster near the Southern Cross.', 'Blue stars with one bright orange star.', { k: 'crux' });
  add('m80', 'Messier 80', 'clusters', 'M80|NGC 6093', 'Dense globular cluster in Scorpius.', 'Bright red giants in a packed core.', { q: ['M80', 'Messier 80'], k: 'scorpius' });

  /* ---------- Black holes ---------- */
  add('sgra', 'Sagittarius A*', 'blackholes', 'Sgr A*|Sagittarius A star|Sagittarius A', 'Supermassive black hole at the centre of the Milky Way.', 'The ring-shaped shadow imaged by the Event Horizon Telescope in 2022, and flares in X-ray.',
    { q: ['Sagittarius A*', 'Sgr A*', 'Milky Way black hole'], k: 'sagittarius', see: ['c_sagittarius'] });
  add('m87bh', 'M87*', 'blackholes', 'M87 black hole|Messier 87 black hole|Pōwehi|Powehi', 'Black hole in galaxy M87, the first black hole ever imaged (2019).', 'The glowing ring around the dark shadow, from the Event Horizon Telescope.',
    { q: ['M87 black hole', 'Event Horizon Telescope'], see: ['m87'], k: 'virgo' });
  add('cygx1', 'Cygnus X-1', 'blackholes', 'Cyg X-1', 'First object widely accepted as a black hole, pulling gas from a giant star.', 'X-ray views. Many pictures are illustrations.', { k: 'cygnus' });

  /* ---------- Exoplanets ---------- */
  add('trappist1', 'TRAPPIST-1', 'exoplanets', 'TRAPPIST-1 system|2MASS J23062928-0502285', 'Red dwarf with seven Earth-sized planets.', 'Mostly illustrations. Webb measurements appear as charts.');
  add('proximab', 'Proxima Centauri b', 'exoplanets', 'Proxima b', 'Planet in the habitable zone of the nearest star.', 'Only illustrations exist. The site labels them.', { see: ['proxima'] });
  add('51peg', '51 Pegasi b', 'exoplanets', 'Dimidium|51 Peg b', 'First exoplanet found around a Sun-like star (1995).', 'Illustrations only.');
  add('kepler186f', 'Kepler-186f', 'exoplanets', 'Kepler 186f', 'First Earth-sized planet found in a habitable zone.', 'Illustrations only.');
  add('hr8799', 'HR 8799', 'exoplanets', 'HR 8799 planets', 'Star with four giant planets photographed directly.', 'Real images showing planets as dots around a blocked-out star.');
  add('betapic', 'Beta Pictoris b', 'exoplanets', 'Beta Pictoris|β Pictoris', 'Young giant planet seen directly beside a dusty disk.', 'The edge-on debris disk and the planet\'s dot.');
  add('wasp39b', 'WASP-39 b', 'exoplanets', 'WASP-39b|Bocaprins', 'Hot gas giant where Webb found carbon dioxide.', 'Spectrum charts from Webb, plus illustrations.');
  add('k218b', 'K2-18 b', 'exoplanets', 'K2-18b', 'Planet larger than Earth studied by Webb for its atmosphere.', 'Spectrum charts and illustrations.');
  add('55cnce', '55 Cancri e', 'exoplanets', 'Janssen|55 Cnc e', 'Hot rocky planet, possibly covered in lava.', 'Illustrations and Webb data charts.');
  add('hd189733b', 'HD 189733 b', 'exoplanets', 'HD 189733b', 'Blue hot Jupiter where it may rain glass sideways.', 'Illustrations only.');

  /* ---------- The rest of the Messier catalogue ----------
     Every Messier object has an entry, so "M 92" or "Messier 92" opens a proper page with a description.
     f: field of view in degrees for the sky-survey picture (see SKY below). */
  var GC = 'A dense ball of old stars that gets more crowded toward the centre.';
  var OC = 'A loose group of young stars, some blue-white and some orange.';
  var SP = 'Spiral arms, dark dust lanes, and pink knots where new stars are forming.';
  var EL = 'A smooth oval glow with no arms, often with many tiny globular clusters around it.';
  var LEN = 'A bright central bulge and a smooth disk with little spiral pattern.';
  function mes(num, n, c, other, d, l, opt) {
    var named = !!n, des = 'M' + num, full = 'Messier ' + num;
    opt = opt || {};
    if (!opt.q) { opt.q = named ? [n, des] : [full, des]; }
    add('m' + num, n || full, c, des + '|' + full + (other ? '|' + other : ''), d, l, opt);
  }
  mes(2, null, 'clusters', 'NGC 7089', 'Globular cluster in Aquarius, about 150,000 stars.', GC, { k: 'aquarius', f: 0.3 });
  mes(3, null, 'clusters', 'NGC 5272', 'Globular cluster in Canes Venatici with many variable stars.', GC, { k: 'canesvenatici', f: 0.35 });
  mes(4, null, 'clusters', 'NGC 6121', 'One of the closest globular clusters, next to Antares in Scorpius.', 'A loose globular with a bar of stars across its middle, and old white dwarfs in Hubble images.', { k: 'scorpius', f: 0.5 });
  mes(5, null, 'clusters', 'NGC 5904', 'Large, bright globular cluster in Serpens.', GC, { k: 'serpens', f: 0.4 });
  mes(6, 'Butterfly Cluster', 'clusters', 'NGC 6405', 'Open cluster in Scorpius whose stars outline a butterfly.', 'The butterfly outline and one bright orange star.', { k: 'scorpius', f: 0.7, x: ['Butterfly Nebula', 'NGC 6302'] });
  mes(7, 'Ptolemy Cluster', 'clusters', 'NGC 6475|Ptolemy\'s Cluster', 'Bright open cluster near the tail of Scorpius, seen without a telescope.', OC, { k: 'scorpius', f: 1.6 });
  mes(9, null, 'clusters', 'NGC 6333', 'Globular cluster near the centre of the Milky Way, in Ophiuchus.', GC, { k: 'ophiuchus', f: 0.25 });
  mes(10, null, 'clusters', 'NGC 6254', 'Bright globular cluster in Ophiuchus.', GC, { k: 'ophiuchus', f: 0.35 });
  mes(11, 'Wild Duck Cluster', 'clusters', 'NGC 6705', 'Rich open cluster in Scutum, shaped like a flying flock of ducks.', 'A V-shaped crowd of several thousand stars.', { f: 0.4 });
  mes(12, null, 'clusters', 'NGC 6218', 'Loose globular cluster in Ophiuchus.', GC, { k: 'ophiuchus', f: 0.35 });
  mes(14, null, 'clusters', 'NGC 6402', 'Globular cluster in Ophiuchus.', GC, { k: 'ophiuchus', f: 0.3 });
  mes(15, null, 'clusters', 'NGC 7078', 'Dense globular cluster in Pegasus that holds a small planetary nebula.', 'The very bright core and the tiny planetary nebula Pease 1.', { k: 'pegasus', f: 0.3 });
  mes(18, null, 'clusters', 'NGC 6613', 'Small open cluster in Sagittarius.', OC, { k: 'sagittarius', f: 0.3 });
  mes(19, null, 'clusters', 'NGC 6273', 'Globular cluster in Ophiuchus, flattened in shape.', GC, { k: 'ophiuchus', f: 0.3 });
  mes(21, null, 'clusters', 'NGC 6531', 'Young open cluster near the Trifid Nebula in Sagittarius.', OC, { k: 'sagittarius', f: 0.4 });
  mes(22, null, 'clusters', 'NGC 6656|Great Sagittarius Cluster', 'One of the brightest globular clusters, in Sagittarius.', GC, { k: 'sagittarius', f: 0.5 });
  mes(23, null, 'clusters', 'NGC 6494', 'Open cluster in Sagittarius.', OC, { k: 'sagittarius', f: 0.6 });
  mes(24, 'Sagittarius Star Cloud', 'clusters', 'IC 4715|Small Sagittarius Star Cloud', 'A window through the dust onto a dense cloud of Milky Way stars.', 'Countless faint stars with dark dust clouds around the edges.', { k: 'sagittarius', f: 2.2 });
  mes(25, null, 'clusters', 'IC 4725', 'Open cluster in Sagittarius, visible without a telescope.', OC, { k: 'sagittarius', f: 0.8 });
  mes(26, null, 'clusters', 'NGC 6694', 'Small open cluster in Scutum.', OC, { f: 0.3 });
  mes(28, null, 'clusters', 'NGC 6626', 'Globular cluster in Sagittarius.', GC, { k: 'sagittarius', f: 0.25 });
  mes(29, null, 'clusters', 'NGC 6913', 'Small open cluster in Cygnus.', OC, { k: 'cygnus', f: 0.3 });
  mes(30, null, 'clusters', 'NGC 7099', 'Globular cluster in Capricornus with a collapsed, very dense core.', GC, { k: 'capricornus', f: 0.3 });
  mes(32, null, 'galaxies', 'NGC 221', 'Small elliptical galaxy that orbits the Andromeda Galaxy.', 'A compact round glow just beside the Andromeda Galaxy.', { k: 'andromeda', f: 0.3, x: ['M31', 'Andromeda Galaxy'] });
  mes(34, null, 'clusters', 'NGC 1039', 'Open cluster in Perseus.', OC, { k: 'perseus', f: 0.8 });
  mes(35, null, 'clusters', 'NGC 2168', 'Large open cluster in Gemini, with the smaller cluster NGC 2158 beside it.', OC, { k: 'gemini', f: 0.8 });
  mes(36, 'Pinwheel Cluster', 'clusters', 'NGC 1960', 'Young open cluster in Auriga.', OC, { k: 'auriga', f: 0.4 });
  mes(37, null, 'clusters', 'NGC 2099', 'Richest open cluster in Auriga.', OC, { k: 'auriga', f: 0.5 });
  mes(38, 'Starfish Cluster', 'clusters', 'NGC 1912', 'Open cluster in Auriga.', OC, { k: 'auriga', f: 0.5 });
  mes(39, null, 'clusters', 'NGC 7092', 'Large, loose open cluster in Cygnus.', OC, { k: 'cygnus', f: 1.0 });
  mes(40, 'Winnecke 4', 'stars', 'WNC 4', 'Two unrelated stars that only look close together, in Ursa Major.', 'Two stars of similar brightness side by side.', { k: 'ursamajor', f: 0.15 });
  mes(41, null, 'clusters', 'NGC 2287', 'Open cluster just south of Sirius in Canis Major.', OC, { k: 'canismajor', f: 0.8 });
  mes(43, 'De Mairan\'s Nebula', 'nebulae', 'NGC 1982', 'Part of the Orion Nebula, cut off from it by a lane of dark dust.', 'A comma-shaped glow beside the main Orion Nebula.', { k: 'orion', f: 0.3, x: ['Orion spacecraft', 'Orion capsule', 'Artemis'] });
  mes(46, null, 'clusters', 'NGC 2437', 'Open cluster in Puppis, with a planetary nebula (NGC 2438) in front of it.', 'A small ring of gas among hundreds of stars.', { f: 0.5 });
  mes(47, null, 'clusters', 'NGC 2422', 'Bright open cluster in Puppis.', OC, { f: 0.6 });
  mes(48, null, 'clusters', 'NGC 2548', 'Open cluster in Hydra.', OC, { f: 0.8 });
  mes(49, null, 'galaxies', 'NGC 4472', 'Giant elliptical galaxy, the brightest in the Virgo Cluster.', EL, { k: 'virgo', f: 0.2 });
  mes(50, null, 'clusters', 'NGC 2323|Heart-Shaped Cluster', 'Open cluster in Monoceros.', OC, { k: 'monoceros', f: 0.5 });
  mes(52, null, 'clusters', 'NGC 7654', 'Rich open cluster in Cassiopeia, near the Bubble Nebula.', OC, { k: 'cassiopeia', f: 0.4 });
  mes(53, null, 'clusters', 'NGC 5024', 'One of the farthest globular clusters from the centre of the Milky Way, in Coma Berenices.', GC, { k: 'comaberenices', f: 0.3 });
  mes(54, null, 'clusters', 'NGC 6715', 'Globular cluster that belongs to a small galaxy, the Sagittarius Dwarf, that the Milky Way is swallowing.', GC, { k: 'sagittarius', f: 0.2 });
  mes(55, null, 'clusters', 'NGC 6809', 'Large, loose globular cluster in Sagittarius.', GC, { k: 'sagittarius', f: 0.4 });
  mes(56, null, 'clusters', 'NGC 6779', 'Globular cluster in Lyra.', GC, { k: 'lyra', f: 0.2 });
  mes(58, null, 'galaxies', 'NGC 4579', 'Barred spiral galaxy in the Virgo Cluster.', SP, { k: 'virgo', f: 0.15 });
  mes(59, null, 'galaxies', 'NGC 4621', 'Elliptical galaxy in the Virgo Cluster.', EL, { k: 'virgo', f: 0.12 });
  mes(60, null, 'galaxies', 'NGC 4649', 'Giant elliptical galaxy in Virgo, beside the spiral NGC 4647.', EL, { k: 'virgo', f: 0.15 });
  mes(61, null, 'galaxies', 'NGC 4303', 'Spiral galaxy in Virgo with many supernovae seen in it.', SP, { k: 'virgo', f: 0.12 });
  mes(62, null, 'clusters', 'NGC 6266', 'Globular cluster in Ophiuchus, close to the centre of the Milky Way.', GC, { k: 'ophiuchus', f: 0.25 });
  mes(63, 'Sunflower Galaxy', 'galaxies', 'NGC 5055', 'Spiral galaxy in Canes Venatici with short, patchy arms.', 'Many short arm pieces, like the seeds of a sunflower.', { k: 'canesvenatici', f: 0.25 });
  mes(65, null, 'galaxies', 'NGC 3623', 'Spiral galaxy in Leo, one of the Leo Triplet.', SP, { k: 'leo', f: 0.2, see: ['leotriplet'] });
  mes(66, null, 'galaxies', 'NGC 3627', 'Spiral galaxy in Leo with lopsided arms, one of the Leo Triplet.', SP, { k: 'leo', f: 0.2, see: ['leotriplet'] });
  mes(67, null, 'clusters', 'NGC 2682', 'One of the oldest known open clusters, about 4 billion years old, in Cancer.', OC, { k: 'cancer', f: 0.6 });
  mes(68, null, 'clusters', 'NGC 4590', 'Globular cluster in Hydra.', GC, { f: 0.25 });
  mes(69, null, 'clusters', 'NGC 6637', 'Globular cluster in Sagittarius.', GC, { k: 'sagittarius', f: 0.2 });
  mes(70, null, 'clusters', 'NGC 6681', 'Small globular cluster in Sagittarius.', GC, { k: 'sagittarius', f: 0.2 });
  mes(71, null, 'clusters', 'NGC 6838', 'Loose globular cluster in Sagitta.', GC, { k: 'sagitta', f: 0.2 });
  mes(72, null, 'clusters', 'NGC 6981', 'Faint, distant globular cluster in Aquarius.', GC, { k: 'aquarius', f: 0.15 });
  mes(73, null, 'clusters', 'NGC 6994', 'Four stars in Aquarius that only look like a group. They are at different distances.', 'Four stars in a small Y shape.', { k: 'aquarius', f: 0.1 });
  mes(74, 'Phantom Galaxy', 'galaxies', 'NGC 628', 'Face-on spiral galaxy in Pisces, imaged by Webb in 2022.', 'Graceful arms traced by dust in Webb\'s infrared view.', { k: 'pisces', f: 0.25 });
  mes(75, null, 'clusters', 'NGC 6864', 'Very dense globular cluster in Sagittarius.', GC, { k: 'sagittarius', f: 0.15 });
  mes(76, 'Little Dumbbell Nebula', 'nebulae', 'NGC 650|NGC 651', 'Small planetary nebula in Perseus.', 'Two bright lobes with fainter loops around them.', { k: 'perseus', f: 0.08 });
  mes(77, 'Cetus A', 'galaxies', 'NGC 1068|Squid Galaxy', 'Spiral galaxy in Cetus with a very active core.', 'A bright core inside tight, star-forming rings.', { k: 'cetus', f: 0.15 });
  mes(78, null, 'nebulae', 'NGC 2068', 'Bright reflection nebula in Orion, lit by young stars.', 'Blue light reflected by dust, with dark lanes across it.', { k: 'orion', f: 0.3, x: ['Orion spacecraft', 'Orion capsule', 'Artemis'] });
  mes(79, null, 'clusters', 'NGC 1904', 'Globular cluster in Lepus, possibly from another galaxy.', GC, { f: 0.2 });
  mes(84, null, 'galaxies', 'NGC 4374', 'Elliptical galaxy in the Virgo Cluster with radio jets.', EL, { k: 'virgo', f: 0.15 });
  mes(85, null, 'galaxies', 'NGC 4382', 'Lens-shaped galaxy in Coma Berenices.', LEN, { k: 'comaberenices', f: 0.15 });
  mes(86, null, 'galaxies', 'NGC 4406', 'Elliptical galaxy in the Virgo Cluster.', EL, { k: 'virgo', f: 0.2 });
  mes(88, null, 'galaxies', 'NGC 4501', 'Spiral galaxy in Coma Berenices with tidy, many-armed spirals.', SP, { k: 'comaberenices', f: 0.15 });
  mes(89, null, 'galaxies', 'NGC 4552', 'Nearly round elliptical galaxy in Virgo.', EL, { k: 'virgo', f: 0.1 });
  mes(90, null, 'galaxies', 'NGC 4569', 'Spiral galaxy in Virgo that is losing its gas.', SP, { k: 'virgo', f: 0.2 });
  mes(91, null, 'galaxies', 'NGC 4548', 'Barred spiral galaxy in Coma Berenices.', SP, { k: 'comaberenices', f: 0.12 });
  mes(92, null, 'clusters', 'NGC 6341', 'Bright globular cluster in Hercules.', GC, { k: 'hercules', f: 0.25 });
  mes(93, null, 'clusters', 'NGC 2447', 'Open cluster in Puppis.', OC, { f: 0.4 });
  mes(94, 'Cat\'s Eye Galaxy', 'galaxies', 'NGC 4736|Croc\'s Eye Galaxy', 'Spiral galaxy in Canes Venatici with a bright inner ring.', 'A bright inner ring of new stars and a faint outer ring.', { k: 'canesvenatici', f: 0.2, x: ['Cat\'s Eye Nebula', 'NGC 6543'] });
  mes(95, null, 'galaxies', 'NGC 3351', 'Barred spiral galaxy in Leo with a ring of star birth around its core.', SP, { k: 'leo', f: 0.12 });
  mes(96, null, 'galaxies', 'NGC 3368', 'Spiral galaxy in Leo.', SP, { k: 'leo', f: 0.15 });
  mes(97, 'Owl Nebula', 'nebulae', 'NGC 3587', 'Planetary nebula in Ursa Major with two dark patches like owl eyes.', 'Two dark "eyes" in a round, pale disk.', { k: 'ursamajor', f: 0.08, x: ['Owl Cluster'] });
  mes(98, null, 'galaxies', 'NGC 4192', 'Spiral galaxy in Coma Berenices seen almost edge-on.', SP, { k: 'comaberenices', f: 0.2 });
  mes(99, 'Coma Pinwheel', 'galaxies', 'NGC 4254|Virgo Cluster Pinwheel', 'Face-on spiral galaxy in Coma Berenices with one longer arm.', SP, { k: 'comaberenices', f: 0.12 });
  mes(100, null, 'galaxies', 'NGC 4321', 'Grand spiral galaxy in Coma Berenices.', SP, { k: 'comaberenices', f: 0.15 });
  mes(102, 'Spindle Galaxy', 'galaxies', 'NGC 5866', 'Lens-shaped galaxy in Draco seen edge-on. Messier\'s own listing is unclear, and this is the usual match.', 'A thin, dark dust lane along the edge of a bright disk.', { k: 'draco', f: 0.1 });
  mes(103, null, 'clusters', 'NGC 581', 'Small open cluster in Cassiopeia.', OC, { k: 'cassiopeia', f: 0.2 });
  mes(105, null, 'galaxies', 'NGC 3379', 'Elliptical galaxy in Leo.', EL, { k: 'leo', f: 0.1 });
  mes(106, null, 'galaxies', 'NGC 4258', 'Spiral galaxy in Canes Venatici with two extra arms of hot gas.', 'Two extra glowing arms seen in X-ray and radio light.', { k: 'canesvenatici', f: 0.3 });
  mes(107, null, 'clusters', 'NGC 6171', 'Globular cluster in Ophiuchus.', GC, { k: 'ophiuchus', f: 0.2 });
  mes(108, 'Surfboard Galaxy', 'galaxies', 'NGC 3556', 'Spiral galaxy in Ursa Major seen nearly edge-on, near the Owl Nebula.', 'A mottled disk with no clear bulge.', { k: 'ursamajor', f: 0.15 });
  mes(109, null, 'galaxies', 'NGC 3992', 'Barred spiral galaxy in Ursa Major, near the Big Dipper star Phecda.', SP, { k: 'ursamajor', f: 0.15 });
  mes(110, null, 'galaxies', 'NGC 205', 'Small elliptical galaxy that orbits the Andromeda Galaxy.', 'A faint oval with a few dark dust patches.', { k: 'andromeda', f: 0.35, x: ['M31', 'Andromeda Galaxy'] });

  /* ---------- More well-known deep-sky objects ---------- */
  add('doublecluster', 'Double Cluster', 'clusters', 'NGC 869|NGC 884|h and Chi Persei|h and χ Persei', 'Two open clusters side by side in Perseus.', 'Two crowds of stars with a few orange giants among the blue.', { k: 'perseus', f: 1.4, x: ['NGC 1850', 'Large Magellanic Cloud'] });
  add('hyades', 'Hyades', 'clusters', 'Melotte 25|Caldwell 41', 'Nearest open cluster to the Sun, the V-shaped face of Taurus.', 'A V of stars around (but not including) Aldebaran.', { k: 'taurus', f: 6, q: ['Hyades', 'Hyades cluster'], x: ['Cerro Hyades', 'Patagonian'] });
  add('ngc253', 'Sculptor Galaxy', 'galaxies', 'NGC 253|Silver Coin Galaxy', 'Bright, dusty spiral galaxy forming stars fast.', 'Clumpy dust and a burst of star birth at the centre.', { f: 0.5 });
  add('ngc891', 'NGC 891', 'galaxies', '', 'Spiral galaxy seen exactly edge-on, much like the Milky Way would look from outside.', 'A thin dark dust lane along the middle.', { k: 'andromeda', f: 0.2 });
  add('ngc7331', 'NGC 7331', 'galaxies', '', 'Large spiral galaxy in Pegasus, sometimes called a twin of the Milky Way.', 'A bright bulge and tightly wound arms tilted toward us.', { k: 'pegasus', f: 0.2 });
  add('leotriplet', 'Leo Triplet', 'galaxies', 'Arp 317|Hamburger Galaxy|NGC 3628', 'Three spiral galaxies close together in Leo: M65, M66 and NGC 3628.', 'The edge-on NGC 3628 with its dark dust lane beside two tilted spirals.', { k: 'leo', f: 1.0, see: ['m65', 'm66'] });
  add('heart', 'Heart Nebula', 'nebulae', 'IC 1805|Running Dog Nebula', 'Large star-forming nebula in Cassiopeia.', 'Glowing hydrogen around a young cluster at its centre.', { k: 'cassiopeia', f: 2.4 });
  add('soul', 'Soul Nebula', 'nebulae', 'IC 1848|Embryo Nebula', 'Star-forming nebula next to the Heart Nebula.', 'Pillars of gas at the edges of cavities cleared by young stars.', { k: 'cassiopeia', f: 1.8 });
  add('flame', 'Flame Nebula', 'nebulae', 'NGC 2024', 'Star-forming nebula beside Orion\'s belt star Alnitak.', 'Dark dust branches across a glowing cloud.', { k: 'orion', f: 0.6, x: ['Orion spacecraft', 'Orion capsule', 'Artemis'] });
  add('cone', 'Cone Nebula', 'nebulae', 'NGC 2264|Christmas Tree Cluster', 'Dark pillar of gas and dust in Monoceros, with a young star cluster.', 'The cone-shaped dark pillar and the bright star cluster above it.', { k: 'monoceros', f: 1.2 });
  add('elephant', 'Elephant\'s Trunk Nebula', 'nebulae', 'IC 1396A|IC 1396', 'Long dark trunk of gas inside a large nebula in Cepheus.', 'A dark, curling column with a bright rim.', { f: 0.7 });
  add('pelican', 'Pelican Nebula', 'nebulae', 'IC 5070', 'Nebula beside the North America Nebula in Cygnus.', 'A sharp ridge of gas and dust shaped like a pelican\'s head.', { k: 'cygnus', f: 1.0 });
  add('witchhead', 'Witch Head Nebula', 'nebulae', 'IC 2118', 'Faint reflection nebula lit by the star Rigel.', 'Blue dust shaped like a profile of a face.', { k: 'orion', f: 3 });
  add('barnardloop', 'Barnard\'s Loop', 'nebulae', 'Sh2-276|Sh 2-276', 'Huge arc of glowing gas around Orion\'s belt and sword.', 'A faint red arc on wide-field photos of Orion.', { k: 'orion', f: 18 });
  add('coalsack', 'Coalsack Nebula', 'nebulae', 'Caldwell 99', 'Dark cloud of dust next to the Southern Cross, visible without a telescope.', 'A starless dark patch in the Milky Way.', { k: 'crux', f: 7, x: ['Northern Coalsack'] });
  add('iris', 'Iris Nebula', 'nebulae', 'NGC 7023|Caldwell 4', 'Reflection nebula in Cepheus.', 'Blue dust around a bright young star, with dark filaments.', { f: 0.5 });
  add('crescent', 'Crescent Nebula', 'nebulae', 'NGC 6888', 'Shell of gas blown by a Wolf-Rayet star in Cygnus.', 'A bright arc on one side of a bubble of gas.', { k: 'cygnus', f: 0.4 });
  add('eskimo', 'Eskimo Nebula', 'nebulae', 'NGC 2392|Clownface Nebula', 'Planetary nebula in Gemini.', 'An inner bubble inside a ring of comet-shaped streaks.', { k: 'gemini', f: 0.05 });
  add('sn1987a', 'Supernova 1987A', 'nebulae', 'SN 1987A|SN1987A', 'The nearest supernova seen since 1604, in the Large Magellanic Cloud.', 'A ring of glowing gas around the site of the explosion.', { q: ['SN 1987A', 'Supernova 1987A'], f: 0.1 });

  /* ---------- More bright stars ---------- */
  add('arcturus', 'Arcturus', 'stars', 'Alpha Bootis', 'Orange giant, the brightest star in the northern sky.', 'Its orange colour next to blue-white stars.', { np: 'स्वाति|Swati|Swaati' });
  add('spica', 'Spica', 'stars', 'Alpha Virginis', 'Brightest star in Virgo, a pair of hot blue stars.', 'A blue-white point; the Moon sometimes passes in front of it.', { k: 'virgo', np: 'चित्रा|Chitra' });
  add('regulus', 'Regulus', 'stars', 'Alpha Leonis', 'Brightest star in Leo, spinning so fast it bulges at the equator.', 'The bottom of the "sickle" in Leo.', { k: 'leo', np: 'मघा|Magha' });
  add('altair', 'Altair', 'stars', 'Alpha Aquilae', 'Bright, fast-spinning star in Aquila, one corner of the Summer Triangle.', 'Interferometer images that show its squashed shape.', { k: 'aquila', np: 'श्रवण|Shravan|Shravana' });
  add('deneb', 'Deneb', 'stars', 'Alpha Cygni', 'Very luminous supergiant at the tail of Cygnus.', 'One corner of the Summer Triangle, inside the Milky Way.', { k: 'cygnus' });
  add('canopus', 'Canopus', 'stars', 'Alpha Carinae', 'Second-brightest star in the night sky, low in the south from Nepal.', 'A bright white star near the southern horizon in winter.', { k: 'carina', np: 'अगस्त्य|Agastya', x: ['Canopus Hill', 'Canopus Planitia'] });
  add('capella', 'Capella', 'stars', 'Alpha Aurigae', 'Bright yellow star in Auriga, really two pairs of stars.', 'A yellow point high overhead on winter evenings.', { k: 'auriga', np: 'ब्रह्महृदय|Brahmahridaya' });
  add('procyon', 'Procyon', 'stars', 'Alpha Canis Minoris', 'Bright star near Orion with a white-dwarf companion.', 'One corner of the Winter Triangle.', {});
  add('pollux', 'Pollux', 'stars', 'Beta Geminorum', 'Orange giant in Gemini with a known planet.', 'The brighter of the Gemini twins.', { k: 'gemini', np: 'पुनर्वसु|Punarvasu' });
  add('castor', 'Castor', 'stars', 'Alpha Geminorum', 'Six stars that look like one, in Gemini.', 'The white twin beside orange Pollux.', { k: 'gemini' });
  add('algol', 'Algol', 'stars', 'Beta Persei|Demon Star', 'Star in Perseus that dims every 2.9 days when its partner passes in front.', 'Light curves that show the regular dips.', { k: 'perseus' });

  /* ---------- Constellations ---------- */
  // pat: the star pattern people know it by (searched as well). x: other things that share the name.
  function con(id, n, a, d, objs, l, more) {
    more = more || {};
    add('c_' + id, n, 'constellations', a, d, l, { o: objs, q: [n + ' constellation'].concat(more.pat ? [more.pat] : []), pat: more.pat || null, x: more.x, con: true });
  }
  con('orion', 'Orion', 'The Hunter', 'The Hunter, one of the easiest constellations to recognise, best seen November to March.', ['m42', 'horsehead', 'betelgeuse', 'rigel'], 'The three belt stars and the sword below them, where the Orion Nebula sits.', { pat: 'Orion\'s Belt', x: ['Orion spacecraft', 'Orion capsule', 'Orion crew module', 'Orion service module', 'Orion MPCV', 'Artemis', 'crew module', 'splashdown', 'heat shield'] });
  con('ursamajor', 'Ursa Major', 'Great Bear|Big Dipper|Saptarishi', 'The Great Bear. Its seven brightest stars form the Big Dipper (Saptarishi).', ['m101', 'm81', 'm82'], 'The two pointer stars that lead to Polaris.', { pat: 'Big Dipper' });
  con('ursaminor', 'Ursa Minor', 'Little Bear|Little Dipper', 'The Little Bear, home of the North Star.', ['polaris'], 'Polaris at the end of the handle.', { pat: 'Little Dipper' });
  con('cassiopeia', 'Cassiopeia', 'The Queen', 'W-shaped constellation opposite the Big Dipper.', ['casa', 'bubble'], 'The W or M shape of five bright stars.');
  con('cygnus', 'Cygnus', 'Northern Cross|The Swan', 'The Swan, flying along the Milky Way.', ['veil', 'northamerica', 'cygx1'], 'Deneb at the tail and the cross shape.', { pat: 'Northern Cross', x: ['Cygnus spacecraft', 'Cygnus cargo', 'Cygnus supply', 'Cygnus resupply', 'Cygnus XL', 'Northrop Grumman', 'Canadarm2', 'cargo spacecraft', 'resupply'] });
  con('lyra', 'Lyra', 'The Lyre', 'Small constellation with the bright star Vega.', ['vega', 'm57'], 'Vega and a small parallelogram of stars.');
  con('scorpius', 'Scorpius', 'Scorpion|Vrishchika', 'The Scorpion, low in the south in June and July for Nepal.', ['antares', 'rhooph', 'm80'], 'The red heart Antares and the curved tail.');
  con('sagittarius', 'Sagittarius', 'The Archer|Teapot|Dhanu', 'Points toward the centre of the Milky Way.', ['sgra', 'm8', 'm20', 'm17'], 'The Teapot shape, with the Milky Way rising like steam.');
  con('taurus', 'Taurus', 'The Bull|Vrishabha', 'The Bull, with the Pleiades and the Hyades.', ['aldebaran', 'm45', 'm1'], 'The V-shaped Hyades and the Pleiades nearby.', { x: ['Taurus-Littrow', 'Taurus rocket', 'Taurus XL', 'Apollo 17', 'Pioneer 10', 'Pioneer plaque'] });
  con('gemini', 'Gemini', 'The Twins|Mithuna', 'The Twins, Castor and Pollux.', [], 'Two bright stars side by side.', { x: ['Gemini Observatory', 'Gemini North', 'Gemini South', 'Gemini telescope', 'GMOS', 'Project Gemini', 'Gemini program', 'Gemini programme', 'Gemini spacecraft', 'Gemini capsule', 'Gemini mission', 'Gemini-Titan', 'astronaut', 'NOIRLab'] });
  con('leo', 'Leo', 'The Lion|Simha', 'The Lion, with a sickle-shaped head.', [], 'The backwards question mark ending at Regulus.', { x: ['low Earth orbit', 'LEO', 'Leo Triplet', 'Leo I', 'Leo P', 'Leo T', 'Leo Minor'] });
  con('canismajor', 'Canis Major', 'Great Dog', 'The Great Dog, with Sirius, the brightest star at night.', ['sirius'], 'Sirius, the brightest point in the sky on winter evenings.');
  con('crux', 'Crux', 'Southern Cross', 'Smallest constellation, a cross near the south celestial pole.', ['jewelbox'], 'The cross and the dark Coalsack Nebula beside it.', { pat: 'Southern Cross' });
  con('centaurus', 'Centaurus', 'The Centaur', 'Large southern constellation with the nearest stars to the Sun.', ['alphacen', 'proxima', 'omegacen', 'cena'], 'Alpha and Beta Centauri pointing to the Southern Cross.');
  con('andromeda', 'Andromeda', 'The Chained Princess', 'Autumn constellation that holds the Andromeda Galaxy.', ['m31'], 'A faint oval smudge, the Andromeda Galaxy, visible on dark nights.');
  con('perseus', 'Perseus', 'The Hero', 'Home of the Perseid meteor shower\'s radiant and the Double Cluster.', [], 'The Double Cluster and the variable star Algol.');
  con('pegasus', 'Pegasus', 'Winged Horse|Great Square', 'The Winged Horse, marked by the Great Square.', [], 'The Great Square of four stars.', { pat: 'Great Square of Pegasus', x: ['Pegasus rocket', 'Pegasus XL', 'L-1011', 'Stargazer aircraft'] });
  con('carina', 'Carina', 'The Keel', 'Southern constellation with the Carina Nebula and Canopus.', ['carina', 'etacar', 'cosmiccliffs', 'westerlund2'], 'Canopus, the second-brightest star at night.');
  con('aquila', 'Aquila', 'The Eagle', 'The Eagle, with the bright star Altair.', [], 'Altair, one corner of the Summer Triangle.');
  con('hercules', 'Hercules', 'The Strongman', 'Large northern constellation with the Hercules Cluster.', ['m13'], 'The Keystone, four stars in a square.', { x: ['C-130', 'aircraft', 'airplane', 'Hercules aircraft'] });
  con('virgo', 'Virgo', 'The Maiden|Kanya', 'Large constellation with the Virgo Cluster of galaxies.', ['m87', 'm87bh', 'm104'], 'The bright star Spica.', { x: ['Virgo interferometer', 'Virgo detector', 'LIGO', 'Virgo collaboration', 'gravitational-wave detector', 'gravitational wave detector'] });
  con('serpens', 'Serpens', 'The Serpent', 'The Serpent, split in two by Ophiuchus.', ['m16', 'pillars'], 'The Eagle Nebula in the serpent\'s tail.');
  con('sagitta', 'Sagitta', 'The Arrow', 'Small arrow-shaped constellation.', ['wr124'], 'Four faint stars forming an arrow.');
  con('aries', 'Aries', 'The Ram|Mesh', 'The Ram, a small zodiac constellation between Pisces and Taurus.', [], 'A short bent line of three stars led by Hamal.', { x: ['Ares', 'Aries spacecraft', 'Aries lander', 'Aries rocket'] });
  con('cancer', 'Cancer', 'The Crab|Karkat', 'Faint zodiac constellation that holds the Beehive Cluster.', ['m44', 'm67'], 'The Beehive Cluster, a fuzzy patch between Gemini and Leo.', { x: ['cancer research', 'cancer cells', 'cancer cell', 'tumor', 'tumour', 'chemotherapy', 'cancer treatment', 'breast cancer', 'cancer drug', 'oncology', 'patients', 'Tropic of Cancer', 'microgravity'] });
  con('libra', 'Libra', 'The Scales|Tula', 'Zodiac constellation between Virgo and Scorpius.', [], 'A faint quadrilateral of stars west of Scorpius.', { x: ['Libra cryptocurrency'] });
  con('capricornus', 'Capricornus', 'Capricorn|The Sea Goat|Makar', 'Zodiac constellation shaped like a wide triangle.', ['m30'], 'A large, faint triangle of stars.', { x: ['Tropic of Capricorn'] });
  con('aquarius', 'Aquarius', 'The Water Bearer|Kumbha', 'Zodiac constellation with the Helix Nebula.', ['helix', 'm2', 'm72', 'm73'], 'A small Y-shaped group of four stars called the Water Jar.', { x: ['Aquarius satellite', 'Aquarius/SAC-D', 'SAC-D', 'Aquarius Reef Base', 'Aquarius reef', 'NEEMO', 'Aquarius instrument', 'salinity', 'aquanauts', 'Aquarius habitat', 'Aquarius Lunar Module', 'Apollo 13'] });
  con('pisces', 'Pisces', 'The Fishes|Meen', 'Large, faint zodiac constellation with the Phantom Galaxy.', ['m74'], 'The Circlet, a small ring of stars below Pegasus.');
  con('ophiuchus', 'Ophiuchus', 'The Serpent Bearer', 'Large constellation full of globular clusters, between Scorpius and Hercules.', ['m10', 'm12', 'm14', 'm19', 'm62', 'm9', 'm107', 'rhooph'], 'A big house-shaped group of stars above Scorpius.');
  con('canesvenatici', 'Canes Venatici', 'The Hunting Dogs', 'Small constellation under the Big Dipper\'s handle, rich in galaxies.', ['m51', 'm63', 'm94', 'm106', 'm3'], 'Two stars, the brighter one called Cor Caroli.');
  con('comaberenices', 'Coma Berenices', 'Berenice\'s Hair', 'Faint constellation full of galaxies near the Virgo Cluster.', ['m64', 'm53', 'm85', 'm88', 'm91', 'm98', 'm99', 'm100'], 'A loose sprinkle of faint stars, the Coma Star Cluster.', { x: ['Coma Cluster'] });
  con('auriga', 'Auriga', 'The Charioteer', 'Pentagon-shaped winter constellation with three open clusters.', ['capella', 'm36', 'm37', 'm38'], 'Bright yellow Capella and the pentagon of stars.');
  con('monoceros', 'Monoceros', 'The Unicorn', 'Faint constellation inside the Winter Triangle with bright nebulae.', ['rosette', 'cone', 'm50'], 'The Rosette Nebula and the Christmas Tree Cluster in photos.');
  con('draco', 'Draco', 'The Dragon', 'Long constellation winding between the Big and Little Dippers.', ['catseye', 'm102'], 'The four-star head near Vega.', { x: ['Draco dwarf', 'Draco galaxy', 'Dragon spacecraft', 'SpaceX Dragon'] });
  con('cetus', 'Cetus', 'The Sea Monster|The Whale', 'Large constellation with the variable star Mira.', ['mira', 'm77'], 'Mira, which grows bright and fades over about 11 months.');
  con('triangulum', 'Triangulum', 'The Triangle', 'Small triangle of stars that holds the Triangulum Galaxy.', ['m33'], 'Three stars in a thin triangle.', { x: ['Triangulum Galaxy', 'Triangulum Australe'] });

  /* ---------- Nepali names ----------
     For looking an object up only (typed in Devanagari or in Roman letters).
     They are never matched against image titles. */
  var NEPALI = {
    sun: 'सूर्य|सुर्य|Surya', moon: 'चन्द्रमा|चन्द्र|जून|Chandrama',
    mercury: 'बुध|Budha|Budh', venus: 'शुक्र|Shukra|Sukra|बिहानी तारा|Bihani tara|साँझको तारा|Sanjhko tara',
    earth: 'पृथ्वी|Prithvi|Prithivi|धर्ती|Dharti', mars: 'मंगल|मङ्गल|Mangal|Mangala',
    jupiter: 'बृहस्पति|Brihaspati|Brahaspati|गुरु ग्रह|Guru graha', saturn: 'शनि|Shani|Sani', uranus: 'अरुण|युरेनस|Arun graha',
    neptune: 'वरुण|नेप्च्युन|Varun|Varuna', pluto: 'यम|प्लुटो|Yama',
    milkyway: 'आकाशगंगा|आकाश गंगा|Akash Ganga|Aakash Ganga|Akashganga|Aakashganga',
    m31: 'एन्ड्रोमेडा आकाशगंगा|Andromeda akashganga', m45: 'कृत्तिका|Kritika|Kirtika',
    polaris: 'ध्रुवतारा|ध्रुव तारा|Dhruva tara|Dhruv tara|Dhruvatara|Dhruba tara|ध्रुव', sirius: 'लुब्धक|व्याध|Lubdhak|Lubdhaka|Vyadh',
    betelgeuse: 'आर्द्रा|Ardra|Aardra', aldebaran: 'रोहिणी|Rohini', antares: 'ज्येष्ठा|Jyeshtha|Jestha', vega: 'अभिजित्|अभिजित|Abhijit',
    c_ursamajor: 'सप्तर्षि|सप्तऋषि|Saptarishi|Saptarshi|Saptarsi',
    c_orion: 'मृग|मृगशिरा|Mriga|Mrigashira', c_scorpius: 'वृश्चिक|Vrishchik|Brischik', c_sagittarius: 'धनु|Dhanu',
    c_taurus: 'वृष|Vrisha|Brisha', c_gemini: 'मिथुन|Mithun', c_leo: 'सिंह|Simha|Singha', c_virgo: 'कन्या|Kanya',
    c_aries: 'मेष|Mesh|Mesha', c_cancer: 'कर्कट|Karkat', c_libra: 'तुला|Tula', c_capricornus: 'मकर|Makar',
    c_aquarius: 'कुम्भ|Kumbha', c_pisces: 'मीन|Meen|Min'
  };
  // Generic words that mean a kind of object: they open that category.
  var NEPALI_KIND = { comets: 'पुच्छ्रे तारा|धूमकेतु|Puchchhre tara|Puchhre tara|Dhumketu', planets: 'ग्रह|Graha', moons: 'उपग्रह|Upagraha', stars: 'तारा|Tara', galaxies: 'आकाशगंगाहरू|Akashgangaharu', constellations: 'तारामण्डल|Taramandal|Nakshatra', small: 'क्षुद्रग्रह|Kshudragraha' };

  /* ---------- Sky-survey pictures ----------
     For objects outside the solar system the site also shows the patch of sky from all-sky surveys
     (see the SURVEY source). The position comes from the CDS name resolver; f is the field of view
     in degrees. Constellations get a wide view centred on [RA, Dec] (degrees) from Mellinger's
     photographic Milky Way panorama. */
  var SKY_F = { galaxies: 0.3, nebulae: 0.5, clusters: 0.4, stars: 0.25, blackholes: 0.3 };
  var SKY = {
    m31: { f: 3.2 }, m33: { f: 1.0 }, lmc: { f: 9 }, smc: { f: 4.5 }, m51: { f: 0.3 }, m104: { f: 0.2 }, m101: { f: 0.5 }, m82: { f: 0.3 }, m81: { f: 0.5 },
    m83: { f: 0.3 }, m87: { f: 0.2 }, cena: { f: 0.6 }, cartwheel: { f: 0.05 }, stephans: { f: 0.08 }, antennae: { f: 0.15 }, ngc1300: { f: 0.12 },
    ngc1365: { f: 0.2 }, m64: { f: 0.2 }, hoag: { f: 0.03 }, tadpole: { f: 0.08 }, bullet: { f: 0.08 }, abell2744: { f: 0.08 },
    smacs0723: { t: 'SMACS J0723.3-7327', f: 0.06 }, hudf: { ra: 53.1625, dec: -27.7914, f: 0.06 }, earendel: false,
    milkyway: { ra: 266.4, dec: -29.0, f: 60, wide: true },
    m42: { f: 1.2 }, m16: { f: 0.6 }, pillars: { ra: 274.712, dec: -13.84, f: 0.08 }, carina: { f: 2.0 }, cosmiccliffs: { f: 0.25 }, m1: { f: 0.15 },
    m57: { f: 0.08 }, helix: { f: 0.6 }, catseye: { f: 0.06 }, horsehead: { t: 'Barnard 33', f: 0.5 }, m8: { f: 1.0 }, m20: { f: 0.5 },
    southernring: { f: 0.08 }, tarantula: { f: 0.6 }, butterfly: { f: 0.08 }, veil: { f: 3.5 }, rosette: { f: 1.4 }, m17: { f: 0.6 },
    m27: { f: 0.25 }, casa: { f: 0.15 }, rhooph: { f: 4 }, bubble: { f: 0.3 }, northamerica: { f: 2.8 },
    m45: { f: 2.2 }, omegacen: { f: 0.8 }, '47tuc': { f: 0.6 }, m13: { f: 0.35 }, m44: { f: 1.6 }, westerlund1: { f: 0.1 }, westerlund2: { f: 0.15 },
    r136: { f: 0.05 }, jewelbox: { f: 0.3 }, m80: { f: 0.2 },
    sun: false, sgra: { f: 0.5 }, m87bh: { t: 'M87', f: 0.15 }, cygx1: { f: 0.3 },
    sirius: { f: 0.5 }, betelgeuse: { f: 0.5 }, rigel: { f: 0.5 }, polaris: { f: 0.3 }, etacar: { f: 0.3 }, wr124: { f: 0.05 }, mira: { f: 0.2 }
  };
  var CON_SKY = {
    orion: [84, 2, 32], ursamajor: [178, 55, 38], ursaminor: [230, 78, 30], cassiopeia: [15, 60, 25], cygnus: [308, 41, 35], lyra: [283, 36, 15],
    scorpius: [253, -30, 35], sagittarius: [282, -28, 32], taurus: [66, 19, 32], gemini: [107, 23, 26], leo: [162, 16, 34], canismajor: [104, -23, 26],
    crux: [187, -60, 12], centaurus: [202, -48, 42], andromeda: [14, 37, 32], perseus: [52, 44, 30], pegasus: [343, 21, 34], carina: [138, -62, 36],
    aquila: [296, 5, 26], hercules: [256, 29, 36], virgo: [196, 0, 38], serpens: [262, 2, 45], sagitta: [297, 18.7, 10],
    aries: [38, 22, 20], cancer: [130, 20, 20], libra: [228, -14, 24], capricornus: [314, -18, 26], aquarius: [337, -9, 34], pisces: [12, 12, 40],
    ophiuchus: [258, -6, 36], canesvenatici: [195, 41, 20], comaberenices: [190, 22, 18], auriga: [86, 42, 26], monoceros: [105, 0, 26],
    draco: [255, 66, 44], cetus: [25, -6, 42], triangulum: [30, 32, 10]
  };
  var DESIGNATION_RE = /^(?:M\d{1,3}|NGC \d+|IC \d+|Barnard \d+|Sh2-\d+|Caldwell \d+)$/;
  // Positions (RA, Dec in degrees, J2000) from the CDS name resolver, 15 Dec 2026; a few set by hand to the
  // centre of a group (Leo Triplet, Double Cluster, Veil) or where the resolver has no entry (Coalsack, Hyades, R136).
  var POS = {
    '47tuc': [6.0223, -72.0814], abell2744: [3.5864, -30.4], aldebaran: [68.9802, 16.5093], algol: [47.0422, 40.9556], alphacen: [219.902, -60.834],
    altair: [297.696, 8.8683], antares: [247.352, -26.432], antennae: [180.471, -18.8676], arcturus: [213.915, 19.1824],
    barnardloop: [81.875, -3.9667], betelgeuse: [88.7929, 7.4071], bubble: [350.201, 61.2017], bullet: [104.612, -55.9725],
    butterfly: [258.435, -37.1031], canopus: [95.988, -52.6957], capella: [79.1723, 45.998], carina: [161.259, -59.6999],
    cartwheel: [9.4213, -33.7163], casa: [350.858, 58.8113], castor: [113.65, 31.8883], catseye: [269.639, 66.633], cena: [201.365, -43.0191],
    coalsack: [192.5, -62.5], cone: [100.217, 9.8769], cosmiccliffs: [159.341, -58.615], crescent: [303.027, 38.3549], cygx1: [299.59, 35.2016],
    deneb: [310.358, 45.2803], doublecluster: [35.2, 57.13], elephant: [324.745, 57.5139], eskimo: [112.295, 20.9118], etacar: [161.265, -59.6844],
    flame: [85.4292, -1.8417], fomalhaut: [344.413, -29.6222], heart: [38.21, 61.4711], helix: [337.411, -20.8372], hoag: [229.31, 21.5855],
    horsehead: [85.2458, -2.4583], hyades: [66.75, 15.87], iris: [315.404, 68.1633], jewelbox: [193.415, -60.3711], leotriplet: [169.93, 13.3],
    lmc: [80.8942, -69.7561], m1: [83.6324, 22.0174], m10: [254.288, -4.1003], m100: [185.729, 15.8223], m101: [210.802, 54.3488],
    m102: [226.623, 55.7633], m103: [23.3392, 60.6589], m104: [189.998, -11.6231], m105: [161.957, 12.5816], m106: [184.74, 47.3037],
    m107: [248.133, -13.0538], m108: [167.879, 55.6741], m109: [179.4, 53.3747], m11: [282.766, -6.2719], m110: [10.0919, 41.6854],
    m12: [251.809, -1.9485], m13: [250.423, 36.4613], m14: [264.401, -3.2459], m15: [322.493, 12.167], m16: [274.688, -13.792],
    m17: [275.196, -16.1717], m18: [274.988, -17.0883], m19: [255.657, -26.2679], m2: [323.363, -0.8233], m20: [270.675, -22.9717],
    m21: [271.036, -22.505], m22: [279.1, -23.9047], m23: [269.237, -18.9869], m24: [274.2, -18.55], m25: [277.937, -19.1139],
    m26: [281.317, -9.3861], m27: [299.901, 22.7212], m28: [276.137, -24.8698], m29: [305.942, 38.4867], m3: [205.548, 28.3773],
    m30: [325.092, -23.1799], m31: [10.6847, 41.2687], m32: [10.6743, 40.8652], m33: [23.4621, 30.6602], m34: [40.5308, 42.7219],
    m35: [92.2721, 24.3361], m36: [84.0842, 34.135], m37: [88.0742, 32.545], m38: [82.1671, 35.8239], m39: [322.889, 48.2469],
    m4: [245.897, -26.5257], m40: [185.55, 58.0833], m41: [101.499, -20.7161], m42: [83.8201, -5.3876], m43: [83.8792, -5.27],
    m44: [130.054, 19.6211], m45: [56.6008, 24.1139], m46: [115.445, -14.8439], m47: [114.147, -14.4889], m48: [123.412, -5.7261],
    m49: [187.445, 8.0004], m5: [229.638, 2.081], m50: [105.684, -8.365], m51: [202.47, 47.1953], m52: [351.195, 61.59], m53: [198.23, 18.1682],
    m54: [283.764, -30.4799], m55: [294.999, -30.9647], m56: [289.148, 30.1835], m57: [283.396, 33.0291], m58: [189.432, 11.8181],
    m59: [190.509, 11.6469], m6: [265.069, -32.2419], m60: [190.917, 11.5527], m61: [185.479, 4.4738], m62: [255.303, -30.1124],
    m63: [198.955, 42.0294], m64: [194.182, 21.6827], m65: [169.733, 13.0923], m66: [170.063, 12.9915], m67: [132.846, 11.8139],
    m68: [189.867, -26.7441], m69: [277.846, -32.3481], m7: [268.447, -34.8411], m70: [280.803, -32.2921], m71: [298.444, 18.7792],
    m72: [313.365, -12.5373], m73: [314.75, -12.6333], m74: [24.1739, 15.7836], m75: [301.52, -21.9223], m76: [25.5819, 51.5754],
    m77: [40.6696, -0.0133], m78: [86.6908, 0.0792], m79: [81.0441, -24.5242], m8: [270.904, -24.3867], m80: [244.26, -22.9761],
    m81: [148.888, 69.0653], m82: [148.969, 69.6797], m83: [204.254, -29.8658], m84: [186.266, 12.887], m85: [186.35, 18.1911],
    m86: [186.549, 12.946], m87: [187.706, 12.3911], m87bh: [187.706, 12.3911], m88: [187.996, 14.4203], m89: [188.916, 12.5563],
    m9: [259.799, -18.5162], m90: [189.208, 13.1629], m91: [188.86, 14.4963], m92: [259.281, 43.1359], m93: [116.141, -23.8531],
    m94: [192.721, 41.1203], m95: [160.99, 11.7037], m96: [161.691, 11.8199], m97: [168.699, 55.019], m98: [183.451, 14.9005],
    m99: [184.707, 14.4165], mira: [34.8366, -2.9776], ngc1300: [49.921, -19.4112], ngc1365: [53.4019, -36.1407], ngc253: [11.8881, -25.2888],
    ngc7331: [339.267, 34.4158], ngc891: [35.6371, 42.3483], northamerica: [314.696, 44.33], omegacen: [201.697, -47.4795],
    pelican: [312.75, 44.3667], polaris: [37.9546, 89.2641], pollux: [116.329, 28.0262], procyon: [114.826, 5.225], proxima: [217.429, -62.6795],
    r136: [84.6763, -69.101], regulus: [152.093, 11.9672], rhooph: [246.396, -23.4472], rigel: [78.6345, -8.2016], rosette: [97.6504, 4.9807],
    sgra: [266.417, -29.0078], sirius: [101.287, -16.7161], smacs0723: [110.805, -73.4569], smc: [13.1583, -72.8003], sn1987a: [83.8666, -69.2698],
    soul: [42.855, 60.4189], southernring: [151.757, -40.4364], spica: [201.298, -11.1613], stephans: [338.99, 33.96], tadpole: [241.516, 55.4254],
    tarantula: [84.675, -69.1], vega: [279.235, 38.7837], veil: [312.75, 30.67], westerlund1: [251.76, -45.8519], westerlund2: [155.992, -57.7636],
    witchhead: [75.5, -7.9], wr124: [287.879, 16.8606]
  };

  var BY_ID = {};
  for (var i = 0; i < E.length; i++) { BY_ID[E[i].id] = E[i]; }

  E.forEach(function (e) {
    var np = [].concat(typeof e.np === 'string' ? e.np.split('|') : (e.np || []), NEPALI[e.id] ? NEPALI[e.id].split('|') : []);
    e.np = np.filter(function (x, k) { return x && np.indexOf(x) === k; });
    // Where the survey picture is taken from.
    if (e.con) {
      var cs = CON_SKY[e.id.slice(2)];
      if (cs) { e.sky = { ra: cs[0], dec: cs[1], f: cs[2], wide: true }; }
      return;
    }
    var own = SKY[e.id];
    if (own === false || !SKY_F[e.c]) { return; }
    var sk = { f: (own && own.f) || e.f || SKY_F[e.c] };
    if (own && own.ra != null) { sk.ra = own.ra; sk.dec = own.dec; }
    else {
      var names = [e.n].concat(e.a);
      sk.t = (own && own.t) || names.filter(function (x) { return DESIGNATION_RE.test(x); })[0] || e.n;
    }
    if (sk.ra == null && POS[e.id]) { sk.ra = POS[e.id][0]; sk.dec = POS[e.id][1]; }
    if (own && own.wide) { sk.wide = true; }
    e.sky = sk;
  });
  var KIND = {};
  Object.keys(NEPALI_KIND).forEach(function (c) { NEPALI_KIND[c].split('|').forEach(function (w) { KIND[w.toLowerCase()] = c; }); });
  var ENGLISH_KIND = { planets: 'planets|planet', dwarf: 'dwarf planets|dwarf planet', moons: 'moons', stars: 'stars|star', small: 'asteroids|asteroid|minor planets',
    comets: 'comets|comet', galaxies: 'galaxies|galaxy', nebulae: 'nebulae|nebulas|nebula', clusters: 'star clusters|star cluster|clusters',
    blackholes: 'black holes|black hole', exoplanets: 'exoplanets|exoplanet', constellations: 'constellations|constellation' };
  Object.keys(ENGLISH_KIND).forEach(function (c) { ENGLISH_KIND[c].split('|').forEach(function (w) { if (!KIND[w]) { KIND[w] = c; } }); });

  // Recommended starting points on the home page.
  var START_HERE = ['jupiter', 'saturn', 'pillars', 'm31', 'm42', 'carina', 'm87bh', 'pluto', 'europa', 'm45', 'bennu', 'm1'];

  root.AK_CATALOG = { CATEGORIES: CATEGORIES, ENTRIES: E, BY_ID: BY_ID, START_HERE: START_HERE, KIND_WORDS: KIND };
})(typeof window !== 'undefined' ? window : globalThis);
