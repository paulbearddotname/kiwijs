# Kiwi JS

`kiwi.js` puts kiwi, kea, and other animals on any web page.

Give them a moment, and they walk, fly, or drop in.
A few stay at a time, and when one leaves, another takes its place.
They stand on the bottom of the window, and on the page itself.
It's a tribute to the desktop sheep of the 1990s.

Open `index.html` in a browser to try it, and for the full guide.
The page has two themes: an ordinary page, and a 1990s desktop, at `index.html?theme=1990s`.

![kiwi.js: kiwi, kea, and other animals walk, fly, and drop in on a web page, and stand on what's there](kiwijs.svg)

## Website

https://paulbeard.name

## Requirements

- A browser from 2023 or later: Chrome or Edge 99, Firefox 112, or Safari 16.4

It has been tested in Chromium, which Chrome and Edge are built on, Firefox, and WebKit, which Safari is built on.

## Install

Copy [`kiwi.js`](kiwi.js) to your site, and add one line to your page:

```html
<script src="kiwi.js" defer></script>
```

Or use the full URL, with nothing to copy:

```html
<script src="https://paulbeard.name/projects/kiwijs/kiwi.js" defer></script>
```

There's nothing to build, and it loads no other files.

## Options

Set these on the script element, such as `data-most="6"`:

| Attribute | What it does |
| --- | --- |
| `data-most` | How many animals at once, from 0 to 20. 4 by default, and fewer in a narrow window. With 0, nobody comes or goes by themselves. |
| `data-kiwi`, and so on | How many of that kind at once, from 0 to 10. The table of animals shows each one's default. Use 0 to leave a kind out. |
| `data-style="detailed"` | Draws them with fur, feathers, and light. By default, they're in flat colours, as in the picture above. |
| `data-scale` | How big they are, from 1 to 6. 2 by default. |
| `data-ledges` | A CSS selector for what they can stand on, in place of the usual elements, such as headings, buttons, images, tables, and code. |
| `data-mischief="off"` | Stops the animals from rattling what they stand on. Either way, nothing on the page stays moved. |
| `data-speech="on"` | Gives the animals speech bubbles. They're off by default. |
| `data-events="off"` | Stops all the surprises, unless your own script asks for one. |
| `data-skydiver="on"`, and so on | Lets that surprise happen by itself, and `"off"` stops it. The table of surprises shows each one's default. |
| `data-autostart="off"` | Waits for your own script to start them. |

The kinds, with how many of each can be there at once by default:

| Animal | Attribute | Default |
| --- | --- | --- |
| Kiwi | `data-kiwi` | 1 |
| Kea | `data-kea` | 1 |
| Pūkeko | `data-pukeko` | 1 |
| Kākāpō | `data-kakapo` | 1 |
| Penguin | `data-penguin` | 1 |
| Takahē | `data-takahe` | 1 |
| Moa | `data-moa` | 0 |
| Haast's eagle | `data-eagle` | 0 |
| Sheep | `data-sheep` | 0 |
| Cow | `data-cow` | 0 |
| Cat | `data-cat` | 0 |
| Dog | `data-dog` | 0 |

The surprises, and whether each can happen by itself by default:

| Surprise | Attribute | Default |
| --- | --- | --- |
| A skydiver | `data-skydiver` | off |
| A speed flyer | `data-flyer` | off |
| A kea with number 8 wire | `data-wire` | on |
| A lost jandal | `data-jandal` | on |
| A mob of sheep | `data-muster` | off |
| Road cones | `data-cones` | off |
| A magpie | `data-magpie` | on |
| An election | `data-vote` | on |
| A pīwakawaka | `data-fantail` | on |
| A butterfly | `data-butterfly` | on |

To let them stand on one more element, give it a `data-ledge` attribute.

## Control them from a script

```js
KiwiJS.start({ most: 6, sheep: 2, kea: 0, speech: true, magpie: false });
KiwiJS.add("penguin");
KiwiJS.happen("skydiver");
```

| Call | What it does |
| --- | --- |
| `KiwiJS.start(options)` | Starts, or starts again. The options are the attributes without `data-`. Use `true` or `false` in place of `"on"` or `"off"`. |
| `KiwiJS.stop()` | Takes everything away. |
| `KiwiJS.pause()`, `KiwiJS.resume()` | Stops everyone where they are, and carries on. `KiwiJS.paused` says which. |
| `KiwiJS.style = "detailed"` | Changes how they're drawn, and everyone stays where they are. Use `"flat"` to change back. `KiwiJS.style` says which. |
| `KiwiJS.add(kind)` | Drops an animal in from the top. Returns `false` if there are already 40. |
| `KiwiJS.happen(name)` | Makes a surprise happen now. Returns `false` if it can't, such as an election with no birds. |

The surprises are `skydiver`, `flyer`, `wire`, `jandal`, `muster`, `cones`, `magpie`, `vote`, `fantail`, and `butterfly`.

## Files

| File | What it's for |
| --- | --- |
| `kiwi.js` | The whole project. This is the only file your site needs. |
| `index.html` | The guide. |
| `style.css`, `desktop.css` | Its themes: an ordinary page, and a 1990s desktop. |
| `theme.js` | Changes the theme. |
| `page.js` | The guide's buttons, and the desktop's windows and clock. |
| `lint`, `test`, `simulate.js` | The tests. |
| `favicon.svg` | The icon in the browser's tab. |
| `kiwijs.svg` | The illustration in this README. |

## Limitations

- On a touch screen, there's no pointing, so names and temperaments don't show.
- A page with a strict content security policy must allow scripts from where you put `kiwi.js`.
- They stand on the first 400 elements that match `data-ledges`, and not inside frames.

## Changelog

See [CHANGELOG.md](CHANGELOG.md).

## Security

See [SECURITY.md](SECURITY.md) to report a security problem.

## Test

```bash
./test
```

The tests run `./lint`, then most of an hour of the animals' behaviour in a pretend page, on this machine.
They take about a minute.
They need Node, and `shellcheck`.

## Licence

BSD 2-Clause licence. See [LICENSE](LICENSE).
