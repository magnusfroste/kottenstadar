# Kotten städar – sortera skräpet

A Skolappar app for förskolan (children aged 3–5): tidy the forest, sort rubbish into four simple
bins, see what becomes soil in the compost, and turn old things into new ones – with Kotten.
Nothing needs reading: every instruction and question is a recorded line, and everything works by
dragging or tapping.

Plain HTML, CSS and JavaScript, no build step, no packages. Built from Skolappar's "grund" starter:
`app.js` is the engine (store on the device, play data, sounds, recorded lines, drag-or-tap, hints),
`tasks.js` the content.

## Lpfö 18 (förskolans läroplan)

Förskolan has no centralt innehåll, so `curriculum.json` is `[]`. The app supports these goals,
in plain words – barnet får utveckla:

- förståelse för hur våra val i vardagen kan bidra till en **hållbar utveckling** – att inte skräpa
  ner, att sortera och att använda saker igen (återbruk);
- förståelse för **naturens kretslopp** – mat och löv blir ny jord i komposten, plast, glas och
  metall blir det aldrig;
- **omsorg om och respekt för naturen** – det som hör till skogen (kottar, löv, stenar, pinnar) får
  ligga kvar.

## The four games (a round each, then Kotten cheers)

1. **Städa skogen** – four glades; drag (or tap) the litter to the bag. Nature that is tapped
   wiggles, Kotten says it belongs to the forest and may stay.
2. **Sortera** – one thing at a time into matavfall, papper, plast or glas (colour + picture + word
   on each bin), one of each bin per round, then a bonus: a battery (batteriholken) or a can with a
   deposit (pantmaskinen).
3. **Vad blir jord?** – compost or bin. In the compost an apple core turns into soil and a sprout
   grows; a plastic bottle just lies there, wiggles and comes back.
4. **Gammalt blir nytt** – what can the old thing become? Jar → pencil holder, toilet rolls →
   binoculars, sock → sock puppet, cardboard box → car, milk carton → bird feeder.

A wrong try gets a spoken hint and a wiggle; after two tries Kotten shows the answer. No timer, no
losing. Bin colours vary between Swedish municipalities; the app uses its own colours and always
adds a picture and a word.

## Assets

- `ljud/` – 52 recorded lines (Shipholm `speak`, voice `omni`), texts in `ljud/lines.json`.
  The attribution is in the "För vuxna" box.
- `bilder/` – 24 pictures: 16 drawn with Shipholm `draw` (picture-book style); apple core, banana peel,
  pine cone, leaf, stick, milk carton, sock and sock puppet drawn by hand in the same style, because
  draw's versions did not read as the thing or the service did not answer. Bins, bag, the bin of the
  compost game and the sprout are drawn in code.
- `kotten/` – the official Kotten pictures from skolappar.org/kotten/.

Progress (which games were played, sound on/off) is kept in `localStorage` on the device only.
