/*
  What's up? (Aakash ma K chha?) — teaching content
  ---------------------------------
  Three things that turn a picture search into a lesson:

    FACTS    "Quick facts" for well-known objects: a few rounded numbers a student can compare.
             Values are the widely published ones (NASA fact sheets and mission pages), rounded.
             Counts that keep changing (moons, for example) are written as "95+" style lower bounds.
    PROMPTS  "Think about it" questions for every kind of object. Each one can be answered by
             looking closely at the pictures on the page, so the page becomes an activity.
    TOURS    Short guided paths through the index, in a sensible teaching order.

  Every id used here must exist in catalog.js; tests/unit.test.js checks that.
*/
(function (root) {
  'use strict';

  var FACTS = {
    mercury: [['Width', '4,879 km'], ['Year', '88 Earth days'], ['From the Sun', '58 million km on average'], ['Moons', 'None']],
    venus: [['Width', '12,104 km'], ['Year', '225 Earth days'], ['Surface', 'About 465 °C, hot enough to melt lead'], ['Spin', 'Backwards, once in 243 Earth days']],
    earth: [['Width', '12,742 km'], ['Year', '365.25 days'], ['From the Sun', '149.6 million km (1 AU)'], ['Moons', '1']],
    mars: [['Width', '6,779 km'], ['Year', '687 Earth days'], ['Day', '24 h 37 min'], ['Moons', '2: Phobos and Deimos']],
    jupiter: [['Width', '142,984 km at the equator'], ['Year', '11.9 Earth years'], ['Day', 'About 10 hours'], ['Moons', '95+ known'], ['Great Red Spot', 'Watched for at least 150 years']],
    saturn: [['Width', '120,536 km at the equator'], ['Year', '29.4 Earth years'], ['Day', 'About 10.7 hours'], ['Moons', '270+ known'], ['Density', '0.69 g/cm³, less than water']],
    uranus: [['Width', '51,118 km'], ['Year', '84 Earth years'], ['Tilt', '98°, it rolls around the Sun on its side'], ['Coldest air', 'About −224 °C']],
    neptune: [['Width', '49,244 km'], ['Year', '165 Earth years'], ['Winds', 'Up to about 2,000 km/h'], ['Visited', 'Once, by Voyager 2 in 1989']],

    pluto: [['Width', '2,377 km'], ['Year', '248 Earth years'], ['Moons', '5, the largest is Charon'], ['Visited', 'New Horizons, 14 July 2015']],
    ceres: [['Width', 'About 940 km'], ['Year', '4.6 Earth years'], ['Home', 'The asteroid belt'], ['Visited', 'Dawn orbited it from 2015 to 2018']],
    eris: [['Width', 'About 2,326 km'], ['Year', '559 Earth years'], ['Found', '2005'], ['Moon', 'Dysnomia']],
    haumea: [['Spin', 'Once every 3.9 hours'], ['Shape', 'Stretched like an egg'], ['Moons', '2'], ['Ring', 'Found in 2017']],
    makemake: [['Width', 'About 1,430 km'], ['Year', 'About 305 Earth years'], ['Found', '2005'], ['Moons', '1']],

    moon: [['Width', '3,474 km'], ['From Earth', '384,400 km on average'], ['Orbit', '27.3 days'], ['Gravity', 'About one sixth of Earth\'s'], ['Last visit by people', 'Apollo 17, December 1972']],
    phobos: [['Size', 'About 22 km across'], ['Orbit', 'Three times a day around Mars'], ['Moon of', 'Mars']],
    deimos: [['Size', 'About 12 km across'], ['Orbit', 'About 30 hours'], ['Moon of', 'Mars']],
    io: [['Width', '3,643 km'], ['Orbit', '1.77 Earth days'], ['Volcanoes', '400+ active, the most of any world known'], ['Moon of', 'Jupiter']],
    europa: [['Width', '3,122 km'], ['Orbit', '3.55 Earth days'], ['Hidden', 'Strong evidence of an ocean under the ice'], ['Next visitor', 'Europa Clipper, launched October 2024']],
    ganymede: [['Width', '5,268 km'], ['Orbit', '7.15 Earth days'], ['Record', 'Largest moon, bigger than Mercury'], ['Also', 'The only moon known with its own magnetic field']],
    callisto: [['Width', '4,821 km'], ['Orbit', '16.7 Earth days'], ['Surface', 'One of the most cratered in the solar system'], ['Moon of', 'Jupiter']],
    titan: [['Width', '5,150 km'], ['Air pressure', '1.5 times Earth\'s'], ['Surface', 'About −179 °C, with methane lakes'], ['Landing', 'Huygens probe, 14 January 2005']],
    enceladus: [['Width', 'About 504 km'], ['Orbit', '1.37 Earth days'], ['Jets', 'Water ice and vapour from the south pole'], ['Moon of', 'Saturn']],
    mimas: [['Width', '396 km'], ['Crater', 'Herschel, about a third of its width'], ['Moon of', 'Saturn']],
    triton: [['Width', '2,707 km'], ['Orbit', 'Backwards compared with Neptune\'s spin'], ['Surface', 'Nitrogen geysers'], ['Visited', 'Voyager 2, August 1989']],
    charon: [['Width', '1,212 km, about half of Pluto\'s'], ['Orbit', '6.4 Earth days'], ['Pair', 'Pluto and Charon circle a point in space between them']],

    sun: [['Width', '1.39 million km, 109 Earths side by side'], ['Age', '4.6 billion years'], ['Surface', 'About 5,500 °C'], ['Light takes', '8 minutes 20 seconds to reach Earth']],
    sirius: [['Distance', '8.6 light-years'], ['Record', 'Brightest star in the night sky'], ['Power', 'About 25 times the Sun\'s'], ['Companion', 'Sirius B, a white dwarf']],
    betelgeuse: [['Distance', 'Roughly 550 to 700 light-years'], ['Type', 'Red supergiant'], ['Future', 'It will end as a supernova, but not soon'], ['Seen', 'Dimmed sharply in 2019 and 2020']],
    rigel: [['Distance', 'About 860 light-years'], ['Type', 'Blue supergiant'], ['Power', 'More than 100,000 times the Sun\'s']],
    proxima: [['Distance', '4.24 light-years'], ['Record', 'Nearest star to the Sun'], ['Type', 'Red dwarf'], ['Planet', 'Proxima b']],
    alphacen: [['Distance', '4.37 light-years'], ['Stars', 'Three: Alpha Centauri A and B, and Proxima'], ['Seen from', 'Southern sky, low from Nepal']],
    polaris: [['Distance', 'About 430 to 450 light-years'], ['Position', 'Within 1° of the north celestial pole'], ['Type', 'Pulsing Cepheid variable']],
    vega: [['Distance', '25 light-years'], ['Firsts', 'First star other than the Sun to be photographed, in 1850'], ['Part of', 'The Summer Triangle']],
    arcturus: [['Distance', '37 light-years'], ['Type', 'Orange giant'], ['Tip', 'Follow the curve of the Big Dipper\'s handle']],
    altair: [['Distance', '17 light-years'], ['Spin', 'Once in about 9 hours, so it bulges'], ['Part of', 'The Summer Triangle']],
    aldebaran: [['Distance', 'About 65 light-years'], ['Type', 'Orange giant'], ['Look', 'The red eye of Taurus']],
    capella: [['Distance', 'About 43 light-years'], ['Type', 'Two yellow giants orbiting each other']],
    procyon: [['Distance', '11.5 light-years'], ['Companion', 'A white dwarf']],
    etacar: [['Distance', 'About 7,500 light-years'], ['Eruption', 'The Great Eruption of the 1840s'], ['Look', 'Two lobes of gas around the star']],

    bennu: [['Width', 'About 490 m'], ['Mission', 'OSIRIS-REx, sample landed on Earth 24 September 2023'], ['Sample', 'About 121 g of dust and rock']],
    ryugu: [['Width', 'About 1 km'], ['Mission', 'Hayabusa2, samples landed on Earth December 2020']],
    itokawa: [['Width', 'About 535 m'], ['Mission', 'Hayabusa, first asteroid samples brought to Earth (2010)']],
    eros: [['Length', 'About 34 km'], ['Mission', 'NEAR Shoemaker landed on it in 2001']],
    vesta: [['Width', 'About 525 km'], ['Mission', 'Dawn orbited it in 2011 and 2012']],
    dimorphos: [['Event', 'NASA\'s DART spacecraft hit it on 26 September 2022'], ['Result', 'Its orbit around Didymos got about 32 minutes shorter']],
    psyche: [['Mission', 'Launched October 2023, arrives in 2029'], ['Made of', 'Possibly metal-rich rock']],
    apophis: [['Width', 'About 340 m'], ['Visit', 'Passes Earth on 13 April 2029, about 32,000 km above the surface']],
    arrokoth: [['Length', 'About 36 km'], ['Shape', 'Two lobes joined together'], ['Visited', 'New Horizons, 1 January 2019']],

    halley: [['Returns', 'Every 76 years or so'], ['Last seen', 'February 1986'], ['Next', 'Mid-2061']],
    '67p': [['Mission', 'Rosetta orbited it from 2014 to 2016'], ['Landing', 'Philae touched down on 12 November 2014']],
    halebopp: [['Seen', 'With the naked eye for about 18 months in 1996 and 1997'], ['Closest to the Sun', 'April 1997']],
    neowise: [['Seen', 'July 2020'], ['Back again', 'In about 6,800 years']],
    sl9: [['Event', 'Pieces hit Jupiter in July 1994'], ['Why it matters', 'First impacts between two solar-system bodies seen live']],
    oumuamua: [['Found', 'October 2017'], ['Why it matters', 'The first object seen passing through from another star system']],
    '3iatlas': [['Found', 'July 2025'], ['Why it matters', 'Only the third interstellar object known']],

    milkyway: [['Width', 'At least 100,000 light-years'], ['Stars', '100 to 400 billion'], ['The Sun', 'About 26,000 light-years from the centre'], ['One orbit', 'About 230 million years']],
    m31: [['Distance', '2.5 million light-years'], ['Stars', 'About a trillion'], ['Motion', 'Moving toward us at about 110 km/s'], ['Seen', 'With the naked eye from a dark place']],
    m33: [['Distance', 'About 2.7 million light-years'], ['Type', 'Spiral galaxy'], ['Part of', 'The Local Group']],
    lmc: [['Distance', 'About 160,000 light-years'], ['Type', 'Satellite galaxy of the Milky Way'], ['Seen from', 'The southern sky']],
    smc: [['Distance', 'About 200,000 light-years'], ['Type', 'Satellite galaxy of the Milky Way'], ['Seen from', 'The southern sky']],
    m51: [['Distance', 'About 23 million light-years'], ['Look', 'A small galaxy tugging on a spiral arm']],
    m104: [['Distance', 'About 28 million light-years'], ['Look', 'A bright bulge and a thin dust lane']],
    m101: [['Distance', 'About 21 million light-years'], ['Type', 'Face-on spiral galaxy']],
    m81: [['Distance', 'About 12 million light-years'], ['Look', 'A grand-design spiral with a bright core']],
    m82: [['Distance', 'About 12 million light-years'], ['Look', 'Red gas blown out by bursts of star formation']],
    m87: [['Distance', 'About 55 million light-years'], ['Type', 'Giant elliptical galaxy'], ['Jet', 'A beam of gas thousands of light-years long']],

    m87bh: [['Distance', 'About 55 million light-years'], ['Mass', 'About 6.5 billion Suns'], ['Picture', 'First image of a black hole\'s shadow, April 2019']],
    sgra: [['Distance', 'About 26,000 light-years'], ['Mass', 'About 4 million Suns'], ['Picture', 'First image released 12 May 2022']],
    cygx1: [['Distance', 'About 7,200 light-years'], ['Mass', 'About 21 Suns'], ['History', 'One of the first black hole candidates, 1970s']],

    m42: [['Distance', 'About 1,350 light-years'], ['Job', 'The nearest big star nursery'], ['Seen', 'As a fuzzy patch in Orion\'s sword']],
    pillars: [['Distance', 'About 6,500 light-years'], ['Part of', 'The Eagle Nebula'], ['Imaged', 'Hubble 1995 and 2014, Webb 2022']],
    carina: [['Distance', 'About 7,600 light-years'], ['Stars', 'Includes Eta Carinae and many giants'], ['Webb', 'The Cosmic Cliffs were in its first images, July 2022']],
    m1: [['Distance', 'About 6,500 light-years'], ['Born', 'A supernova recorded by Chinese astronomers in 1054'], ['Centre', 'A pulsar spinning about 30 times a second']],
    helix: [['Distance', 'About 650 light-years'], ['Type', 'Planetary nebula, a dying Sun-like star']],
    southernring: [['Distance', 'About 2,000 light-years'], ['Type', 'Planetary nebula'], ['Webb', 'Imaged in the first batch, July 2022']],
    tarantula: [['Distance', 'About 160,000 light-years'], ['Where', 'Inside the Large Magellanic Cloud'], ['Record', 'One of the most active star-forming regions nearby']],
    sn1987a: [['Distance', 'About 168,000 light-years'], ['Seen', '23 February 1987'], ['Record', 'The closest supernova seen in about 400 years']],

    m45: [['Distance', 'About 444 light-years'], ['Stars', 'About 1,000'], ['Age', 'About 100 million years'], ['Seen', 'Six or seven stars with the naked eye']],
    m13: [['Distance', 'About 22,000 light-years'], ['Stars', 'Hundreds of thousands'], ['History', 'Target of the 1974 Arecibo radio message']],
    omegacen: [['Distance', 'About 17,000 light-years'], ['Stars', 'About 10 million'], ['Record', 'Largest globular cluster in the Milky Way']],
    hyades: [['Distance', 'About 150 light-years'], ['Record', 'Nearest open star cluster']],

    trappist1: [['Distance', 'About 40 light-years'], ['Planets', 'Seven, all about Earth-sized'], ['Star', 'A small, cool red dwarf']],
    '51peg': [['Why it matters', 'First planet found around a Sun-like star, 1995'], ['Prize', 'Nobel Prize in Physics, 2019']],
    proximab: [['Distance', 'About 4.2 light-years'], ['Orbit', '11 Earth days']],
    kepler186f: [['Why it matters', 'First Earth-sized planet found in a star\'s habitable zone, 2014']],
    wasp39b: [['Webb', 'Found carbon dioxide in its air in 2022']],
    hr8799: [['Why it matters', 'First system with several planets photographed directly (2008)']]
  };

  var PROMPTS = {
    planets: [
      'Find two pictures of this planet taken years apart. What looks the same, and what has changed?',
      'Which pictures show colours your eyes would see, and which show colours added to make hidden detail visible? Check the type badge and the description.',
      'Pick one feature (a storm, a ring, a crater, a cloud band). Estimate how many Earths would fit across it, then check the description.'
    ],
    dwarf: [
      'Why are the sharpest pictures of these worlds so few? Compare how many spacecraft pictures exist with how many telescope pictures.',
      'Look at the surface features in the best image. Which ones look old, and which look young? Why?',
      'Pluto was a planet until 2006. What do the pictures show that make it feel like a planet, and what makes it feel different?'
    ],
    moons: [
      'Look for craters. Few craters mean a young surface. What does the crater count say about this moon\'s age?',
      'Does this moon show cracks, ridges or plumes? What could be pushing material from the inside?',
      'Compare the moon\'s size with the planet it orbits, using a picture that shows both.'
    ],
    stars: [
      'What colour is this star? Colour tells temperature: blue is hot, red is cooler. What does that say about it?',
      'Find the star in a picture with its surroundings. Is it alone, in a pair, or in a crowd?',
      'Why do stars look like points even in the best telescopes, while planets look like discs?'
    ],
    small: [
      'Estimate the size using the scale bar or the description. Could you walk around it in an hour?',
      'Do the craters on this body look sharp or worn smooth? What does that suggest about its age and gravity?',
      'Why do we send spacecraft to asteroids when telescopes can see them?'
    ],
    comets: [
      'Which way does the tail point, and why is it never behind the comet\'s path?',
      'Find a picture of the nucleus and one of the whole comet. How much does the size change between them?',
      'A comet is a dirty snowball that loses material every time it nears the Sun. What does that mean for its future?'
    ],
    galaxies: [
      'Look at the shape: spiral, elliptical, irregular or merging. What clues in the picture tell you which?',
      'Spot the foreground stars with spikes and the tiny smudges behind. Which of these are in the galaxy, and which are other galaxies?',
      'The light in this picture left long ago. What was happening on Earth when it set out?'
    ],
    nebulae: [
      'Where are the newborn stars and where is the dark dust? What might happen to the dust over time?',
      'Compare a visible-light picture with an infrared one of the same nebula. What can you see in one but not the other?',
      'Which colours show real glowing gas, and which were chosen by the people who processed the picture? Read the description.'
    ],
    clusters: [
      'Count the bright blue stars and the orange ones. Does the cluster look young or old? Hot blue stars burn out quickly.',
      'Are these stars packed tightly, or spread loosely? How does this differ between open and globular clusters?',
      'All stars in a cluster formed together. What can that tell you about differences between them?'
    ],
    blackholes: [
      'Nothing escapes a black hole, so what are we actually seeing in these pictures?',
      'Compare the artist\'s picture with the real one (check the badge). What details does the real image lack, and why?',
      'How can we weigh a black hole we cannot see? Look at the stars and gas around it.'
    ],
    exoplanets: [
      'Most pictures here are artists\' impressions. What facts must an artist have, and what is guessed?',
      'A planet is millions of times fainter than its star. How might astronomers detect one without a picture?',
      'Light takes years to reach us even from the nearest of these. How does that limit what we can learn?'
    ],
    constellations: [
      'Join the brightest stars with lines. Then try a different set of lines. Why do different cultures see different shapes?',
      'Stars in one pattern are not close together. Find two stars in the pattern and think about whether they could be at different distances.',
      'Find the constellation in the sky tonight (check a sky chart). Which months is it visible from Nepal?'
    ]
  };

  // Guided tours: ids from the catalog, in teaching order. "ask" is the question that frames the tour.
  var TOURS = [
    { id: 'solar', title: 'A walk through the solar system', ask: 'What do the eight planets and Pluto look like up close, and how do they differ?',
      ids: ['sun', 'mercury', 'venus', 'earth', 'moon', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'] },
    { id: 'oceans', title: 'Worlds with hidden oceans', ask: 'Where else in our solar system could there be liquid water?',
      ids: ['europa', 'enceladus', 'ganymede', 'titan', 'callisto', 'triton'] },
    { id: 'stars', title: 'How stars are born and how they die', ask: 'What happens to a star from the cloud it forms in to what it leaves behind?',
      ids: ['m42', 'pillars', 'm45', 'betelgeuse', 'helix', 'm1', 'sn1987a'] },
    { id: 'blackholes', title: 'Black holes you can see', ask: 'How do we photograph something that gives off no light?',
      ids: ['cygx1', 'sgra', 'm87bh'] },
    { id: 'visitors', title: 'Comets, asteroids and impacts', ask: 'What are small bodies made of, and what happens when they meet something?',
      ids: ['halley', '67p', 'neowise', 'oumuamua', 'bennu', 'dimorphos', 'apophis'] },
    { id: 'nepal', title: 'The sky over Nepal', ask: 'Which of these can you find from Kathmandu, and what are they called in Nepali?',
      ids: ['c_ursamajor', 'polaris', 'c_orion', 'sirius', 'm45', 'c_scorpius', 'canopus', 'milkyway'] },
    { id: 'galaxies', title: 'Galaxies near and far', ask: 'How do galaxies differ in shape, and how far back in time can we look?',
      ids: ['milkyway', 'm31', 'm51', 'm104', 'antennae', 'hudf'] }
  ];

  var TOUR_BY_ID = {};
  TOURS.forEach(function (t) { TOUR_BY_ID[t.id] = t; });

  // The first tour an object belongs to, and its place in it. Used for the "Next in tour" link.
  function tourOf(id) {
    for (var i = 0; i < TOURS.length; i++) {
      var k = TOURS[i].ids.indexOf(id);
      if (k >= 0) { return { tour: TOURS[i], index: k, next: TOURS[i].ids[k + 1] || null, prev: k ? TOURS[i].ids[k - 1] : null }; }
    }
    return null;
  }

  root.AK_LEARN = { FACTS: FACTS, PROMPTS: PROMPTS, TOURS: TOURS, TOUR_BY_ID: TOUR_BY_ID, tourOf: tourOf };
})(typeof window !== 'undefined' ? window : globalThis);
