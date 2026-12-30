# Visual identity

How Rhizome looks, moves and talks. It describes the 3D beta (`site/beta.html`), and everything new follows it. The
classic page still has its own dark look.

The values live in `site/beta/identity.css`. This page says what they mean. `tests/identity.test.ts` compares the names,
colours, sizes and times in both.

## The idea: a potting bench by the window

Someone stands at a wooden bench in the morning with a plant, a clay pot and a tape measure. The app is that bench. It
is warm, a little playful, and made of things you can touch. It never looks like CAD software, a dashboard or a shop.

Five principles follow from that, the strongest first:

1. **The plant is the star.** The scene fills the screen. The interface is one paper card and a few labels on top. New
   controls go into the card, not into more panels.
2. **Show it on the thing itself.** If a choice can be seen on the pot, pole or plant, show it there at once. Text only
   says what the picture cannot.
3. **One next step.** Each view has at most one clay button, and it moves the grower forward.
4. **Ask only for what a tape measure can tell.** The app works out the rest.
5. **Honest before pretty.** A sketch is called a sketch, a prototype a prototype, an estimate "about". No effect may
   hide that.

## Colour

Every colour has one job. Choose by the job, not by the look.

| Token          | Value     | Name         | Job                                                                            |
| -------------- | --------- | ------------ | ------------------------------------------------------------------------------ |
| `--ink`        | `#17301f` | Night leaf   | Text, the current step, short messages. Never pure black                       |
| `--soft`       | `#4d6552` | Moss         | Secondary text                                                                 |
| `--paper`      | `#fffaf0` | Paper        | The card, labels, text on dark colours. Never pure white                       |
| `--field`      | `#ffffff` | Blank        | Only the inside of something you type in or choose from                        |
| `--clay`       | `#c24a22` | Clay         | The one next step and its progress, the stressed headline word, the focus ring |
| `--clay-deep`  | `#a93f1b` | Wet clay     | The clay button under the pointer                                              |
| `--clay-edge`  | `#7f2d13` | Fired clay   | The lower edge of the clay button                                              |
| `--clay-toy`   | `#e4572e` | Toy clay     | Objects in the scene: printer, tape box. Never with text                       |
| `--leaf`       | `#2f7a3f` | Leaf         | On, chosen, or going on with something the grower already has                  |
| `--leaf-deep`  | `#276635` | Shaded leaf  | A leaf button under the pointer                                                |
| `--sprout`     | `#cfe6b4` | Sprout       | The background of what is chosen or being added to                             |
| `--tape`       | `#ffd23f` | Tape measure | What the grower measures by hand or can pull                                   |
| `--tape-light` | `#ffdf6d` | Tape in sun  | A handle under the pointer                                                     |
| `--sky`        | `#8fd0c4` | Window       | Top of the page background, browser bar                                        |
| `--dawn`       | `#ffe9c7` | Dawn         | Middle of the page background                                                  |
| `--dusk`       | `#f6c79b` | Bench        | Bottom of the page background                                                  |

Mixed from those, so they fit on any surface:

| Token                     | Job                                                            |
| ------------------------- | -------------------------------------------------------------- |
| `--wash`, `--wash-strong` | A quiet button or tile, and the same under the pointer         |
| `--line`, `--edge`        | A divider; the border of a field, which has to be easy to see  |
| `--mind`, `--trouble`     | The background of a note to mind; of something that went wrong |
| `--glass`, `--glass-thin` | Paper over the scene: the card and tools; the small badge      |
| `--shade`                 | Behind an open dialog                                          |

- Text has a contrast of at least 4.5 to 1, field borders and focus rings 3 to 1. The test holds a list of pairs. Add
  yours when you put text on another surface.
- Colour never carries a message alone. A chosen tile also has a ring, a mistake also has a sentence.
- The things in the scene have colours of their own, kept in the script that draws them: light in `stage.ts`, plastic in
  `plastic.ts`, pots in `pot.ts`, plants in `species.ts`. They imitate real materials. Do not use them for controls.
- The light changes between morning, golden and night. The card stays paper in all of them.
- In November and December there is a fourth light, snow, and a Santa hat on the card. This is the only seasonal dress
  ([ADR 55](adr/0055-dress-the-beta-for-winter-in-november-and-december.md)). It never changes a control or a word.

## Type

| Token                | Family                          | Use                                                         |
| -------------------- | ------------------------------- | ----------------------------------------------------------- |
| `--display`          | Fraunces, from our own site     | Headlines, the name, numbers on a handle, Latin plant names |
| `--text`             | The font of the device          | Everything else                                             |
| `--character`        | Fraunces with soft, wonky forms | Headlines and the name                                      |
| `--character-italic` | The same without the wonk       | The stressed word. Wonky italics are hard to read           |

| Token             | Size | Use                                                           |
| ----------------- | ---- | ------------------------------------------------------------- |
| `--size-label`    | 12px | A label under a picture or above a number. The minimum        |
| `--size-small`    | 14px | Notes, small buttons                                          |
| `--size-body`     | 16px | Text, buttons, fields, also "Next"                            |
| `--size-strong`   | 20px | The button that makes or downloads, a name in a list          |
| `--size-title`    | 26px | A dialog title, the number on a handle, a headline on a phone |
| `--size-headline` | 36px | The headline of a step                                        |

- A step has one headline of two to four words. One word is in italics and clay: "Who will *climb?*"
- Weights: 600 for headlines, 650 for buttons and numbers on a handle, 700 for the name, 500 for what stays in the
  background. No capitals for emphasis and no third font.
