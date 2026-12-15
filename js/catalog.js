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
  add('m16', 'Eagle Nebula', 'nebulae', 'M16|Messier 16|NGC 6611', 'Star-forming region home to the Pillars of Creation.', 'The Pillars of Creation and the Spire.', { q: ['Eagle Nebula', 'M16'], k: 'serpens' });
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
  con('leo', 'Leo', 'The Lion|Simha', 'The Lion, with a sickle-shaped head.', [], 'The backwards question mark ending at Regulus.', { x: ['low Earth orbit', 'LEO', 'Leo Triplet', 'Leo I', 'Leo P', 'Leo T'] });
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

  var BY_ID = {};
  for (var i = 0; i < E.length; i++) { BY_ID[E[i].id] = E[i]; }

  // Recommended starting points on the home page.
  var START_HERE = ['jupiter', 'saturn', 'pillars', 'm31', 'm42', 'carina', 'm87bh', 'pluto', 'europa', 'm45', 'bennu', 'm1'];

  root.AK_CATALOG = { CATEGORIES: CATEGORIES, ENTRIES: E, BY_ID: BY_ID, START_HERE: START_HERE };
})(typeof window !== 'undefined' ? window : globalThis);
