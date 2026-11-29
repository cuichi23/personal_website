#!/usr/bin/env node
/* Proof-read the eye-optics applet without a browser.
 *
 *     node --check static/media/eye-optics/applet.js   # it parses
 *     node tools/eye_optics_proof.js                   # it is right
 *
 * static/media/eye-optics/applet.js keeps its optics in pure functions, so the
 * file loads against a stub window and the model comes out through
 * window.__EOPT_TEST__.
 *
 * Three questions a browser cannot answer by looking:
 *
 *   1. Does the arithmetic match values worked out by hand? A reduced eye has
 *      few enough numbers that every one of them can be checked on paper.
 *   2. Do the two routes through the model agree? The readout comes from
 *      vergence arithmetic and the picture comes from a paraxial ray trace.
 *      They are written separately and must land on the same blur circle; if
 *      they ever disagree, the picture is lying about the number beside it.
 *   3. Is a children's round winnable, and is it not already won? A round the
 *      slider cannot finish is broken, and one that starts sharp hands out a
 *      star for nothing.
 */
"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const APPLET = path.join(__dirname, "..", "static", "media", "eye-optics",
                         "applet.js");

function load() {
  const sandbox = {
    navigator: { language: "de" },
    document: {
      readyState: "loading",
      addEventListener() {},
      querySelectorAll: () => [],
      createElement: () => ({ setAttribute() {}, appendChild() {} }),
      head: { appendChild() {} }
    },
    localStorage: { getItem: () => null, setItem() {} },
    console
  };
  sandbox.window = sandbox;
  sandbox.window.__EOPT_TEST__ = {};
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(APPLET, "utf8"), sandbox, { filename: APPLET });
  const hook = sandbox.window.__EOPT_TEST__;
  if (!hook || !hook.solve) throw new Error("the test hook did not appear");
  return hook;
}

const hook = load();
const C = hook.consts;

let failures = 0;
function near(label, got, want, tol) {
  const ok = Math.abs(got - want) <= tol;
  if (!ok) failures += 1;
  console.log(`  ${ok ? "ok  " : "FAIL"}  ${label}: ${got.toFixed(4)}`
    + (ok ? "" : `  (wanted ${want.toFixed(4)} +- ${tol})`));
}
function is(label, got, want) {
  const ok = got === want;
  if (!ok) failures += 1;
  console.log(`  ${ok ? "ok  " : "FAIL"}  ${label}: ${got}`
    + (ok ? "" : `  (wanted ${want})`));
}

/* A state built from the defaults, with the named fields overridden. */
function state(over) {
  const s = hook.startState();
  Object.keys(over || {}).forEach((k) => { s[k] = over[k]; });
  hook.clampState(s);
  return s;
}

// --------------------------------------------------------------- the paper

console.log("the reduced eye, against values worked out by hand:");

near("emmetropic eye power n/L", C.P_EYE, 1.336 / 0.024, 1e-9);

{
  // An eye of the normal length, looking 6 m away, with nothing in front of
  // it. The 0.17 D of vergence from 6 m is taken up by accommodation.
  const s = state({ defect: "myopia", L: 24, kind: "none", dist: 6, age: 25 });
  const d = hook.solve(s);
  near("normal eye, image distance b", d.a.b, 24, 0.002);
  near("normal eye, residual", d.a.resid, 0, 0.002);
  near("normal eye, blur circle", d.a.blur, 0, 0.002);
  is("normal eye counts as sharp", d.sharp, true);
  is("the focus sits on the retina", d.where, "onRet");
}

{
  // The worked example: an eye 1.5 mm too long.
  const s = state({ L: 25.5, kind: "none", dist: 6, age: 25 });
  const d = hook.solve(s);
  near("25.5 mm eye, error at the cornea", d.ocular,
       1.336 / 0.0255 - 1.336 / 0.024, 1e-9);
  near("25.5 mm eye, error at the cornea (number)", d.ocular, -3.2745, 0.001);
  near("  its contact lens", d.needContact, -3.2745, 0.001);
  near("  its spectacle at 12 mm", d.needSpec, -3.4089, 0.001);
  near("accommodation cannot help a myope", d.a.acc, 0, 1e-12);
  is("the focus sits in front of the retina", d.where, "front");
}

