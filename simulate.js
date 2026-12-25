// Tests kiwi.js in a pretend page, without a browser. It checks how the animals behave, not how they look
"use strict";

const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const FRAMES = 60000;
const FRAME = 1000 / 60;
const [WIDTH, HEIGHT] = [1000, 700];

const read = (name) => fs.readFileSync(path.join(__dirname, name), "utf8");

// The same numbers each time for the same seed, so that a failure can be repeated
function numbers(seed) {
    let state = seed;
    return () => {
        state = (state + 0x6d2b79f5) | 0;
        let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
        mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
        return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
    };
}

function world(seed, still = false, dataset = {}) {
    const random = numbers(seed);
    const state = { now: 0, scroll: 0, next: null, attached: new Set(), random };

    class Element {
        constructor(name) {
            this.tagName = name;
            this.style = {};
            this.isConnected = true;
            this.clientWidth = WIDTH;
            this.clientHeight = HEIGHT;
            this.listeners = {};
        }

        setAttribute() {}
        setPointerCapture() {}
        animate() {}

        prepend(...children) {
            this.append(...children);
        }

        append(...children) {
            children.forEach((child) => state.attached.add(child));
        }

        remove() {
            state.attached.delete(this);
        }

        contains(other) {
            return other === this;
        }

        attachShadow() {
            return new Element("root");
        }

        getContext() {
            return { clearRect() {}, drawImage() {} };
        }

        addEventListener(type, listener) {
            (this.listeners[type] ??= []).push(listener);
        }

        fire(type, event = {}) {
            for (const listener of this.listeners[type] ?? []) {
                listener({ type, button: 0, timeStamp: state.now, preventDefault() {}, ...event });
            }
        }
    }

    // Left, right, and top of the things to stand on
    const ledges = [[100, 400, 300], [500, 900, 450], [200, 700, 600], [0, 1000, 1400], [600, 960, 200]].map(([left, right, top]) => {
        const element = new Element("DIV");
        element.getBoundingClientRect = () => ({ left, right, top: top - state.scroll });
        return element;
    });

    const page = new Element("window");
    page.matchMedia = () => ({ matches: still, addEventListener() {} });
    const document = new Element("document");
    Object.assign(document, {
        currentScript: { dataset: { autostart: "off", ...dataset } },
        body: new Element("BODY"),
        createElement: (name) => new Element(name),
        querySelectorAll: () => ledges,
        elementFromPoint: (x, y) => ledges.find((one) => Math.abs(one.getBoundingClientRect().top + 2 - y) < 1) ?? null,
    });
    const math = Object.create(Math, Object.getOwnPropertyDescriptors(Math));
    math.random = random;

    // Let the test see inside, and don't draw
    const replace = (source, from, to) => {
        assert(source.includes(from), `kiwi.js no longer has: ${from}`);
        return source.replace(from, () => to);
    };
    let source = read("kiwi.js");
    source = replace(source, "    window.KiwiJS = api;", "    window.inside = { get pets() { return pets; }, get props() { return props; }, EVENTS, KINDS, SURPRISES };\n    window.KiwiJS = api;");
    source = replace(source, "function frame(kind, pose, size = 1, last = null) {", "function frame(kind, pose, size = 1, last = null) {\nreturn [kind + JSON.stringify(pose), { width: 96 }];");
    vm.runInNewContext(source, {
        window: page,
        document,
        Math: math,
        console,
        performance: { now: () => state.now },
        ImageData: class {
            constructor(width, height) {
                this.data = new Uint8ClampedArray(width * height * 4);
            }
        },
        CSSStyleSheet: class {
            replaceSync() {}
        },
        HTMLCanvasElement: class {},
        requestAnimationFrame(callback) {
            state.next = callback;
            return 1;
        },
        cancelAnimationFrame() {
            state.next = null;
        },
    }, { filename: "kiwi.js" });
    return { ...page.inside && { inside: page.inside }, KiwiJS: page.KiwiJS, page, state };
}

