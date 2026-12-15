// Words and pictures only. Room text comes from the earlier museum plan; nothing here is a historical claim.
// poly: the room's outline on museum.webp, in that image's pixels (1152 x 864).
export const museum = {
  title: 'Andar',
  line: 'Andar is Hindi for “inside”. Scroll to walk in.',
  image: 'assets/museum.webp',
  // Scene 01, Arrival (locked card: director-room/projects/andar/scenes/01-arrival.json).
  // In museum.webp pixels. plinth: the whole museum's outline (both slab layers, the dome), measured from the
  // picture by flooding the backdrop in from the edges, as a convex hull. box: its bounds. tree: where the camera aims, by eye.
  arrival: {
    plinth: [[86,561],[132,369],[196,225],[334,164],[484,127],[794,106],[855,121],[929,231],[1019,367],[1067,580],[810,767],[777,777],[390,777],[364,765],[215,670],[88,584]],
    box: [86, 106, 1067, 777], tree: [565, 450],
    closingLine: 'The first room: Everyday Things.',
  },
};

export const rooms = [
  {
    id: 'everyday-things', name: 'Everyday Things',
    text: 'Radios, telephones, toys and mechanical curiosities fill a room beneath exposed timber trusses. A collection imagined around the objects that accompany daily life.',
    poly: [[133,383],[199,223],[393,133],[552,193],[545,313],[433,370],[373,407],[253,403]],
    image: 'assets/everyday-things.webp',
    // Scene 02 (locked card: director-room/projects/andar/scenes/02-everyday-things.json). Three edits of the room picture,
    // each already in place on the same 1152x864 frame, bottom first; lift: how far each rises when open, in picture pixels.
    cut: {names: ['The room', 'The collection', 'Roof trusses'],
      // What each layer holds, said beside it while the room is open (only what is in the pictures).
      about: ['Sandstone walls, the gallery railing and the floor. This part stays.', 'Radios and telephones on the gallery shelves, display cases, and the marble run in the middle.', 'The timber frame that carries the roof.'],
      lift: [0, 286, 476], stagger: .2, pieces: [
      'assets/everyday-things-shell.webp', 'assets/everyday-things-collection.webp', 'assets/everyday-things-roof.webp']},
    // Where the room picture sits on museum.webp (x, y, scale), matched by pixels, so the push-in dissolves in place.
    home: [98, 82, .484],
    handoff: 'The second room: The Observatory.',
  },
  {
    id: 'observatory', name: 'The Observatory',
    text: 'A circular chamber, a cutaway dome and a brass celestial instrument. This room turns the museum’s gaze towards the sky.',
    poly: [[630,250],[720,167],[740,100],[847,97],[873,173],[927,233],[1020,363],[920,400],[760,387],[630,347]],
    image: 'assets/observatory.webp', layers: 'assets/observatory-exploded.webp',
    // Scene 03 (locked card): the exploded render, cut along its gaps. Only the instrument and the dome stand clear;
    // the tower's own pieces touch, so it stays as the render draws it. Both pictures cleaned of background scraps.
    cut: {islands: true, clean: true, insideAt: 1, settle: 14, drops: [0, 46, 80],
      names: ['The tower', 'The instrument', 'The dome'],
      about: ['The round platforms, the drum with its arched openings, the stairs that wind up it and the gallery ring.', 'A brass armillary on its stand.', 'The cutaway dome and its timber ribs.']},
    home: [506, 56, .484], // placed on museum.webp by pixel match (2026-12-15)
    handoff: 'The third room: The Graphic Archive.',
    inside: { focus: [864, 530, 240, 430], image: 'assets/observatory-inside.webp', name: 'Inside the Observatory', text: 'The brass instrument at the centre of the room.' },
  },
  {
    id: 'graphic-archive', name: 'The Graphic Archive',
    text: 'Framed images and display tables form an imagined archive of Indian graphic culture. The architecture is ready to explore; individual works and their histories still need curation.',
    poly: [[90,580],[137,447],[267,383],[373,427],[503,493],[573,667],[387,773]],
    image: 'assets/graphic-archive.webp', layers: 'assets/graphic-archive-exploded.webp',
    // Layer outlines on the exploded render, bottom first, traced by eye (x measured from 276px).
    cut: {names: ['Foundation', 'Floor', 'Walls', 'Frames and cases', 'Roof beams'], ox: 276, settle: 18, layers: ['rest',
      [[113,630],[267,553],[483,657],[330,739]],
      [[110,443],[265,380],[487,477],[487,610],[400,657],[347,687],[293,687],[113,580]],
      [[120,167],[480,167],[480,333],[373,373],[347,393],[280,393],[200,360],[120,300]],
      [[113,20],[360,20],[360,167],[113,167]]]},
  },
  {
    id: 'library', name: 'Library of Indian Stories',
    text: 'Bookshelves, reading tables and a perforated screen make a room for stories.',
    poly: [[580,667],[643,567],[663,493],[807,387],[907,400],[1017,447],[1060,580],[767,773]],
    image: 'assets/library.webp', layers: 'assets/library-exploded.webp',
    // Tina's exploded Library render (1024x1536): its layers float apart with clear gaps, so it is cut along the gaps
    // (layers.js, islands). Only the floor touches the foundation: the outline splits the floor (by eye) off the bottom piece.
    cut: {settle: 18, islands: true, names: ['Foundation', 'Floor', 'Walls and screen', 'Shelves and reading tables', 'Gallery', 'Roof'],
      split: [0, [[203,1205],[485,1118],[788,1206],[788,1230],[528,1360],[514,1354],[410,1302],[300,1260],[203,1224]]]},
  },
  {
    id: 'courtyard', name: 'The Courtyard',
    text: 'The shared ground at the heart of the museum.',
    poly: [[373,413],[493,320],[580,293],[667,333],[760,400],[640,467],[633,560],[507,567],[507,467]],
    image: 'assets/courtyard.webp', layers: 'assets/courtyard-exploded.webp',
    // Layer outlines on the exploded render, bottom first, traced by eye (x measured from 276px).
    cut: {names: ['Foundation', 'Arcade', 'Water', 'Planting', 'The tree'], ox: 276, settle: 16, layers: ['rest',
      [[30,500],[300,425],[535,500],[535,615],[300,695],[30,605]],
      [[200,352],[375,352],[375,440],[200,440]],
      [[70,280],[530,280],[530,365],[70,365]],
      [[195,20],[400,20],[400,240],[375,282],[225,282],[195,240]]]},
  },
];