near("a -2.00 spectacle is a -1.95 contact", hook.vertexTo(-2, C.VERTEX),
     -1.9531, 0.0001);
near("and back again", hook.vertexTo(hook.vertexTo(-2, C.VERTEX), -C.VERTEX),
     -2, 1e-12);
near("a +4.00 spectacle is a +4.20 contact", hook.vertexTo(4, C.VERTEX),
     4.2017, 0.0001);

// ------------------------------------------------- the correction corrects

console.log("\nthe correction the readout asks for actually corrects:");

[
  { L: 25.5, label: "myope 25.5 mm" },
  { L: 26.8, label: "myope 26.8 mm" },
  { L: 22.6, label: "hyperope 22.6 mm" },
  { L: 21.4, label: "hyperope 21.4 mm" }
].forEach((eye) => {
  // age 70 keeps accommodation out of it, so the lens is doing the work
  const base = { L: eye.L, dist: 6, age: 70, defect: "myopia" };
  const spec = hook.solve(state(base));
  const withGlasses = hook.solve(state(Object.assign({}, base,
    { kind: "glasses", power: spec.needSpec })));
  const withContacts = hook.solve(state(Object.assign({}, base,
    { kind: "contacts", power: spec.needContact })));
  near(`${eye.label}: residual with its spectacle`, withGlasses.a.resid, 0,
       0.005);
  near(`${eye.label}: residual with its contact lens`, withContacts.a.resid, 0,
       0.005);
  is(`${eye.label}: both count as sharp`,
     withGlasses.sharp && withContacts.sharp, true);
});

// ------------------------------------------- the picture and the number agree

console.log("\nthe ray trace and the vergence arithmetic land on the same blur:");

let worstGap = 0;
let checked = 0;
for (let L = 21; L <= 27.5; L += 0.5) {
  for (const kind of ["none", "glasses", "contacts"]) {
    for (let power = -8; power <= 6; power += 2) {
      for (const dist of [0.3, 0.5, 2, 6]) {
        for (const age of [12, 45, 70]) {
          const s = state({ L, kind, power, dist, age, defect: "myopia" });
          const d = hook.solve(s);
          const rays = hook.trace(s, hook.meridians(s)[0]);
          const ys = rays.map((r) => r.yRet);
          const spread = Math.max(...ys) - Math.min(...ys);
          const gap = Math.abs(spread - d.a.blur);
          worstGap = Math.max(worstGap, gap);
          checked += 1;
        }
      }
    }
  }
}
near(`worst disagreement over ${checked} states, mm`, worstGap, 0, 1e-9);

// ------------------------------------------------------------ the two eyes

console.log("\naccommodation, presbyopia and astigmatism:");

{
  // A young long-sighted eye hides its own error by accommodating.
  const s = state({ defect: "hyperopia", L: 22.6, age: 20, kind: "none",
                    dist: 6 });
  const d = hook.solve(s);
  is("a 20-year-old hyperope sees sharply at distance", d.sharp, true);
  is("  and is working to do it", d.a.acc > 0.5, true);
  // A hyperope's ocular error is positive and accommodation is the plus that
  // answers it, with the 1/6 D the object at 6 m asks for on top.
  near("  the work equals its error plus the object vergence", d.a.acc,
       d.ocular + 1 / 6, 0.01);
}
{
  // The same eye at seventy has nothing left to do it with.
  const s = state({ defect: "hyperopia", L: 22.6, age: 70, kind: "none",
                    dist: 6 });
  const d = hook.solve(s);
  is("the same eye at 70 does not", d.sharp, false);
}
near("accommodation at 58 is half a diopter", hook.amplitude(58), 0.5, 1e-9);
{
  const s = state({ defect: "presbyopia", L: 24, age: 58, dist: 0.4,
                    kind: "none" });
  const d = hook.solve(s);
  near("a 58-year-old at 40 cm needs +2.00 of addition", d.nearAdd, 2.0, 0.01);
  is("  and is blurred without it", d.sharp, false);
}
{
  // Astigmatism: two meridians, and only the cylinder settles the second one.
  const base = { defect: "astig", L: 24, cyl: 1.5, age: 70, dist: 6 };
  const bare = hook.solve(state(base));
  is("an astigmatic eye has two meridians", bare.ms.length, 2);
  is("  they blur differently", Math.abs(bare.a.blur - bare.b.blur) > 0.02,
     true);
  const sphereOnly = hook.solve(state(Object.assign({}, base,
    { kind: "glasses", power: bare.needSpec, cylPower: 0 })));
  is("  sphere alone does not settle it", sphereOnly.sharp, false);
  const both = hook.solve(state(Object.assign({}, base,
    { kind: "glasses", power: bare.needSpec, cylPower: bare.needCyl })));
  is("  sphere and cylinder together do", both.sharp, true);
}