// Run it for a while. With meddle, someone also picks the animals up, throws them, clicks them, and sends them away
function run(seed, { meddle = false, still = false, options = {}, frames = FRAMES }) {
    const { inside, KiwiJS, page, state } = world(seed, still);
    const { random } = state;
    const any = (list) => list[Math.floor(random() * list.length)];
    const events = Object.keys(inside.EVENTS);
    const happened = new Map(events.map((event) => [event, 0]));
    const kinds = Object.keys(inside.KINDS);
    const step = () => {
        state.now += FRAME;
        state.next?.(state.now);
        for (const { kind, x, y, pose, support } of inside.pets) {
            assert(Number.isFinite(x) && Number.isFinite(y), `${kind} is nowhere`);
            assert(!(support === null && pose.sit), `${kind} is sitting on air`);
        }
        for (const { kind, x, y } of inside.props) {
            assert(Number.isFinite(x) && Number.isFinite(y), `${kind} is nowhere`);
        }
    };
    KiwiJS.start(options);
    let most = 0;
    for (let i = 0; i < frames; i++) {
        step();
        // Not eggs and chicks, or whoever is on their way out
        most = Math.max(most, inside.pets.filter((pet) => pet.species.actions && !pet.leaving).length);
        if (random() < 0.01) {
            page.fire("pointermove", { clientX: random() * WIDTH, clientY: random() * HEIGHT });
        }
        if (random() < 0.002) {
            state.scroll = random() * 500;
        }
        if (random() < 0.004) {
            // Whichever has happened least, of those that can happen now
            const event = [...happened.keys()].sort((a, b) => happened.get(a) - happened.get(b)).find((name) => KiwiJS.happen(name));
            if (event) {
                happened.set(event, happened.get(event) + 1);
            }
        }
        if (!meddle) {
            continue;
        }
        if (inside.pets.length < 16) {
            KiwiJS.add(any(kinds));
        }
        const pet = random() < 0.004 && any(inside.pets.filter((one) => !one.leaving));
        if (pet) {
            const { handle } = pet;
            const action = random();
            handle.fire("pointerdown", { clientX: pet.x, clientY: pet.y });
            for (let j = 0; action < 0.6 && j < 20; j++) {
                handle.fire("pointermove", { clientX: random() * WIDTH, clientY: random() * 600 });
                step();
            }
            handle.fire("pointerup");
            handle.fire("lostpointercapture");
            if (action > 0.93) {
                handle.fire("dblclick");
            }
        }
    }
    KiwiJS.stop();
    assert.strictEqual(state.attached.size, 0, "stop() left something behind");
    return { most, never: events.filter((event) => !happened.get(event)) };
}

