/* Stumme Karte — a blind map to drag names onto, of Europe or the world.
 *
 * The map is a silent one on purpose: it carries outlines, rivers, mountain
 * ridges, capital dots and landmark squares, and not a single name. Names
 * arrive one at a time, as chips the player drops where they belong, and a
 * name that lands correctly stays on the map. Filling the map is the lesson.
 *
 * Mounted on <div class="ebm" data-map="..." data-map-world="...">. Two map
 * files of identical shape: map.json is Europe, built by
 * tools/build_europe_map.py; world.json is the whole world, built by
 * tools/build_world_map.py in the Android app's repository. Both are already
 * projected into the SVG coordinate system, so nothing here has to know about
 * latitudes, and the applet never learns which projection it is drawing.
 *
 * The world file is fetched only when the player first asks for it, because it
 * is three times the size and most visits never leave Europe.
 *
 * No dependencies, no network traffic beyond the map files, no analytics.
 */
(function () {
  "use strict";

  var ROUND_SIZE = 5;
  /* Progress is kept per map. The two files share item ids on purpose -- both
     carry c-gb and p-london -- so a single store would mark a name learned on
     a map it was never asked on. The old single key becomes the Europe slot,
     so nobody loses what they already filled in. */
  var STORE_PREFIX = "ebm.learned.v3.";
  var STORE_LEGACY = "ebm.learned.v2";
  var MAP_IDS = ["europe", "world"];
  var LANG_KEY = "lang";
  var LANGS = ["de", "en", "es", "fr"];
  var DRAG_SLOP = 6;          // px of movement before a tap becomes a drag
  var ZOOM_MIN = 1;
  var ZOOM_MAX = 8;
  var ZOOM_STEP = 1.6;        // one press of the + button
  var BASE_UNITS_PER_PX = 1.4;  // the --s fallback before the map is measured

  // ------------------------------------------------------------------ text

  var TEXT = {
    de: {
      lead: "Zieh die fünf Namen an die richtige Stelle.",
      leadTap: "Tippe einen Namen an und dann die Karte.",
      category: "Thema",
      level: "Stufe",
      levels: ["Leicht", "Mittel", "Alles"],
      next: "Nächste fünf",
      show: "Zeig es mir",
      reset: "Fortschritt löschen",
      resetAsk: "Allen Lernfortschritt löschen?",
      learned: "gelernt",
      correct: "Richtig!",
      close: "Ganz nah — versuch es noch einmal.",
      wrong: "Daneben. Versuch es noch einmal.",
      wrongWater: "Das ist Land. Ein Meer liegt im Wasser.",
      wrongLand: "Das ist Wasser. Such die Landfläche.",
      shown: "Hier liegt es.",
      doneAll: "Alle %d richtig. Stark!",
      done: "%d von %d richtig.",
      empty: "Für dieses Thema und diese Stufe gibt es nichts mehr. Wähle etwas anderes.",
      legend: "Punkt = Hauptstadt · Quadrat = Sehenswürdigkeit · blaue Linie = Fluss · braune Linie = Gebirge",
      keyHint: "Mit der Tastatur: Namen mit Tab und Enter wählen, dann mit den Pfeiltasten das Kreuz bewegen und mit Enter ablegen.",
      loading: "Karte wird geladen …",
      failed: "Die Karte konnte nicht geladen werden.",
      zoomIn: "Größer",
      zoomOut: "Kleiner",
      zoomReset: "Ganze Karte",
      full: "Vollbild",
      exitFull: "Vollbild verlassen",
      maps: "Karte", mapNames: { europe: "Europa", world: "Welt" },
      zoomHint: "Zoomen: am Rechner Strg und Mausrad, am Handy mit zwei Fingern; "
        + "die Knöpfe oben rechts tun dasselbe. Wenn die Karte vergrößert ist, "
        + "schiebst du sie mit einem Finger.",
      mapLabel: "Stumme Karte von Europa",
      cats: {
        all: "Alles", country: "Länder", capital: "Hauptstädte",
        water: "Meere & Ozeane", river: "Flüsse", mountain: "Gebirge",
        landform: "Inseln & Halbinseln", site: "Sehenswürdigkeiten"
      }
    },
    en: {
      lead: "Drag the five names to the right place.",
      leadTap: "Tap a name, then tap the map.",
      category: "Topic",
      level: "Level",
      levels: ["Easy", "Medium", "Everything"],
      next: "Next five",
      show: "Show me",
      reset: "Clear progress",
      resetAsk: "Clear all learning progress?",
      learned: "learned",
      correct: "Correct!",
      close: "Very close. Try again.",
      wrong: "Not there. Try again.",
      wrongWater: "That is land. A sea is water.",
      wrongLand: "That is water. Find the land.",
      shown: "Here it is.",
      doneAll: "All %d right. Well done!",
      done: "%d out of %d right.",
      empty: "Nothing left for this topic and level. Pick another one.",
      legend: "dot = capital · square = landmark · blue line = river · brown line = mountain range",
      keyHint: "By keyboard: choose a name with Tab and Enter, move the cross with the arrow keys, drop it with Enter.",
      loading: "Loading the map …",
      failed: "The map could not be loaded.",
      zoomIn: "Zoom in",
      zoomOut: "Zoom out",
      zoomReset: "Whole map",
      full: "Full screen",
      exitFull: "Leave full screen",
      maps: "Map", mapNames: { europe: "Europe", world: "World" },
      zoomHint: "Zoom with Ctrl and the mouse wheel on a computer, with two "
        + "fingers on a phone; the buttons in the corner do the same. While the "
        + "map is zoomed in, one finger drags it around.",
      mapLabel: "Blind map of Europe",
      cats: {
        all: "Everything", country: "Countries", capital: "Capitals",
        water: "Seas & oceans", river: "Rivers", mountain: "Mountain ranges",
        landform: "Islands & peninsulas", site: "Landmarks"
      }
    },

    es: {
      lead: "Arrastra los cinco nombres al lugar correcto.",
      leadTap: "Toca un nombre y luego toca el mapa.",
      category: "Tema",
      level: "Nivel",
      levels: ["Fácil", "Medio", "Todo"],
      next: "Otros cinco",
      show: "Enséñamelo",
      reset: "Borrar el progreso",
      resetAsk: "¿Borrar todo el progreso?",
      learned: "aprendidos",
      correct: "¡Correcto!",
      close: "Muy cerca. Inténtalo otra vez.",
      wrong: "Ahí no. Inténtalo otra vez.",
      wrongWater: "Eso es tierra. Un mar es agua.",
      wrongLand: "Eso es agua. Busca la tierra.",
      shown: "Aquí está.",
      doneAll: "Los %d correctos. ¡Muy bien!",
      done: "%d de %d correctos.",
      empty: "No queda nada para este tema y este nivel. Elige otro.",
      legend: "punto = capital · cuadrado = monumento · línea azul = río · línea marrón = cordillera",
      keyHint: "Con el teclado: elige un nombre con Tab y Enter, mueve la cruz con las flechas y suéltalo con Enter.",
      loading: "Cargando el mapa …",
      failed: "No se ha podido cargar el mapa.",
      zoomIn: "Acercar",
      zoomOut: "Alejar",
      zoomReset: "Mapa entero",
      full: "Pantalla completa",
      exitFull: "Salir de pantalla completa",
      maps: "Mapa", mapNames: { europe: "Europa", world: "Mundo" },
      zoomHint: "Para acercar: Ctrl y la rueda del ratón en un ordenador, dos "
        + "dedos en un móvil; los botones de la esquina hacen lo mismo. Con el "
        + "mapa acercado, un dedo lo arrastra.",
      mapLabel: "Mapa mudo de Europa",
      cats: {
        all: "Todo", country: "Países", capital: "Capitales",
        water: "Mares y océanos", river: "Ríos", mountain: "Cordilleras",
        landform: "Islas y penínsulas", site: "Monumentos"
      }
    },

    fr: {
      lead: "Fais glisser les cinq noms au bon endroit.",
      leadTap: "Touche un nom, puis touche la carte.",
      category: "Thème",
      level: "Niveau",
      levels: ["Facile", "Moyen", "Tout"],
      next: "Cinq autres",
      show: "Montre-le-moi",
      reset: "Effacer les progrès",
      resetAsk: "Effacer tous les progrès ?",
      learned: "appris",
      correct: "Juste !",
      close: "Tout près. Essaie encore.",
      wrong: "Pas là. Essaie encore.",
      wrongWater: "C'est la terre. Une mer, c'est de l'eau.",
      wrongLand: "C'est l'eau. Cherche la terre.",
      shown: "Le voici.",
      doneAll: "Les %d justes. Bravo !",
      done: "%d sur %d justes.",
      empty: "Il ne reste rien pour ce thème et ce niveau. Choisis autre chose.",
      legend: "point = capitale · carré = monument · ligne bleue = fleuve · ligne brune = chaîne de montagnes",
      keyHint: "Au clavier : choisis un nom avec Tab et Entrée, déplace la croix avec les flèches, pose-le avec Entrée.",
      loading: "Chargement de la carte …",
      failed: "La carte n'a pas pu être chargée.",
      zoomIn: "Agrandir",
      zoomOut: "Réduire",
      zoomReset: "Carte entière",
      full: "Plein écran",
      exitFull: "Quitter le plein écran",
      maps: "Carte", mapNames: { europe: "Europe", world: "Monde" },
      zoomHint: "Pour zoomer : Ctrl et la molette sur un ordinateur, deux "
        + "doigts sur un téléphone ; les boutons du coin font la même chose. "
        + "Quand la carte est agrandie, un doigt la déplace.",
      mapLabel: "Carte muette de l'Europe",
      cats: {
        all: "Tout", country: "Pays", capital: "Capitales",
        water: "Mers et océans", river: "Fleuves",
        mountain: "Chaînes de montagnes", landform: "Îles et péninsules",
        site: "Monuments"
      }
    }
  };

  var CAT_ORDER = ["all", "country", "capital", "water", "river",
                   "mountain", "landform", "site"];

  // ------------------------------------------------------------------- CSS

  var CSS = [
    ".ebm{border:1px solid var(--rule,#ccc);border-radius:12px;padding:1rem 1.1rem 1.2rem;margin:1.6rem 0;background:var(--surface,#fff)}",
    ".ebm__bar{display:flex;flex-wrap:wrap;gap:0.5rem 1rem;align-items:center;margin:0 0 0.8rem}",
    ".ebm__group{display:flex;flex-wrap:wrap;gap:0.3rem;align-items:center}",
    ".ebm__glabel{font-size:0.78em;letter-spacing:0.04em;text-transform:uppercase;color:var(--muted,#777)}",
    ".ebm__opt{border:1px solid var(--rule-strong,#bbb);background:transparent;color:var(--ink,#222);border-radius:999px;padding:0.22rem 0.7rem;font:inherit;font-size:0.84em;cursor:pointer}",
    ".ebm__opt:hover{border-color:var(--accent,#b4620e)}",
    ".ebm__opt[aria-pressed=true]{background:var(--accent-wash,#f7ead9);border-color:var(--accent,#b4620e);color:var(--accent,#b4620e);font-weight:600}",
    ".ebm__spacer{flex:1 1 auto}",
    ".ebm__score{font-size:0.84em;color:var(--muted,#666);white-space:nowrap}",
    ".ebm__lead{margin:0 0 0.7rem;font-weight:600}",
    ".ebm__mapwrap{position:relative;border-radius:10px;overflow:hidden;background:#cfe2f3}",
    // Marks and labels are sized in CSS pixels and multiplied by --s, the
    // number of map units one CSS pixel covers. That keeps a capital dot the
    // same size on screen whatever the zoom and whatever the screen width,
    // while the geography underneath stays in map units. --s is written by
    // updateScale() from the live screen transform.
    ".ebm__map{display:block;width:100%;height:auto;touch-action:pan-y;--s:1.4}",
    ".ebm__map--grab{touch-action:none;cursor:grab}",
    ".ebm__map--grabbing{cursor:grabbing}",
    ".ebm__map:focus-visible{outline:3px solid var(--accent,#b4620e);outline-offset:-3px}",
    ".ebm__sea{fill:#cfe2f3}",
    // A shape is a country (land), something drawn only for context (ctx), or
    // a mountain range (range), which is a translucent band laid over the land
    // rather than a piece of it.
    ".ebm__shape--land{fill:#fbf4e6;stroke:#97a5b2;stroke-width:calc(0.5px * var(--s));stroke-linejoin:round}",
    ".ebm__shape--ctx{fill:#e2e6e9;stroke:#c3cad1;stroke-width:calc(0.36px * var(--s))}",
    ".ebm__shape--range{fill:#8d7b5b;fill-opacity:0.38;stroke:none}",
    ".ebm__shape--land.ebm__shape--hit{fill:#f6d9b4}",
    ".ebm__shape--range.ebm__shape--hit{fill:#b4620e;fill-opacity:0.6}",
    ".ebm__lake{fill:#cfe2f3;stroke:#9cc3e0;stroke-width:calc(0.3px * var(--s))}",
    ".ebm__river{fill:none;stroke:#79aed6;stroke-width:calc(0.7px * var(--s));stroke-linejoin:round;stroke-linecap:round}",
    ".ebm__ridge{fill:none;stroke:#8d7b5b;stroke-width:calc(2.4px * var(--s));stroke-linecap:round;opacity:0.6}",
    ".ebm__cap{fill:#b4620e;r:calc(2.2px * var(--s))}",
    ".ebm__site{fill:#3e3170;transform-box:fill-box;transform-origin:center;transform:scale(var(--s))}",
    ".ebm__hl{fill:none;stroke:#c0392b;stroke-width:calc(2.2px * var(--s));stroke-linecap:round;stroke-linejoin:round}",
    ".ebm__ring{fill:none;stroke:#c0392b;stroke-width:calc(1.45px * var(--s))}",
    ".ebm__pin{fill:#1e8e3e;r:calc(2px * var(--s))}",
    ".ebm__pin--shown{fill:#c0392b}",
    ".ebm__name{font-family:var(--font-body,system-ui),sans-serif;font-weight:600;font-size:calc(9.5px * var(--s));fill:#1b2733;paint-order:stroke;stroke:#fff;stroke-width:calc(2.4px * var(--s));stroke-linejoin:round}",
    ".ebm__cross{stroke:#c0392b;stroke-width:calc(1.2px * var(--s))}",
    ".ebm__pulse{animation:ebmPulse 1.6s ease-out 2}",
    "@keyframes ebmPulse{0%,100%{opacity:1}50%{opacity:0.25}}",
    ".ebm__tray{display:flex;flex-wrap:wrap;gap:0.45rem;margin:0.9rem 0 0;min-height:2.2rem}",
    ".ebm__chip{border:1px solid var(--rule-strong,#bbb);background:var(--surface,#fff);color:var(--ink,#222);border-radius:999px;padding:0.4rem 0.9rem;font:inherit;font-size:0.95em;cursor:grab;touch-action:none;user-select:none}",
    ".ebm__chip:hover{border-color:var(--accent,#b4620e)}",
    ".ebm__chip[aria-pressed=true]{background:var(--accent,#b4620e);border-color:var(--accent,#b4620e);color:#fff}",
    ".ebm__chip--gone{visibility:hidden}",
    ".ebm__chip--shake{animation:ebmShake 0.3s}",
    "@keyframes ebmShake{25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}",
    ".ebm__ghost{position:fixed;z-index:9999;pointer-events:none;border-radius:999px;padding:0.4rem 0.9rem;font-size:0.95em;background:var(--accent,#b4620e);color:#fff;box-shadow:0 4px 14px rgba(0,0,0,0.25);transform:translate(-50%,-150%)}",
    ".ebm__say{margin:0.8rem 0 0;min-height:1.5em;font-size:0.95em}",
    ".ebm__say--ok{color:#1e8e3e;font-weight:600}",
    ".ebm__say--no{color:#c0392b}",
    ".ebm__note{color:var(--muted,#666);font-weight:400}",
    ".ebm__foot{display:flex;flex-wrap:wrap;gap:0.5rem;align-items:center;margin:0.9rem 0 0}",
    ".ebm__go{border:none;border-radius:8px;background:var(--accent,#b4620e);color:#fff;padding:0.5rem 1.1rem;font:inherit;font-weight:600;cursor:pointer}",
    ".ebm__go:hover{background:var(--accent-lift,#8f4c09)}",
    ".ebm__legend{margin:0.7rem 0 0;font-size:0.8em;color:var(--muted,#666)}",
    ".ebm__tools{position:absolute;top:0.4rem;right:0.4rem;display:flex;flex-direction:column;gap:0.25rem;z-index:2}",
    ".ebm__tool{width:2.1rem;height:2.1rem;display:flex;align-items:center;justify-content:center;border:1px solid rgba(27,39,51,0.45);border-radius:7px;background:#fff;box-shadow:0 1px 3px rgba(27,39,51,0.22);color:#1b2733;font:inherit;font-size:1.05rem;line-height:1;cursor:pointer;padding:0}",
    ".ebm__tool:hover{background:#fff;border-color:var(--accent,#b4620e);color:var(--accent,#b4620e)}",
    ".ebm__tool[hidden]{display:none}",
    // Full screen comes in two flavours. Where the Fullscreen API works the
    // browser supplies the backdrop; where it does not (an iPhone, mostly)
    // ebm--fsfix pins the applet over the page instead. Both add ebm--fsmode,
    // which is what the layout actually keys on, so there is one set of rules.
    ".ebm--fsfix{position:fixed;inset:0;z-index:99999}",
    ".ebm--fsmode{display:flex;flex-direction:column;margin:0;border:0;border-radius:0;background:var(--surface,#fff);padding:0.7rem 0.9rem 0.9rem;overflow:auto}",
    ".ebm--fsmode .ebm__bar,.ebm--fsmode .ebm__lead,.ebm--fsmode .ebm__tray,"
      + ".ebm--fsmode .ebm__say,.ebm--fsmode .ebm__foot{flex:0 0 auto}",
    ".ebm--fsmode .ebm__mapwrap{flex:1 1 auto;min-height:12rem}",
    ".ebm--fsmode .ebm__map{width:100%;height:100%}",
    ".ebm--fsmode .ebm__legend{display:none}",
    "@media (max-width:30rem){.ebm{padding:0.8rem}.ebm__chip{font-size:0.9em;padding:0.35rem 0.7rem}}"
  ].join("");

  // -------------------------------------------------------------- plumbing

  function el(tag, cls, parent, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    if (parent) parent.appendChild(node);
    return node;
  }

  function svgEl(tag, attrs, parent) {
    var node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (var key in attrs) {
      if (Object.prototype.hasOwnProperty.call(attrs, key)) {
        node.setAttribute(key, attrs[key]);
      }
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  function shuffled(list) {
    var out = list.slice();
    for (var i = out.length - 1; i > 0; i -= 1) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function readStore(mapId) {
    try {
      var own = localStorage.getItem(STORE_PREFIX + mapId);
      if (own) return JSON.parse(own) || {};
      if (mapId === "europe") {
        var old = localStorage.getItem(STORE_LEGACY);
        if (old) return JSON.parse(old) || {};
      }
    } catch (e) { /* fall through to an empty score */ }
    return {};
  }

  function writeStore(mapId, value) {
    try {
      localStorage.setItem(STORE_PREFIX + mapId, JSON.stringify(value));
    } catch (e) { /* private window, quota, blocked storage: play on anyway */ }
  }

  function initialLang() {
    try {
      var stored = localStorage.getItem(LANG_KEY);
      if (LANGS.indexOf(stored) >= 0) return stored;
    } catch (e) { /* ignore */ }
    var tag = (navigator.language || "de").slice(0, 2);
    return LANGS.indexOf(tag) >= 0 ? tag : "de";
  }

  // --------------------------------------------------------------- geometry

  function distance(ax, ay, bx, by) {
    return Math.hypot(ax - bx, ay - by);
  }

  function distanceToSegment(px, py, ax, ay, bx, by) {
    var dx = bx - ax;
    var dy = by - ay;
    var len = dx * dx + dy * dy;
    var t = len === 0 ? 0 : ((px - ax) * dx + (py - ay) * dy) / len;
    t = Math.max(0, Math.min(1, t));
    return distance(px, py, ax + t * dx, ay + t * dy);
  }

  /* A [null, null] entry in the point list is a pen lift between two branches
     of the same river, so no segment is measured across it. */
  function distanceToPath(px, py, points) {
    var best = Infinity;
    for (var i = 1; i < points.length; i += 1) {
      var a = points[i - 1];
      var b = points[i];
      if (a[0] === null || b[0] === null) continue;
      var d = distanceToSegment(px, py, a[0], a[1], b[0], b[1]);
      if (d < best) best = d;
    }
    return best;
  }

  // ------------------------------------------------------------------ game

  function Game(mount, data, mapId, urls) {
    this.mount = mount;
    this.data = data;
    this.mapId = mapId;
    this.urls = urls || {};      // map id -> file, for the ones not loaded yet
    this.loaded = {};            // map id -> data, so a switch back is instant
    this.loaded[mapId] = data;
    this.lang = initialLang();
    this.category = "all";
    this.level = 1;
    this.learned = readStore(mapId);
    this.selected = null;
    this.drag = null;
    this.cursor = null;
    this.shapeById = {};
    this.landPaths = [];
    this.zoom = 1;
    this.vx = 0;                  // viewBox origin, in map units
    this.vy = 0;
    this.unitsPerPx = BASE_UNITS_PER_PX;
    this.full = false;
    this.swallowClick = false;    // set when a pan ends, so it places nothing
    this.build();
    this.newRound();
  }

  Game.prototype.t = function () {
    return TEXT[this.lang];
  };

  Game.prototype.save = function () {
    writeStore(this.mapId, this.learned);
  };

  /* A data file that predates a language falls back to English rather than
     showing "undefined": the Android app ships a world.json with two of them,
     and both applets run from this one file. */
  Game.prototype.name = function (item) {
    return item[this.lang] || item.en || item.de;
  };

  Game.prototype.note = function (item) {
    return item["n" + this.lang] || item.nen || item.nde || "";
  };

  // ----------------------------------------------------------- chrome

  Game.prototype.build = function () {
    var self = this;
    this.mount.innerHTML = "";
    this.mount.classList.add("ebm");

    var bar = el("div", "ebm__bar", this.mount);

    // The map chooser only appears when the page actually offers a second
    // map, so a mount with one data file looks exactly as it did before.
    this.mapButtons = {};
    if (Object.keys(this.urls).length > 1) {
      var mapGroup = el("div", "ebm__group", bar);
      this.mapLabel = el("span", "ebm__glabel", mapGroup, "");
      MAP_IDS.forEach(function (id) {
        if (!self.urls[id]) return;
        var button = el("button", "ebm__opt", mapGroup, "");
        button.type = "button";
        button.addEventListener("click", function () { self.setMap(id); });
        self.mapButtons[id] = button;
      });
    }

    var catGroup = el("div", "ebm__group", bar);
    el("span", "ebm__glabel", catGroup, "");
    this.catLabel = catGroup.firstChild;
    this.catButtons = {};
    CAT_ORDER.forEach(function (id) {
      var button = el("button", "ebm__opt", catGroup, "");
      button.type = "button";
      button.addEventListener("click", function () {
        self.category = id;
        self.newRound();
      });
      self.catButtons[id] = button;
    });

    var levelGroup = el("div", "ebm__group", bar);
    this.levelLabel = el("span", "ebm__glabel", levelGroup, "");
    this.levelButtons = [];
    [1, 2, 3].forEach(function (value, index) {
      var button = el("button", "ebm__opt", levelGroup, "");
      button.type = "button";
      button.addEventListener("click", function () {
        self.level = value;
        self.newRound();
      });
      self.levelButtons[index] = button;
    });

    el("span", "ebm__spacer", bar);

    var langGroup = el("div", "ebm__group", bar);
    this.langButtons = {};
    LANGS.forEach(function (code) {
      var button = el("button", "ebm__opt", langGroup, code.toUpperCase());
      button.type = "button";
      button.addEventListener("click", function () {
        self.lang = code;
        try { localStorage.setItem(LANG_KEY, code); } catch (e) { /* ignore */ }
        self.retext();
        self.newRound();
      });
      self.langButtons[code] = button;
    });
    this.score = el("span", "ebm__score", bar, "");

    this.lead = el("p", "ebm__lead", this.mount, "");
    this.wrap = el("div", "ebm__mapwrap", this.mount);
    this.buildMap();
    this.tray = el("div", "ebm__tray", this.mount);
    this.say = el("p", "ebm__say", this.mount, "");

    var foot = el("div", "ebm__foot", this.mount);
    this.showButton = el("button", "ebm__opt", foot, "");
    this.showButton.type = "button";
    this.showButton.addEventListener("click", function () { self.reveal(); });
    this.nextButton = el("button", "ebm__go", foot, "");
    this.nextButton.type = "button";
    this.nextButton.addEventListener("click", function () { self.newRound(); });
    this.resetButton = el("button", "ebm__opt", foot, "");
    this.resetButton.type = "button";
    this.resetButton.addEventListener("click", function () {
      if (!window.confirm(self.t().resetAsk)) return;
      self.learned = {};
      self.save();
      self.newRound();
    });

    this.legend = el("p", "ebm__legend", this.mount, "");
    this.bindGlobal();
    this.retext();
  };

  Game.prototype.retext = function () {
    var t = this.t();
    var self = this;
    if (this.mapLabel) this.mapLabel.textContent = t.maps;
    MAP_IDS.forEach(function (id) {
      var button = self.mapButtons[id];
      if (!button) return;
      button.textContent = t.mapNames[id];
      button.setAttribute("aria-pressed", id === self.mapId);
    });
    this.catLabel.textContent = t.category;
    CAT_ORDER.forEach(function (id) {
      self.catButtons[id].textContent = t.cats[id];
    });
    this.levelLabel.textContent = t.level;
    this.levelButtons.forEach(function (button, index) {
      button.textContent = t.levels[index];
    });
    this.showButton.textContent = t.show;
    this.nextButton.textContent = t.next;
    this.resetButton.textContent = t.reset;
    this.legend.textContent = t.legend + " — " + t.zoomHint + " " + t.keyHint;
    [[this.zoomInButton, t.zoomIn], [this.zoomOutButton, t.zoomOut],
     [this.zoomResetButton, t.zoomReset]].forEach(function (entry) {
      entry[0].title = entry[1];
      entry[0].setAttribute("aria-label", entry[1]);
    });
    this.syncFull();
    this.map.setAttribute("aria-label", t.mapLabel);
  };

  // -------------------------------------------------------------- the map

  Game.prototype.buildMap = function () {
    var self = this;
    var data = this.data;
    var w = data.view[0];
    var h = data.view[1];

    var svg = svgEl("svg", {
      viewBox: "0 0 " + w + " " + h,
      "class": "ebm__map", role: "img", tabindex: "0"
    }, this.wrap);
    this.map = svg;

    svgEl("rect", { width: w, height: h, "class": "ebm__sea" }, svg);

    data.shapes.forEach(function (shape) {
      var kind = shape.k || (shape.q ? "land" : "ctx");
      var path = svgEl("path", {
        d: shape.d, "class": "ebm__shape--" + kind
      }, svg);
      // A mountain range lies on top of the land, so counting it as land
      // would answer the land-or-water question twice.
      if (kind !== "range") self.landPaths.push(path);
      if (shape.q) self.shapeById[shape.id] = path;
    });

    svgEl("path", { d: data.lakes, "class": "ebm__lake" }, svg);
    svgEl("path", { d: data.rivers, "class": "ebm__river" }, svg);
    data.items.forEach(function (item) {
      if (item.cat === "river" && item.hl) {
        svgEl("path", { d: item.hl, "class": "ebm__river" }, svg);
      }
    });
    data.marks.ridge.forEach(function (ridge) {
      svgEl("polyline", {
        points: ridge.map(function (p) { return p[0] + "," + p[1]; }).join(" "),
        "class": "ebm__ridge"
      }, svg);
    });
    data.marks.capital.forEach(function (p) {
      svgEl("circle", { cx: p[0], cy: p[1], r: 3.1, "class": "ebm__cap" }, svg);
    });
    data.marks.site.forEach(function (p) {
      svgEl("rect", {
        x: p[0] - 1.7, y: p[1] - 1.7, width: 3.4, height: 3.4,
        "class": "ebm__site"
      }, svg);
    });

    this.answers = svgEl("g", {}, svg);   // cleared between rounds
    this.crossLayer = svgEl("g", {}, svg);

    var tools = el("div", "ebm__tools", this.wrap);
    function tool(glyph, handler) {
      var button = el("button", "ebm__tool", tools, glyph);
      button.type = "button";
      button.addEventListener("click", handler);
      return button;
    }
    this.fullButton = tool("\u2922", function () { self.setFull(!self.full); });
    this.zoomInButton = tool("+", function () { self.zoomBy(ZOOM_STEP); });
    this.zoomOutButton = tool("\u2212", function () { self.zoomBy(1 / ZOOM_STEP); });
    this.zoomResetButton = tool("\u25A1", function () { self.resetZoom(); });
    this.zoomResetButton.hidden = true;

    svg.addEventListener("click", function (event) {
      if (self.swallowClick) { self.swallowClick = false; return; }
      if (!self.selected) return;
      var point = self.toMap(event.clientX, event.clientY);
      if (point) self.tryDrop(self.selected, point);
    });
    svg.addEventListener("keydown", function (event) {
      self.onMapKey(event);
    });
    this.bindGestures();
    this.applyView();
  };

  // ------------------------------------------------------- zoom and pan
  //
  // The viewBox is the only thing that moves. toMap() reads the live screen
  // transform, so the hit test, the crosshair and the drop point follow the
  // zoom without any of them knowing that a zoom exists.

  Game.prototype.applyView = function () {
    this.zoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, this.zoom));
    var w = this.data.view[0] / this.zoom;
    var h = this.data.view[1] / this.zoom;
    this.vx = Math.max(0, Math.min(this.data.view[0] - w, this.vx));
    this.vy = Math.max(0, Math.min(this.data.view[1] - h, this.vy));
    this.map.setAttribute("viewBox",
      this.vx + " " + this.vy + " " + w + " " + h);
    var zoomed = this.zoom > 1.001;
    this.map.classList.toggle("ebm__map--grab", zoomed);
    this.zoomResetButton.hidden = !zoomed;
    this.updateScale();
  };

  /* One CSS pixel covers this many map units. It is read from the live screen
     transform rather than from the element width, because in full screen the
     map is letterboxed and the two no longer agree. */
  Game.prototype.updateScale = function () {
    var ctm = this.map.getScreenCTM();
    if (!ctm || !ctm.a) return;
    this.unitsPerPx = 1 / ctm.a;
    this.map.style.setProperty("--s", String(this.unitsPerPx));
    if (this.selected && this.cursor) this.showCross(this.cursor);
  };

  /* Zoom by a factor about a point on the screen. The shift needed to hold
     that point still is measured by projecting it before and after the
     viewBox changes, which assumes nothing about the page layout. */
  Game.prototype.zoomAt = function (factor, clientX, clientY) {
    var next = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, this.zoom * factor));
    if (Math.abs(next - this.zoom) < 1e-6) return;
    var anchor = clientX === undefined ? null : this.toMap(clientX, clientY);
    this.zoom = next;
    this.applyView();
    if (!anchor) return;
    var after = this.toMap(clientX, clientY);
    if (!after) return;
    this.vx += anchor.x - after.x;
    this.vy += anchor.y - after.y;
    this.applyView();
  };

  Game.prototype.zoomBy = function (factor) {
    var rect = this.map.getBoundingClientRect();
    this.zoomAt(factor, rect.left + rect.width / 2, rect.top + rect.height / 2);
  };

  Game.prototype.resetZoom = function () {
    this.zoom = ZOOM_MIN;
    this.vx = 0;
    this.vy = 0;
    this.applyView();
  };

  /* Middle of what is currently on screen, which is where a crosshair with no
     position yet belongs. */
  Game.prototype.viewCentre = function () {
    return {
      x: this.vx + this.data.view[0] / this.zoom / 2,
      y: this.vy + this.data.view[1] / this.zoom / 2
    };
  };

  /* Keeps a point inside the visible window, so arrow-key placing still works
     when the map is zoomed in further than the crosshair has travelled. */
  Game.prototype.ensureVisible = function (point) {
    var w = this.data.view[0] / this.zoom;
    var h = this.data.view[1] / this.zoom;
    var edge = Math.min(w, h) * 0.12;
    var x = Math.max(0, Math.min(this.data.view[0] - w,
      Math.min(point.x - edge, Math.max(this.vx, point.x + edge - w))));
    var y = Math.max(0, Math.min(this.data.view[1] - h,
      Math.min(point.y - edge, Math.max(this.vy, point.y + edge - h))));
    if (x === this.vx && y === this.vy) return;
    this.vx = x;
    this.vy = y;
    this.applyView();
  };

  Game.prototype.panBy = function (dxPx, dyPx) {
    this.vx += dxPx * this.unitsPerPx;
    this.vy += dyPx * this.unitsPerPx;
    this.applyView();
  };

  /* Ctrl and the wheel on a computer, two fingers on a touch screen, and one
     finger to push the map around once it is zoomed in. A plain wheel is left
     alone so that the page still scrolls over the map. */
  Game.prototype.bindGestures = function () {
    var self = this;
    var svg = this.map;
    var live = {};              // pointerId -> last client position
    var pinch = null;           // spread and midpoint of the two fingers
    var panned = 0;             // pixels travelled, to tell a pan from a tap

    function count() {
      return Object.keys(live).length;
    }

    function pair() {
      var ids = Object.keys(live);
      var a = live[ids[0]];
      var b = live[ids[1]];
      return {
        d: Math.hypot(a.x - b.x, a.y - b.y),
        x: (a.x + b.x) / 2,
        y: (a.y + b.y) / 2
      };
    }

    svg.addEventListener("wheel", function (event) {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      var unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1;
      self.zoomAt(Math.exp(-event.deltaY * unit * 0.0025),
                  event.clientX, event.clientY);
    }, { passive: false });

    svg.addEventListener("pointerdown", function (event) {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      // A swallow that was never collected -- a pan the browser ended with a
      // cancel, say -- must not eat the next tap.
      self.swallowClick = false;
      live[event.pointerId] = { x: event.clientX, y: event.clientY };
      panned = 0;
      if (count() === 2) {
        pinch = pair();
        try { svg.setPointerCapture(event.pointerId); } catch (e) { /* ignore */ }
      }
    });

    svg.addEventListener("pointermove", function (event) {
      var last = live[event.pointerId];
      if (!last) return;
      var dx = event.clientX - last.x;
      var dy = event.clientY - last.y;
      last.x = event.clientX;
      last.y = event.clientY;
      panned += Math.hypot(dx, dy);

      if (count() >= 2) {
        var now = pair();
        if (pinch) {
          self.panBy(pinch.x - now.x, pinch.y - now.y);
          if (pinch.d > 0 && now.d > 0) self.zoomAt(now.d / pinch.d, now.x, now.y);
        }
        pinch = now;
        event.preventDefault();
        return;
      }

      if (self.zoom <= 1.001 || panned < DRAG_SLOP) return;
      if (!svg.hasPointerCapture(event.pointerId)) {
        try { svg.setPointerCapture(event.pointerId); } catch (e) { /* ignore */ }
      }
      svg.classList.add("ebm__map--grabbing");
      self.panBy(-dx, -dy);
      event.preventDefault();
    });

    function release(event) {
      if (!live[event.pointerId]) return;
      delete live[event.pointerId];
      if (count() < 2) pinch = null;
      if (count()) return;
      svg.classList.remove("ebm__map--grabbing");
      if (panned >= DRAG_SLOP) self.swallowClick = true;
      panned = 0;
    }

    svg.addEventListener("pointerup", release);
    svg.addEventListener("pointercancel", release);

  };

  /* Wired once per mount, not once per map. bindGestures() runs again every
     time the picture is rebuilt, and its listeners die with the old <svg>;
     these outlive it, so stacking them would fire one Escape four times. */
  Game.prototype.bindGlobal = function () {
    var self = this;
    if (window.ResizeObserver) {
      new window.ResizeObserver(function () {
        self.updateScale();
      }).observe(this.wrap);
    } else {
      window.addEventListener("resize", function () { self.updateScale(); });
    }
    document.addEventListener("fullscreenchange", function () {
      self.syncFull();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape"
          && self.mount.classList.contains("ebm--fsfix")) {
        self.pinFull(false);
      }
    });
  };

  // ------------------------------------------------------- choosing a map
  //
  // Europe and the world are two files of identical shape. Switching replaces
  // the picture and the score and leaves everything else standing.

  Game.prototype.setMap = function (id) {
    var self = this;
    if (id === this.mapId || !this.urls[id]) return;
    if (this.loaded[id]) {
      this.useMap(id, this.loaded[id]);
      return;
    }
    this.say.className = "ebm__say";
    this.say.textContent = this.t().loading;
    fetch(this.urls[id])
      .then(function (response) {
        if (!response.ok) throw new Error(response.status);
        return response.json();
      })
      .then(function (data) {
        self.loaded[id] = data;
        self.useMap(id, data);
      })
      .catch(function () {
        self.say.className = "ebm__say ebm__say--no";
        self.say.textContent = self.t().failed;
      });
  };

  Game.prototype.useMap = function (id, data) {
    this.mapId = id;
    this.data = data;
    this.learned = readStore(id);
    this.zoom = 1;
    this.vx = 0;
    this.vy = 0;
    this.selected = null;
    this.drag = null;
    this.cursor = null;
    this.shapeById = {};
    this.landPaths = [];
    this.wrap.innerHTML = "";
    this.buildMap();
    this.retext();
    this.newRound();
  };

  // ------------------------------------------------------- full screen
  //
  // Two routes to the same layout. Where the Fullscreen API works the browser
  // supplies the backdrop; where it does not, or where it refuses, the applet
  // pins itself over the page instead. Both end up wearing ebm--fsmode.

  Game.prototype.setFull = function (want) {
    var self = this;
    if (want) {
      if (this.mount.requestFullscreen) {
        var opened = this.mount.requestFullscreen();
        if (opened && opened.catch) {
          opened.catch(function () { self.pinFull(true); });
        }
      } else {
        this.pinFull(true);
      }
    } else if (document.fullscreenElement === this.mount) {
      if (document.exitFullscreen) document.exitFullscreen();
    } else {
      this.pinFull(false);
    }
    window.setTimeout(function () { self.syncFull(); }, 0);
  };

  Game.prototype.pinFull = function (want) {
    this.mount.classList.toggle("ebm--fsfix", want);
    document.documentElement.style.overflow = want ? "hidden" : "";
    this.syncFull();
  };

  Game.prototype.syncFull = function () {
    var self = this;
    this.full = document.fullscreenElement === this.mount
      || this.mount.classList.contains("ebm--fsfix");
    this.mount.classList.toggle("ebm--fsmode", this.full);
    this.fullButton.textContent = this.full ? "\u2715" : "\u2922";
    this.fullButton.title = this.full ? this.t().exitFull : this.t().full;
    this.fullButton.setAttribute("aria-label", this.fullButton.title);
    window.requestAnimationFrame(function () { self.updateScale(); });
  };

  /* Screen coordinates to map units. getScreenCTM accounts for the viewBox,
     the CSS size and any page scaling, which a rect-based calculation would
     have to reproduce by hand. */
  Game.prototype.toMap = function (clientX, clientY) {
    var ctm = this.map.getScreenCTM();
    if (!ctm) return null;
    var inverse = ctm.inverse();
    return {
      x: inverse.a * clientX + inverse.c * clientY + inverse.e,
      y: inverse.b * clientX + inverse.d * clientY + inverse.f
    };
  };

  Game.prototype.isOnLand = function (point) {
    if (!this.landPaths.length || !this.landPaths[0].isPointInFill) return null;
    var dom = new DOMPoint(point.x, point.y);
    for (var i = 0; i < this.landPaths.length; i += 1) {
      if (this.landPaths[i].isPointInFill(dom)) return true;
    }
    return false;
  };

  // ------------------------------------------------------------ the round

  Game.prototype.pool = function () {
    var self = this;
    return this.data.items.filter(function (item) {
      if (self.category !== "all" && item.cat !== self.category) return false;
      return item.tier <= self.level;
    });
  };

  /* Items the player has never placed come first, so a round is new ground
     before it is revision, and a long session still ends up covering the map. */
  Game.prototype.pickRound = function () {
    var self = this;
    var pool = shuffled(this.pool());
    pool.sort(function (a, b) {
      return (self.learned[a.id] || 0) - (self.learned[b.id] || 0);
    });
    var head = pool.slice(0, Math.min(ROUND_SIZE * 3, pool.length));
    return shuffled(head).slice(0, ROUND_SIZE);
  };

  Game.prototype.newRound = function () {
    this.round = this.pickRound();
    this.tries = {};
    this.done = 0;
    this.firstTry = 0;
    this.selected = null;
    this.cursor = null;
    this.answers.innerHTML = "";
    this.crossLayer.innerHTML = "";
    this.clearHighlights();
    this.renderChrome();
    this.renderTray();
    this.say.className = "ebm__say";
    this.say.textContent = this.round.length ? this.t().lead : this.t().empty;
  };

  Game.prototype.renderChrome = function () {
    var self = this;
    CAT_ORDER.forEach(function (id) {
      self.catButtons[id].setAttribute("aria-pressed", id === self.category);
    });
    this.levelButtons.forEach(function (button, index) {
      button.setAttribute("aria-pressed", index + 1 === self.level);
    });
    LANGS.forEach(function (code) {
      self.langButtons[code].setAttribute("aria-pressed", code === self.lang);
    });
    var total = this.data.items.length;
    var known = 0;
    for (var id in this.learned) {
      if (Object.prototype.hasOwnProperty.call(this.learned, id)) known += 1;
    }
    this.score.textContent = known + " / " + total + " " + this.t().learned;
    this.lead.textContent = this.round.length
      ? (window.matchMedia && window.matchMedia("(pointer: coarse)").matches
         ? this.t().leadTap : this.t().lead)
      : "";
  };

  Game.prototype.renderTray = function () {
    var self = this;
    this.tray.innerHTML = "";
    this.chips = {};
    this.round.forEach(function (item) {
      var chip = el("button", "ebm__chip", self.tray, self.name(item));
      chip.type = "button";
      chip.setAttribute("aria-pressed", "false");
      self.chips[item.id] = chip;
      chip.addEventListener("pointerdown", function (event) {
        self.onChipDown(event, item, chip);
      });
      chip.addEventListener("click", function (event) {
        event.preventDefault();
        self.select(item);
      });
    });
  };

  Game.prototype.select = function (item) {
    var self = this;
    this.selected = this.selected === item ? null : item;
    Object.keys(this.chips).forEach(function (id) {
      self.chips[id].setAttribute("aria-pressed", String(
        !!self.selected && self.selected.id === id));
    });
    if (this.selected) {
      this.showCross(this.cursor || this.viewCentre());
    } else {
      this.crossLayer.innerHTML = "";
    }
  };

  // --------------------------------------------------------------- drag

  Game.prototype.onChipDown = function (event, item, chip) {
    var self = this;
    if (event.button !== undefined && event.button !== 0) return;
    this.drag = {
      item: item, chip: chip, id: event.pointerId,
      x0: event.clientX, y0: event.clientY, ghost: null
    };
    try { chip.setPointerCapture(event.pointerId); } catch (e) { /* ignore */ }

    function move(moveEvent) {
      if (!self.drag || moveEvent.pointerId !== self.drag.id) return;
      var moved = distance(moveEvent.clientX, moveEvent.clientY,
                           self.drag.x0, self.drag.y0);
      if (!self.drag.ghost && moved < DRAG_SLOP) return;
      if (!self.drag.ghost) {
        // Inside the mount, never on document.body: in real full screen the
        // browser paints nothing outside the full-screen element, and under
        // the pinned fallback the mount's own z-index would cover it. The
        // ghost stays position:fixed either way, because .ebm sets no
        // transform or filter and so is no containing block for it.
        self.drag.ghost = el("div", "ebm__ghost", self.mount,
                             self.name(self.drag.item));
      }
      self.drag.ghost.style.left = moveEvent.clientX + "px";
      self.drag.ghost.style.top = moveEvent.clientY + "px";
      moveEvent.preventDefault();
    }

    function up(upEvent) {
      if (!self.drag || upEvent.pointerId !== self.drag.id) return;
      var drag = self.drag;
      self.drag = null;
      chip.removeEventListener("pointermove", move);
      chip.removeEventListener("pointerup", up);
      chip.removeEventListener("pointercancel", up);
      if (!drag.ghost) return;             // a tap: the click handler selects
      drag.ghost.remove();
      var rect = self.map.getBoundingClientRect();
      if (upEvent.clientX < rect.left || upEvent.clientX > rect.right
          || upEvent.clientY < rect.top || upEvent.clientY > rect.bottom) {
        return;
      }
      var point = self.toMap(upEvent.clientX, upEvent.clientY);
      if (point) self.tryDrop(drag.item, point);
    }

    chip.addEventListener("pointermove", move);
    chip.addEventListener("pointerup", up);
    chip.addEventListener("pointercancel", up);
  };

  // ------------------------------------------------------------ keyboard

  Game.prototype.showCross = function (point) {
    this.cursor = point;
    this.crossLayer.innerHTML = "";
    var size = 8 * this.unitsPerPx;
    svgEl("line", { x1: point.x - size, y1: point.y, x2: point.x + size,
                    y2: point.y, "class": "ebm__cross" }, this.crossLayer);
    svgEl("line", { x1: point.x, y1: point.y - size, x2: point.x,
                    y2: point.y + size, "class": "ebm__cross" }, this.crossLayer);
  };

  Game.prototype.onMapKey = function (event) {
    if (event.key === "+" || event.key === "=") {
      event.preventDefault();
      this.zoomBy(ZOOM_STEP);
      return;
    }
    if (event.key === "-" || event.key === "_") {
      event.preventDefault();
      this.zoomBy(1 / ZOOM_STEP);
      return;
    }
    if (event.key === "0") {
      event.preventDefault();
      this.resetZoom();
      return;
    }
    if (event.key === "f" || event.key === "F") {
      event.preventDefault();
      this.setFull(!this.full);
      return;
    }
    var pan = { ArrowLeft: [-1, 0], ArrowRight: [1, 0],
                ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!this.selected) {
      // Nothing picked up: the arrows push the map around instead.
      if (!pan || this.zoom <= 1.001) return;
      event.preventDefault();
      var reach = (event.shiftKey ? 160 : 45);
      this.panBy(pan[0] * reach, pan[1] * reach);
      return;
    }
    // A step the size it looks, so placing stays as fine as the zoom allows.
    var step = (event.shiftKey ? 17 : 4.3) * this.unitsPerPx;
    var point = this.cursor || this.viewCentre();
    var moved = { x: point.x, y: point.y };
    if (event.key === "ArrowLeft") moved.x -= step;
    else if (event.key === "ArrowRight") moved.x += step;
    else if (event.key === "ArrowUp") moved.y -= step;
    else if (event.key === "ArrowDown") moved.y += step;
    else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      this.tryDrop(this.selected, point);
      return;
    } else {
      return;
    }
    event.preventDefault();
    moved.x = Math.max(0, Math.min(this.data.view[0], moved.x));
    moved.y = Math.max(0, Math.min(this.data.view[1], moved.y));
    this.ensureVisible(moved);
    this.showCross(moved);
  };

  // ----------------------------------------------------------- the answer

  /* Returns how far the drop is from the target, in map units, and whether it
     counts. A country is hit by falling inside it; a country too small to hit
     on a phone also accepts a drop near its label point. */
  Game.prototype.judge = function (item, point) {
    var target = item.t;
    if (target.k === "poly") {
      var shape = this.shapeById[target.ref];
      var inside = false;
      if (shape && shape.isPointInFill) {
        inside = shape.isPointInFill(new DOMPoint(point.x, point.y));
      }
      var near = distance(point.x, point.y, item.lab[0], item.lab[1]);
      var slack = target.a < 400 ? 11 : 0;
      return { ok: inside || near <= slack, far: inside ? 0 : near, side: null };
    }
    if (target.k === "line") {
      var d = distanceToPath(point.x, point.y, target.pts);
      return { ok: d <= target.r, far: d, side: null };
    }
    var dist = distance(point.x, point.y, target.x, target.y);
    var side = null;
    if (target.on) {
      var onLand = this.isOnLand(point);
      if (onLand !== null && onLand !== (target.on === "land")) {
        side = target.on;
      }
    }
    return { ok: dist <= target.r && !side, far: dist, side: side };
  };

  Game.prototype.tryDrop = function (item, point) {
    var verdict = this.judge(item, point);
    var t = this.t();
    this.tries[item.id] = (this.tries[item.id] || 0) + 1;

    if (verdict.ok) {
      if (this.tries[item.id] === 1) this.firstTry += 1;
      this.learned[item.id] = (this.learned[item.id] || 0) + 1;
      this.save();
      this.settle(item, true);
      this.tell(t.correct, "ok", item);
      return;
    }

    var chip = this.chips[item.id];
    if (chip) {
      chip.classList.remove("ebm__chip--shake");
      void chip.offsetWidth;
      chip.classList.add("ebm__chip--shake");
    }
    var tolerance = item.t.k === "pt" ? item.t.r : 14;
    var message = verdict.side === "water" ? t.wrongWater
      : verdict.side === "land" ? t.wrongLand
      : verdict.far < tolerance * 2.5 ? t.close : t.wrong;
    this.tell(message, "no", null);
  };

  Game.prototype.reveal = function () {
    var item = this.selected || this.round.filter(function (candidate) {
      return !candidate.__done;
    })[0];
    if (!item) return;
    this.settle(item, false);
    this.tell(this.t().shown, "no", item);
  };

  /* Pins the name on the map and marks the thing it belongs to. The map keeps
     every name that has been placed, so the blind map fills in as you go. */
  Game.prototype.settle = function (item, correct) {
    if (item.__done) return;
    item.__done = true;
    this.done += 1;

    if (item.t.k === "poly") {
      var shape = this.shapeById[item.t.ref];
      if (shape) shape.classList.add("ebm__shape--hit");
    } else if (item.hl) {
      svgEl("path", { d: item.hl, "class": "ebm__hl" }, this.answers);
    } else {
      svgEl("circle", {
        cx: item.t.x, cy: item.t.y, r: Math.min(item.t.r, 16),
        "class": "ebm__ring"
      }, this.answers);
    }

    var x = item.lab[0];
    var y = item.lab[1];
    svgEl("circle", {
      cx: x, cy: y, r: 2.6,
      "class": "ebm__pin" + (correct ? "" : " ebm__pin--shown")
    }, this.answers);
    var text = svgEl("text", {
      x: x, y: y - 6, "class": "ebm__name", "text-anchor": "middle"
    }, this.answers);
    text.textContent = this.name(item);

    var chip = this.chips[item.id];
    if (chip) chip.classList.add("ebm__chip--gone");
    this.selected = null;
    this.crossLayer.innerHTML = "";
    this.renderChrome();

    if (this.done === this.round.length) this.finish();
  };

  Game.prototype.clearHighlights = function () {
    var self = this;
    Object.keys(this.shapeById).forEach(function (id) {
      self.shapeById[id].classList.remove("ebm__shape--hit");
    });
    (this.round || []).forEach(function (item) { delete item.__done; });
  };

  Game.prototype.tell = function (message, kind, item) {
    this.say.className = "ebm__say ebm__say--" + kind;
    this.say.textContent = message;
    if (item) {
      var note = this.note(item);
      var line = this.name(item) + (note ? " — " + note : "");
      var span = el("span", "ebm__note", this.say, " " + line);
      span.setAttribute("aria-live", "polite");
    }
  };

  Game.prototype.finish = function () {
    var t = this.t();
    var message = this.firstTry === this.round.length
      ? t.doneAll.replace("%d", this.round.length)
      : t.done.replace("%d", this.firstTry).replace("%d", this.round.length);
    this.say.className = "ebm__say ebm__say--ok";
    this.say.textContent = message;
    this.nextButton.focus();
  };

  // ------------------------------------------------------------------ boot

  function mountAll() {
    var mounts = document.querySelectorAll(".ebm[data-map]");
    if (!mounts.length) return;
    var style = document.createElement("style");
    style.textContent = CSS;
    document.head.appendChild(style);

    Array.prototype.forEach.call(mounts, function (mount) {
      mount.textContent = TEXT[initialLang()].loading;
      // data-map is Europe and is what loads now; any data-map-<id> beside it
      // is offered as a button and fetched only when it is first asked for.
      var urls = { europe: mount.getAttribute("data-map") };
      MAP_IDS.forEach(function (id) {
        var url = mount.getAttribute("data-map-" + id);
        if (url) urls[id] = url;
      });
      fetch(urls.europe)
        .then(function (response) {
          if (!response.ok) throw new Error(response.status);
          return response.json();
        })
        .then(function (data) {
          var game = new Game(mount, data, "europe", urls);
          if (window.__EBM_TEST__) window.__EBM_TEST__.game = game;
        })
        .catch(function () {
          mount.textContent = TEXT[initialLang()].failed;
        });
    });
  }

  // Test hook, inert on the live page. tools/map_proof.html sets
  // window.__EBM_TEST__ before this file loads and then builds a game from
  // its own copy of the data, which lets every target be checked against
  // isPointInFill -- the one part of the hit test that only exists in a
  // browser.
  if (window.__EBM_TEST__) {
    window.__EBM_TEST__ = { Game: Game, game: null, css: CSS,
                            text: TEXT, langs: LANGS };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountAll);
  } else {
    mountAll();
  }
}());