- A number inside a sentence is ordinary text.
- Latin plant names are Fraunces italic.

## Shape, depth and motion

| Token                 | Use                                                              |
| --------------------- | ---------------------------------------------------------------- |
| `--round-pill`        | Buttons and switches                                             |
| `--round-field`       | Everything you type in, and number labels on a phone             |
| `--round-tile`        | Picture choices, notes, short messages                           |
| `--round-card`        | The card and dialogs                                             |
| `--low`, `--lifted`   | Something lying on the card; something held above the scene      |
| `--floating`          | The card and dialogs                                             |
| `--press`             | The solid lower edge of a clay button, gone while it is pressed  |
| `--pulse`             | The ring that makes a handle beckon                              |
| `--ring`              | The leaf ring around a chosen tile                               |
| `--quick`, `--settle` | An answer to a touch, 0.15 s; something moving into place, 0.3 s |

- Buttons are filled, never outlined. Depth comes from soft ink shadows, not from borders.
- New spacing uses 4, 8, 12, 16 or 24 px. A button that moves the grower to the next thing is at least 40 px high.
- Things move the way they would by hand: a tape springs out, parts turn and click, leaves rustle. Movement explains or
  answers something; nothing loops except what beckons or loads.
- With reduced motion everything arrives at once and nothing is lost.
- Sound is off until it is switched on, and never the only answer. A tick is a step, a low knock is a limit, a click is
  two parts joining, a rising scale is a finished kit.

## Pictures and signs

- The logo is a sprout with two unequal leaves, drawn with one round line in the colour of the text.
- Pictures are leaves, pots and parts drawn by the app itself. No stock photos, icon sets or emoji.
- What leaves the app, such as the printed guide, wears the same colours and words.
- A sign without a word needs a name for screen readers. Prefer the word.

## Words

- Talk like a friend who knows plants. Short sentences, "you" and "your", British spelling.
- Use the names a grower uses: foot, buried tube, climbing section, water tank, stick, test ring. `words.ts` has them.
  Never anchor, reservoir, rod, coupon, parameter, STL or mesh. Say plastic, not filament; a spool is a spool. File
  names are the exception.
- Centimetres with one decimal, whole millilitres, grams in steps of 50, kilograms with one decimal. Millimetres only
  inside the files, and on the help page for the fields of the classic page.
- A number we worked out roughly gets "about", and is rounded to the side that is safe for the grower.
- A button says what happens: "Print my pole", "Put it together". Not "Submit", "OK" or "Generate".
- At a limit, say what limits it: "Any further and the pole would touch the side of the pot."
- A note to mind says what is the case, then what to do about it. It never stops the grower.
- When something fails, say what happened, what is safe and what to do. Never blame, never show a code.

## The pieces we have

Use one of these before making a new one. They are in `site/beta.html` and `site/beta/beta.css`.

| Piece            | Selector               | When                                                                                                 |
| ---------------- | ---------------------- | ---------------------------------------------------------------------------------------------------- |
| Next step        | `.big`                 | The one thing to do now                                                                              |
| Quiet button     | `button`               | Any other action                                                                                     |
| Switch           | `button[aria-pressed]` | On or off. Green when on. The Beta switch in the header is the one exception                         |
| Picture choice   | `.plants label`        | One of a few things that look different. `.patterns label` has the real wall as its picture          |
| Colour ring      | `.filaments input`     | One of a few colours                                                                                 |
| Line             | `.line button`         | A topic and its current value. Opens in place, one at a time                                         |
| Show             | `.show button`         | Puts a thing in the picture away. Never changes the design                                           |
| Question         | `.ask`                 | Only in the guide. `.free` is only outside it                                                        |
| Handle and label | `.handle`, `.tag`      | A measurement. Pull it or type it                                                                    |
| Slider           | `.sliders`             | A choice between less and more that no tape measure can tell. Says in words what it comes to         |
| Long list        | `.printer select`      | More than about ten choices. Ask for the group first, then show only what is in it                   |
| Note to mind     | `.warnings`            | Shared by all views; all notes run together in one paragraph. The words are in `words.ts`            |
| Trouble          | `#problem`             | Something went wrong                                                                                 |
| What it comes to | `.sum`                 | The result of the choices in this step, in one or two sentences. In ink, set by `PAINT` in `main.ts` |
| Short message    | `#say`                 | A passing answer. Nothing the grower has to remember                                                 |
| Introduction     | `.lead`                | One sentence under the headline, in moss                                                             |
| Advice           | `.first`               | Advice that belongs to a finished kit                                                                |
| Mode             | `.adding`              | Says that the grower is adding to a printed pole, and how to stop                                    |
| Instruction      | `#buildStep`           | One thing to do with the hands: a title, a few sentences, and a scene that plays it                  |
| Waiting          | `progress`             | Something that takes more than a second                                                              |
| More             | `details`              | What most growers never need                                                                         |
| Sketch or exact  | `#badge`               | Says whether the picture is a sketch or the real files                                               |
| Ribbon           | `.ribbon`              | Says what the app is made with. Not on a phone, where the scene needs the room                       |
| Dialog           | `#shelf`               | A side trip that keeps the place in the app                                                          |
| Help page        | `site/fit.html`        | More than fits on the card, read beside the printer. Opens in its own tab, so the app stays as it is |
| Shopping list    | `site/supplies.html`   | What to get besides the pieces. The only page with links to a shop                                   |

The card is at most 46% of the screen high on a phone and scrolls. What the grower must see goes first.
