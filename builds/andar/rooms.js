// Words and pictures only. Room text comes from the earlier museum plan; nothing here is a historical claim.
// poly: the room's outline on museum.webp, in that image's pixels (1152 x 864).
export const museum = {
  title: 'Andar',
  line: 'Andar is Hindi for “inside”. Scroll to walk through the rooms, or click one to go straight in.',
  image: 'assets/museum.webp',
};

export const rooms = [
  {
    id: 'everyday-things', name: 'Everyday Things',
    text: 'Radios, telephones, toys and mechanical curiosities fill a room beneath exposed timber trusses. A collection imagined around the objects that accompany daily life.',
    poly: [[133,383],[199,223],[393,133],[552,193],[545,313],[433,370],[373,407],[253,403]],
    image: 'assets/everyday-things.webp', layers: 'assets/everyday-things-exploded.webp',
    // Layer outlines on the exploded render, bottom first, traced by eye (x measured from 276px).
    cut: {names: ['Foundation', 'Floor', 'Walls', 'The collection', 'Roof trusses'], ox: 276, settle: 18, layers: ['rest',
      [[105,640],[300,560],[485,650],[300,740]],
      [[108,430],[330,395],[485,480],[485,690],[330,760],[108,640]],
      [[120,212],[480,212],[470,410],[400,465],[290,470],[160,420],[120,400]],
      [[120,20],[485,20],[485,215],[120,215]]]},
  },
  {
    id: 'observatory', name: 'The Observatory',
    text: 'A circular chamber, a cutaway dome and a brass celestial instrument. This room turns the museum’s gaze towards the sky.',
    poly: [[630,250],[720,167],[740,100],[847,97],[873,173],[927,233],[1020,363],[920,400],[760,387],[630,347]],
    image: 'assets/observatory.webp', layers: 'assets/observatory-exploded.webp',
    // Layer outlines on the exploded render, bottom first, traced by eye (x measured from 276px).
    cut: {names: ['Foundation', 'Stairs', 'Lower drum', 'Upper gallery', 'The instrument', 'Dome'], insideAt: 4, ox: 276, settle: 14, layers: ['rest',
      [[100,455],[450,455],[450,600],[380,650],[250,660],[100,600]],
      {ellipse: [298,410,102,66]},
      {ellipse: [312,282,136,70]},
      [[268,132],[348,132],[348,228],[268,228]],
      [[218,18],[362,18],[362,112],[218,112]]]},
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
    // Layer outlines on Tina's exploded Library render (1024x1536), bottom first, traced by eye.
    cut: {settle: 18, names: ['Foundation', 'Floor', 'Walls and screen', 'Shelves and reading tables', 'Gallery', 'Roof'], layers: ['rest',
      [[203,1205],[485,1118],[788,1206],[788,1230],[528,1360],[514,1354],[410,1302],[300,1260],[203,1224]],
      [[188,798],[332,726],[712,792],[820,766],[820,975],[470,1170],[440,1160],[188,1040]],
      [[210,538],[480,416],[802,532],[802,642],[500,780],[210,668]],
      [[212,362],[465,242],[782,352],[788,412],[734,488],[238,482],[212,412]],
      [[203,124],[450,6],[820,170],[820,200],[642,298],[380,222],[203,146]]]},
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