function testGuide() {
    const { inside } = world(1);
    const guide = read("index.html");
    assert(/^[\n -~]*$/.test(guide), "index.html has a character that should be a named entity");
    const readme = read("README.md");
    const [, version] = read("kiwi.js").match(/Kiwi JS version (\d+\.\d+\.\d+)/);
    const [, released] = read("CHANGELOG.md").match(/^## (\d+\.\d+\.\d+) - \d{4}-\d{2}-\d{2}$/m);
    assert.strictEqual(version, released, "kiwi.js and CHANGELOG.md have different versions");
    const named = (attribute) => [...guide.matchAll(new RegExp(`${attribute}="(\\w+)"`, "g"))].map(([, name]) => name).sort();
    assert.deepStrictEqual(named("data-add"), Object.keys(inside.KINDS).sort());
    assert.deepStrictEqual(named("data-happen"), Object.keys(inside.EVENTS).sort());
    for (const [kind, most] of Object.entries(inside.KINDS)) {
        assert(readme.includes(`| \`data-${kind}\` | ${most} |`), `README.md has the wrong default for ${kind}`);
        assert(guide.includes(`<td><code>data-${kind}</code></td>\n                            <td>${most}</td>`), `index.html has the wrong default for ${kind}`);
    }
    assert.deepStrictEqual(Object.keys(inside.SURPRISES).sort(), Object.keys(inside.EVENTS).sort());
    for (const [event, on] of Object.entries(inside.SURPRISES)) {
        const normal = on ? "on" : "off";
        assert(readme.includes(`| \`data-${event}\` | ${normal} |`), `README.md has the wrong default for ${event}`);
        assert(guide.includes(`<td><code>data-${event}</code></td>\n                            <td>${normal}</td>`), `index.html has the wrong default for ${event}`);
    }
}

// What comes by itself, and whether anyone speaks, with these attributes on the script element, or these options
function comes(seed, dataset, options = {}) {
    const { inside, KiwiJS, state } = world(seed, false, dataset);
    const tried = new Set();
    // None of them can happen, so that each one that's allowed is tried
    for (const event of Object.keys(inside.EVENTS)) {
        inside.EVENTS[event] = () => {
            tried.add(event);
            return false;
        };
    }
    KiwiJS.start(options);
    let spoke = false;
    for (let i = 0; i < 12000; i++) {
        state.now += FRAME;
        state.next(state.now);
        spoke ||= inside.pets.some(({ words }) => words);
    }
    KiwiJS.stop();
    return { tried: [...tried].sort(), spoke };
}

// Changing the style leaves everyone where they are, whether they're moving, paused, or not there yet
function testStyle(seed) {
    const { inside, KiwiJS, state } = world(seed);
    KiwiJS.style = "detailed";
    KiwiJS.start({ most: 0 });
    assert.strictEqual(KiwiJS.style, "detailed");
    KiwiJS.add("kiwi");
    const [kiwi] = inside.pets;
    for (const paused of [false, true]) {
        if (paused) {
            KiwiJS.pause();
        }
        const before = [kiwi.x, kiwi.y];
        KiwiJS.style = paused ? "detailed" : "flat";
        assert.strictEqual(KiwiJS.style, paused ? "detailed" : "flat");
        assert.deepStrictEqual([kiwi.x, kiwi.y], before);
        assert.deepStrictEqual([...inside.pets], [kiwi]);
        assert.strictEqual(KiwiJS.paused, paused);
    }
    assert.throws(() => {
        KiwiJS.style = "other";
    }, /KiwiJS\.style/);
    KiwiJS.stop();
    assert.strictEqual(state.attached.size, 0, "stop() left something behind");
}

function testOptions(seed) {
    for (const [dataset, style] of [[{}, "flat"], [{ style: "flat" }, "flat"], [{ style: "detailed" }, "detailed"], [{ style: "other" }, "flat"]]) {
        assert.strictEqual(world(seed, false, dataset).KiwiJS.style, style);
    }
    testStyle(seed);
    const usual = ["butterfly", "fantail", "jandal", "magpie", "vote", "wire"];
    const all = [...usual, "cones", "flyer", "muster", "skydiver"].sort();
    assert.deepStrictEqual(comes(seed, {}), { tried: usual, spoke: false });
    assert.deepStrictEqual(comes(seed, { events: "off", skydiver: "on" }).tried, []);
    assert.deepStrictEqual(comes(seed, { skydiver: "on", flyer: "on", muster: "on", cones: "on", speech: "on" }), { tried: all, spoke: true });
    assert.deepStrictEqual(comes(seed, { magpie: "off" }).tried, usual.filter((event) => event !== "magpie"));
    assert.deepStrictEqual(comes(seed, {}, { flyer: true, skydiver: true, muster: true, cones: true, speech: true }), { tried: all, spoke: true });
    assert.deepStrictEqual(comes(seed, { speech: "on" }, { events: false, speech: false }), { tried: [], spoke: false });
}

// Each part stands alone, so that they can run at the same time
const PARTS = {
    guide: testGuide,

    options: testOptions,

    busy(seed) {
        const { never } = run(seed, { meddle: true, options: { most: 0, speech: true } });
        assert.deepStrictEqual(never, [], "These surprises never happened");
    },

    quiet(seed) {
        const { most } = run(seed, {});
        assert(most >= 3 && most <= 5, `${most} animals came, rather than about 4`);
    },

    nobody(seed) {
        assert.strictEqual(run(seed, { options: { most: 0 }, frames: 5000 }).most, 0);
    },

    still(seed) {
        run(seed, { still: true, frames: 5000 });
    },
};

const [, , part, seed = String(Date.now() % 1e6)] = process.argv;
if (!Object.hasOwn(PARTS, part)) {
    console.error(`Usage: node simulate.js ${Object.keys(PARTS).join("|")} [SEED]`);
    process.exit(1);
}
console.error(`Testing ${part}. To repeat this run: node simulate.js ${part} ${seed}`);
PARTS[part](Number(seed));
