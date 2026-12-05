// THE CONTENT OF THE APP: the four games, their things and their recorded lines (ljud/<id>.mp3,
// texts in ljud/lines.json). app.js is the engine and knows nothing about rubbish or soil.
//
// Every thing has a picture in bilder/<id>.svg (drawn with Shipholm's draw), a Swedish name for the
// adult (the child never needs to read it) and the facts the games use.

export const APP = {
  title: 'Kotten städar',
  storageKey: 'kottenstadar',
  roundLength: 5, // tasks per round (the forest has 4 glades)
};

// ---- the things ----
export const THINGS = {
  appelskrutt: { name: 'äppelskrutt', def: 'äppelskrutten', a: 'ett äppelskrutt', bin: 'mat', soil: true },
  bananskal: { name: 'bananskal', def: 'bananskalet', a: 'ett bananskal', bin: 'mat', soil: true },
  tidning: { name: 'tidning', def: 'tidningen', a: 'en tidning', bin: 'papper' },
  kartong: { name: 'kartong', def: 'kartongen', a: 'en kartong', bin: 'papper' },
  mjolkpaket: { name: 'mjölkpaket', def: 'mjölkpaketet', a: 'ett mjölkpaket', bin: 'papper' },
  plastflaska: { name: 'plastflaska', def: 'plastflaskan', a: 'en plastflaska', bin: 'plast', soil: false },
  plastpase: { name: 'plastpåse', def: 'plastpåsen', a: 'en plastpåse', bin: 'plast', soil: false },
  glasburk: { name: 'glasburk', def: 'glasburken', a: 'en glasburk', bin: 'glas', soil: false },
  glasflaska: { name: 'glasflaska', def: 'glasflaskan', a: 'en glasflaska', bin: 'glas' },
  batteri: { name: 'batteri', def: 'batteriet', a: 'ett batteri', bin: 'batteri' },
  burk: { name: 'burk med pant', def: 'burken', a: 'en burk', bin: 'pant', soil: false },
  lov: { name: 'löv', def: 'lövet', a: 'ett löv', soil: true },
  kotte: { name: 'kotte', def: 'kotten', a: 'en kotte' },
  sten: { name: 'sten', def: 'stenen', a: 'en sten' },
  pinne: { name: 'pinne', def: 'pinnen', a: 'en pinne' },
  toarullar: { name: 'toarullar', def: 'toarullarna', a: 'toarullar' },
  strumpa: { name: 'strumpa', def: 'strumpan', a: 'en strumpa' },
  pennburk: { name: 'pennburk', def: 'pennburken', a: 'en pennburk' },
  kikare: { name: 'kikare', def: 'kikaren', a: 'en kikare' },
  strumpdocka: { name: 'strumpdocka', def: 'strumpdockan', a: 'en strumpdocka' },
  kartongbil: { name: 'kartongbil', def: 'kartongbilen', a: 'en bil' },
  fagelmatare: { name: 'fågelmatare', def: 'fågelmataren', a: 'en fågelmatare' },
};

// ---- the bins: colour, picture AND a word, so colour is never alone. Colours differ between
// municipalities in Sweden; what stays the same is the picture of what goes in. ----
export const BINS = {
  mat: { to: 'matavfallet', name: 'Matavfall', color: '#8a5a2b', pic: 'appelskrutt', right: 'ratt-mat', hint: 'hint-mat' },
  papper: { to: 'papperet', name: 'Papper', color: '#2c6db0', pic: 'tidning', right: 'ratt-papper', hint: 'hint-papper' },
  plast: { to: 'plasten', name: 'Plast', color: '#d9781a', pic: 'plastflaska', right: 'ratt-plast', hint: 'hint-plast' },
  glas: { to: 'glaset', name: 'Glas', color: '#23897c', pic: 'glasburk', right: 'ratt-glas', hint: 'hint-glas' },
  batteri: { to: 'batteriholken', name: 'Batteriholk', color: '#c23b31', pic: 'batteri', right: 'ratt-batteri', hint: 'var-batteri', kind: 'box' },
  pant: { to: 'pantmaskinen', name: 'Pantmaskin', color: '#56677a', pic: 'burk', right: 'ratt-pant', hint: 'var-pant', kind: 'machine' },
};

// ---- game 1: tidy the forest ----
export const FOREST = {
  litter: ['plastflaska', 'plastpase', 'burk', 'mjolkpaket', 'tidning', 'glasflaska'],
  nature: ['kotte', 'lov', 'sten', 'pinne'],
  keep: { kotte: 'kvar-kotte', lov: 'kvar-lov', sten: 'kvar-sten', pinne: 'kvar-pinne' },
  // litter and nature per glade: it grows a little
  glades: [[2, 2], [2, 2], [3, 1], [3, 2]],
};

// ---- game 2: sort into four bins, then one bonus (battery or a can with a deposit) ----
export const SORT = {
  items: ['appelskrutt', 'bananskal', 'tidning', 'kartong', 'mjolkpaket', 'plastflaska', 'plastpase', 'glasburk', 'glasflaska'],
  bins: ['mat', 'papper', 'plast', 'glas'],
  ask: (id) => `var-${id}`,
  bonus: [
    { item: 'batteri', bins: ['plast', 'batteri', 'mat'], ask: 'var-batteri' },
    { item: 'burk', bins: ['pant', 'glas', 'mat'], ask: 'var-pant' },
  ],
};

// ---- game 3: what becomes soil? ----
export const SOIL = {
  yes: ['appelskrutt', 'bananskal', 'lov'],
  no: ['plastflaska', 'plastpase', 'burk', 'glasburk'],
};

// ---- game 4: återbruk – what can the old thing become? ----
export const REUSE = [
  { from: 'glasburk', to: 'pennburk', ask: 'bli-glasburk', done: 'blev-glasburk' },
  { from: 'toarullar', to: 'kikare', ask: 'bli-toarullar', done: 'blev-toarullar' },
  { from: 'strumpa', to: 'strumpdocka', ask: 'bli-strumpa', done: 'blev-strumpa' },
  { from: 'kartong', to: 'kartongbil', ask: 'bli-kartong', done: 'blev-kartong' },
  { from: 'mjolkpaket', to: 'fagelmatare', ask: 'bli-mjolkpaket', done: 'blev-mjolkpaket' },
];

// ---- the games on the start screen ----
export const GAMES = [
  { id: 'skog', name: 'Städa skogen', intro: 'skog-intro' },
  { id: 'sortera', name: 'Sortera', intro: 'sort-intro' },
  { id: 'jord', name: 'Vad blir jord?', intro: 'kompost-intro' },
  { id: 'aterbruk', name: 'Gammalt blir nytt', intro: 'aterbruk-intro' },
];

export const PRAISE = ['bra-1', 'bra-2', 'bra-3'];