// ------------------------------------------------------- children's rounds

console.log("\nevery children's round can be won, and none starts won:");

{
  const Eye = hook.Eye;
  const fake = { mode: "kids", round: 0 };
  let startedSharp = 0;
  let unwinnable = 0;
  let needed = [];
  for (let i = 0; i < 400; i += 1) {
    const s = hook.startState();
    s.mode = "kids";
    // newRound reads and writes only the state object, so call it against one
    const shim = { s, hit: false, show() {} };
    Eye.prototype.newRound.call(shim);
    if (s.relax !== true) { console.log("  FAIL a round left the eye accommodating"); failures += 1; break; }
    hook.clampState(s);
    if (hook.solve(s).sharp) startedSharp += 1;
    let best = null;
    for (let p = -12; p <= 12; p += 0.25) {
      const probe = state(Object.assign({}, s, { power: p }));
      if (hook.solve(probe).sharp) { best = p; break; }
    }
    if (best === null) unwinnable += 1; else needed.push(best);
  }
  is("rounds that are already sharp at the start", startedSharp, 0);
  is("rounds no quarter-diopter step can finish", unwinnable, 0);
  const lo = Math.min(...needed);
  const hi = Math.max(...needed);
  console.log(`  ok    the winning power ran from ${lo} to ${hi} D`);
  is("  and stayed inside the children's slider (-8 to 8)",
     lo >= -8 && hi <= 8, true);
}

// ------------------------------------------------------------------- words

console.log("\ntext, in every language:");

{
  let ok = true;
  const keyCounts = hook.langs.map((l) => Object.keys(hook.text[l].w).length);
  if (new Set(keyCounts).size !== 1) {
    console.log(`  FAIL the word lists differ in length: ${keyCounts}`);
    ok = false;
  }
  const refWords = Object.keys(hook.text.de.w).sort().join(",");
  hook.langs.forEach((lang) => {
    const t = hook.text[lang];
    if (Object.keys(t.w).sort().join(",") !== refWords) {
      console.log(`  FAIL ${lang}: the word keys differ from German`);
      ok = false;
    }
    ["myopia", "hyperopia", "presbyopia", "astig"].forEach((def) => {
      const d = t.def[def];
      if (!d || !d.name || !d.head || d.lead.length < 80) {
        console.log(`  FAIL ${lang}.def.${def} is thin or missing`);
        ok = false;
      }
    });
    ["defect", "L", "age", "cyl", "axis", "dist", "kind", "power", "cylPower"]
      .forEach((key) => {
        if (!t.ctl[key]) {
          console.log(`  FAIL ${lang}.ctl.${key} is missing`);
          ok = false;
        }
      });
    ["advice", "kids"].forEach((m) => {
      if (!t.modes[m]) { console.log(`  FAIL ${lang}.modes.${m}`); ok = false; }
    });
    if (!t.kids || !t.kids.head || !t.kids.lead) {
      console.log(`  FAIL ${lang}.kids is incomplete`);
      ok = false;
    }
  });
  const leads = hook.langs.map((l) => hook.text[l].def.myopia.lead);
  if (new Set(leads).size !== leads.length) {
    console.log("  FAIL two languages share a myopia lead");
    ok = false;
  }
  if (!ok) failures += 1;
  console.log(ok ? "  ok    every string is present and distinct" : "");
}

console.log(failures === 0 ? "\n=== ALL GOOD ===" : `\n=== ${failures} PROBLEMS ABOVE ===`);
process.exit(failures === 0 ? 0 : 1);
