/* Augenoptik — what a correcting lens does to the light, seen from the side.
 *
 * Built for the chair in an optician's shop. The customer has just been told a
 * number. This shows what the number means: where the light lands now, where
 * it should land, and what the difference looks like from inside.
 *
 * Mounted on <div class="eopt"></div>. Nothing is loaded from the network, and
 * nothing leaves the browser.
 *
 * THE MODEL is a reduced eye: one refracting plane at the cornea with power
 * Pe, a retina at axial length L, and interior index n = 1.336. The anatomy in
 * the drawing — cornea, iris, crystalline lens — is anatomy; all the
 * refraction happens at the one plane, the way a schoolbook reduced eye works.
 * Lengths are millimetres, powers are diopters, and the view maps millimetres
 * to CSS pixels at draw time.
 *
 * Rays are traced paraxially as (height, slope) pairs through the correcting
 * lens, across the vertex distance, through the cornea and down to the retina.
 * The blur circle is therefore not asserted anywhere: it is the spread of the
 * drawn rays where they arrive. tools/eye_optics_proof.js checks that spread
 * against the vergence arithmetic, which is a second, independent route to the
 * same number.
 *
 * TWO MODES. Beratung names the diopters. Kindermodus hides them, asks for a
 * sharp picture and gives a star for it. No timer, no score, no comparison.
 *
 * Four languages: German, English, Spanish, French.
 */
(function () {
  "use strict";

  var LANGS = ["de", "en", "es", "fr"];
  var LANG_KEY = "lang";                  // shared with the other applets
  var STAR_KEY = "eopt.stars.v1";
  var GRAB_PX = 22;

  var N_EYE = 1.336;                      // aqueous and vitreous together
  var L_EMM = 24;                         // the axial length we call normal, mm
  var P_EYE = N_EYE / (L_EMM / 1000);     // 55.67 dpt: emmetropic at L_EMM
  var VERTEX = 12;                        // back vertex distance of spectacles, mm
  var PUPIL = 4;                          // mm, a resting pupil in shop light
  var FOV = 2.2 * Math.PI / 180;          // what the face-on card spans, radians
  /* A residual of one quarter diopter is the finest step a lens is ground in,
     so that is where "sharp" sits. With a 4 mm pupil the blur circle subtends
     pupil * residual / n = 3.0 mrad per diopter, which puts a quarter diopter
     at 0.75 mrad, a little under three arcminutes. */
  var SHARP_RAD = 0.00088;

  var CORNEA_X = 42;                      // where the refracting plane sits, mm
  var SPAN = 76;

  // ------------------------------------------------------------------ text

  var TEXT = {
    de: {
      name: "Augenoptik",
      mode: "Ansicht",
      modes: { advice: "Beratung", kids: "Kindermodus" },
      eye: "Das Auge",
      corr: "Die Korrektur",
      look: "Blick auf",
      help: "Zieh den dicken Punkt am Brillenglas oder nimm die Regler. "
        + "Alles bleibt in diesem Browser.",
      w: {
        cornea: "Hornhaut", retina: "Netzhaut", lensEye: "Augenlinse",
        glasses: "Brille", contacts: "Kontaktlinse", bare: "ohne Korrektur",
        sharp: "scharf", blurred: "unscharf", front: "vor der Netzhaut",
        behind: "hinter der Netzhaut", onRet: "auf der Netzhaut",
        far: "in die Ferne", near: "auf die Nähe", sun: "Sonne",
        card: "So sieht es aus", dpt: "dpt", blurAng: "Unschärfe",
        need: "nötig", have: "eingestellt", 
        resid: "Restfehler", accUsed: "Akkommodation",
        axis: "Achse", stars: "Sterne", again: "Noch eine Runde",
        got: "Scharf! Du hast es.", tryIt: "Dreh am Regler, bis das Bild "
          + "scharf ist."
      },
      def: {
        myopia: {
          name: "Kurzsichtig",
          head: "Das Auge ist ein wenig zu lang.",
          lead: "Bei Kurzsichtigkeit bündelt das Auge das Licht schon vor der "
            + "Netzhaut. In der Ferne kommt deshalb kein scharfes Bild an, in "
            + "der Nähe schon. Ein Zerstreuungsglas, also ein Minusglas, "
            + "schiebt den Brennpunkt nach hinten auf die Netzhaut."
        },
        hyperopia: {
          name: "Weitsichtig",
          head: "Das Auge ist ein wenig zu kurz.",
          lead: "Bei Weitsichtigkeit liegt der Brennpunkt hinter der "
            + "Netzhaut. Ein junges Auge gleicht das oft selbst aus, indem es "
            + "die Augenlinse anspannt, und wird davon müde. Ein Sammelglas, "
            + "also ein Plusglas, nimmt ihm diese Arbeit ab."
        },
        presbyopia: {
          name: "Alterssichtig",
          head: "Die Augenlinse wird mit den Jahren steifer.",
          lead: "Die Augenlinse stellt sich auf die Nähe ein, indem sie sich "
            + "wölbt. Mit den Jahren gelingt ihr das immer weniger. In die "
            + "Ferne bleibt alles scharf, nur das Nahe nicht mehr. Dafür ist "
            + "die Nahwirkung im Glas da, der Nahzusatz."
        },
        astig: {
          name: "Hornhautverkrümmung",
          head: "Die Hornhaut ist nicht rund, sondern oval.",
          lead: "Dann bricht das Auge in der einen Richtung stärker als in "
            + "der anderen, und es gibt gar keine Ebene mehr, in der alles "
            + "zugleich scharf ist. Das Bild verschmiert in eine Richtung. "
            + "Ein Zylinderglas gleicht genau diese eine Richtung aus."
        }
      },
      ctl: {
        defect: "Was das Auge hat", L: "Augenlänge", age: "Alter",
        cyl: "Verkrümmung", axis: "Achse der Verkrümmung",
        dist: "Entfernung des Betrachteten", kind: "Korrektur",
        power: "Stärke", cylPower: "Zylinder"
      },
      kids: {
        head: "Mach das Bild scharf.",
        lead: "Vor dem Auge steht ein Glas. Dreh am Regler, bis die "
          + "Buchstaben rechts scharf sind. Für jedes scharfe Bild gibt es "
          + "einen Stern. Die Sterne bleiben hier, sie gehen nirgendwo hin."
      },
      vert: "Hornhautscheitelabstand"
    },

    en: {
      name: "Eye optics",
      mode: "View",
      modes: { advice: "Consultation", kids: "Children" },
      eye: "The eye",
      corr: "The correction",
      look: "Looking",
      help: "Drag the fat dot on the lens, or use the sliders. Everything "
        + "stays in this browser.",
      w: {
        cornea: "cornea", retina: "retina", lensEye: "eye lens",
        glasses: "spectacles", contacts: "contact lens",
        bare: "no correction", sharp: "sharp", blurred: "blurred",
        front: "in front of the retina", behind: "behind the retina",
        onRet: "on the retina", far: "into the distance", near: "up close",
        sun: "sun", card: "what it looks like", dpt: "D", blurAng: "blur",
        need: "needed", have: "set", 
        resid: "residual error", accUsed: "accommodation", axis: "axis",
        stars: "stars", again: "another round", got: "Sharp! You have it.",
        tryIt: "Turn the slider until the picture is sharp."
      },
      def: {
        myopia: {
          name: "Short-sighted",
          head: "The eye is a little too long.",
          lead: "A short-sighted eye brings light to a focus before the "
            + "retina. Distance is never sharp, close up is. A diverging "
            + "lens, a minus lens, pushes the focus back onto the retina."
        },
        hyperopia: {
          name: "Long-sighted",
          head: "The eye is a little too short.",
          lead: "In a long-sighted eye the focus falls behind the retina. A "
            + "young eye often makes up for it by tensing its own lens, and "
            + "tires from doing so. A converging lens, a plus lens, takes "
            + "that work away."
        },
        presbyopia: {
          name: "Ageing focus",
          head: "The eye lens stiffens over the years.",
          lead: "The eye lens focuses up close by bulging. Over the years it "
            + "manages less and less of that. The distance stays sharp and "
            + "only near work does not. That is what the near addition in a "
            + "lens is for."
        },
        astig: {
          name: "Astigmatism",
          head: "The cornea is oval rather than round.",
          lead: "The eye then refracts more strongly in one direction than "
            + "the other, and no plane exists in which everything is sharp "
            + "at once. The picture smears along one direction. A cylinder "
            + "corrects exactly that one direction."
        }
      },
      ctl: {
        defect: "What the eye has", L: "Length of the eye", age: "Age",
        cyl: "Astigmatism", axis: "Axis of the astigmatism",
        dist: "Distance of what is looked at", kind: "Correction",
        power: "Power", cylPower: "Cylinder"
      },
      kids: {
        head: "Make the picture sharp.",
        lead: "There is a lens in front of the eye. Turn the slider until "
          + "the letters on the right are sharp. Every sharp picture earns a "
          + "star. The stars stay here and go nowhere."
      },
      vert: "back vertex distance"
    },

    es: {
      name: "Óptica del ojo",
      mode: "Vista",
      modes: { advice: "Consulta", kids: "Niños" },
      eye: "El ojo",
      corr: "La corrección",
      look: "Mirando",
      help: "Arrastra el punto grueso de la lente o usa los deslizadores. "
        + "Todo se queda en este navegador.",
      w: {
        cornea: "córnea", retina: "retina", lensEye: "cristalino",
        glasses: "gafas", contacts: "lente de contacto",
        bare: "sin corrección", sharp: "nítido", blurred: "borroso",
        front: "delante de la retina", behind: "detrás de la retina",
        onRet: "en la retina", far: "a lo lejos", near: "de cerca",
        sun: "sol", card: "así se ve", dpt: "dpt", blurAng: "borrosidad",
        need: "necesario", have: "puesto", 
        resid: "error restante", accUsed: "acomodación", axis: "eje",
        stars: "estrellas", again: "otra ronda", got: "¡Nítido! Lo tienes.",
        tryIt: "Gira el deslizador hasta que la imagen sea nítida."
      },
      def: {
        myopia: {
          name: "Miope",
          head: "El ojo es un poco demasiado largo.",
          lead: "Un ojo miope junta la luz antes de la retina. De lejos "
            + "nunca llega una imagen nítida, de cerca sí. Una lente "
            + "divergente, una lente negativa, empuja el foco hacia atrás "
            + "hasta la retina."
        },
        hyperopia: {
          name: "Hipermétrope",
          head: "El ojo es un poco demasiado corto.",
          lead: "En un ojo hipermétrope el foco cae detrás de la retina. Un "
            + "ojo joven lo compensa a menudo tensando su propio cristalino, "
            + "y se cansa de hacerlo. Una lente convergente, una lente "
            + "positiva, le quita ese trabajo."
        },
        presbyopia: {
          name: "Présbita",
          head: "El cristalino se vuelve rígido con los años.",
          lead: "El cristalino enfoca de cerca abombándose. Con los años lo "
            + "consigue cada vez menos. De lejos todo sigue nítido, sólo lo "
            + "cercano deja de serlo. Para eso está la adición de cerca."
        },
        astig: {
          name: "Astigmatismo",
          head: "La córnea es ovalada en vez de redonda.",
          lead: "El ojo refracta entonces más en una dirección que en la "
            + "otra, y ya no existe ningún plano donde todo sea nítido a la "
            + "vez. La imagen se estira en una dirección. Un cilindro "
            + "corrige exactamente esa dirección."
        }
      },
      ctl: {
        defect: "Lo que tiene el ojo", L: "Longitud del ojo", age: "Edad",
        cyl: "Astigmatismo", axis: "Eje del astigmatismo",
        dist: "Distancia de lo mirado", kind: "Corrección",
        power: "Potencia", cylPower: "Cilindro"
      },
      kids: {
        head: "Haz que la imagen sea nítida.",
        lead: "Delante del ojo hay una lente. Gira el deslizador hasta que "
          + "las letras de la derecha sean nítidas. Cada imagen nítida gana "
          + "una estrella. Las estrellas se quedan aquí."
      },
      vert: "distancia al vértice"
    },

    fr: {
      name: "Optique de l'œil",
      mode: "Vue",
      modes: { advice: "Consultation", kids: "Enfants" },
      eye: "L'œil",
      corr: "La correction",
      look: "Regard",
      help: "Tire le gros point sur le verre ou utilise les curseurs. Tout "
        + "reste dans ce navigateur.",
      w: {
        cornea: "cornée", retina: "rétine", lensEye: "cristallin",
        glasses: "lunettes", contacts: "lentille de contact",
        bare: "sans correction", sharp: "net", blurred: "flou",
        front: "devant la rétine", behind: "derrière la rétine",
        onRet: "sur la rétine", far: "au loin", near: "de près",
        sun: "soleil", card: "voilà ce qu'on voit", dpt: "dpt",
        blurAng: "flou", need: "nécessaire", have: "réglé",
         resid: "erreur restante",
        accUsed: "accommodation", axis: "axe", stars: "étoiles",
        again: "encore un tour", got: "Net ! Tu y es.",
        tryIt: "Tourne le curseur jusqu'à ce que l'image soit nette."
      },
      def: {
        myopia: {
          name: "Myope",
          head: "L'œil est un peu trop long.",
          lead: "Un œil myope rassemble la lumière avant la rétine. De loin "
            + "aucune image nette n'arrive, de près si. Un verre divergent, "
            + "un verre négatif, repousse le foyer sur la rétine."
        },
        hyperopia: {
          name: "Hypermétrope",
          head: "L'œil est un peu trop court.",
          lead: "Dans un œil hypermétrope le foyer tombe derrière la rétine. "
            + "Un œil jeune compense souvent en tendant son propre "
            + "cristallin, et s'en fatigue. Un verre convergent, un verre "
            + "positif, lui enlève ce travail."
        },
        presbyopia: {
          name: "Presbyte",
          head: "Le cristallin se raidit avec les années.",
          lead: "Le cristallin fait le point de près en se bombant. Avec les "
            + "années il y arrive de moins en moins. Le loin reste net, seul "
            + "le près ne l'est plus. C'est à cela que sert l'addition de "
            + "près."
        },
        astig: {
          name: "Astigmatisme",
          head: "La cornée est ovale plutôt que ronde.",
          lead: "L'œil réfracte alors plus dans une direction que dans "
            + "l'autre, et il n'existe plus aucun plan où tout est net en "
            + "même temps. L'image s'étire dans une direction. Un cylindre "
            + "corrige exactement cette direction."
        }
      },
      ctl: {
        defect: "Ce qu'a l'œil", L: "Longueur de l'œil", age: "Âge",
        cyl: "Astigmatisme", axis: "Axe de l'astigmatisme",
        dist: "Distance de ce qu'on regarde", kind: "Correction",
        power: "Puissance", cylPower: "Cylindre"
      },
      kids: {
        head: "Rends l'image nette.",
        lead: "Devant l'œil il y a un verre. Tourne le curseur jusqu'à ce "
          + "que les lettres de droite soient nettes. Chaque image nette "
          + "gagne une étoile. Les étoiles restent ici."
      },
      vert: "distance au sommet"
    }
  };

  // ------------------------------------------------------------------- css

  var CSS = [
    ".eopt{border:1px solid var(--rule,#e2ded3);border-radius:12px;",
    "padding:1rem 1.1rem 1.2rem;margin:1.6rem 0;background:var(--card,#fdfcf8)}",
    ".eopt__top{display:flex;flex-wrap:wrap;gap:0.5rem;align-items:center;",
    "justify-content:space-between;margin:0 0 0.7rem}",
    ".eopt__modes,.eopt__langs{display:flex;gap:0.3rem;flex-wrap:wrap}",
    ".eopt__btn{font:inherit;font-size:0.84em;border:1px solid var(--rule,#ddd);",
    "background:transparent;border-radius:999px;padding:0.22rem 0.7rem;",
    "cursor:pointer;color:var(--ink-soft,#444)}",
    ".eopt__btn[aria-pressed=true]{border-color:var(--accent,#b4620e);",
    "color:var(--accent,#b4620e);font-weight:600;background:#fdf3e7}",
    ".eopt__head{font-weight:700;margin:0.2rem 0 0.3rem}",
    ".eopt__lead{margin:0 0 0.8rem;font-size:0.95em;color:var(--ink-soft,#444)}",
    ".eopt__stage{display:block;width:100%;height:auto;",
    "background:#fbfaf6;border:1px solid var(--rule,#e8e4da);border-radius:9px}",
    ".eopt__axis{stroke:#9aa5b1;stroke-width:1;stroke-dasharray:6 5}",
    ".eopt__ray{stroke:#e09b2d;stroke-width:1.9;fill:none;stroke-linecap:round}",
    ".eopt__ray--in{stroke:#eab464;stroke-width:1.5}",
    ".eopt__globe{fill:#eaf3f7;stroke:#6f93a6;stroke-width:1.6}",
    ".eopt__retina{stroke:#b4620e;stroke-width:3.4;fill:none;stroke-linecap:round}",
    ".eopt__cornea{stroke:#6f93a6;stroke-width:2.6;fill:#dcecf3;fill-opacity:0.8}",
    ".eopt__iris{stroke:#44525f;stroke-width:3.4;stroke-linecap:round}",
    ".eopt__eyelens{fill:#cfe6f0;fill-opacity:0.85;stroke:#4e86a3;stroke-width:1.3}",
    ".eopt__spec{fill:#bfe0ef;fill-opacity:0.6;stroke:#3b7ea1;stroke-width:1.8}",
    ".eopt__blur{stroke:#c0392b;stroke-width:2.4;stroke-linecap:round}",
    ".eopt__focus{fill:#1e8e3e}",
    ".eopt__sun{fill:#f6d58b;stroke:#d4761a;stroke-width:1.8}",
    ".eopt__sunray{stroke:#e09b2d;stroke-width:1.5;stroke-dasharray:6 4;opacity:0.8;stroke-linecap:round}",
    ".eopt__object{stroke:#2d3b48;stroke-width:2.6;fill:none;stroke-linecap:round;stroke-linejoin:round}",
    ".eopt__break{stroke:#9aa5b1;stroke-width:1.6}",
    ".eopt__card{fill:#fffefb;stroke:#b9b2a2;stroke-width:1.4}",
    ".eopt__panelrule{stroke:#d8d2c4;stroke-width:1;stroke-dasharray:3 5}",
    ".eopt__letter{fill:#23303b;font-family:var(--font-body,system-ui),sans-serif;",
    "font-weight:700;text-anchor:middle}",
    ".eopt__grab{fill:#b4620e;stroke:#fff;stroke-width:2;cursor:grab}",
    ".eopt__grab:hover{fill:#8f4c09}",
    ".eopt__label{font-family:var(--font-body,system-ui),sans-serif;",
    "font-size:12px;fill:#44525f;paint-order:stroke;stroke:#fbfaf6;",
    "stroke-width:3;stroke-linejoin:round}",
    ".eopt__label--small{font-size:10.5px;fill:#6b7883}",
    ".eopt__out{display:flex;flex-wrap:wrap;gap:0.3rem 0.5rem;margin:0.7rem 0 0}",
    ".eopt__chip{font-size:0.82em;border:1px solid var(--rule,#ddd);",
    "border-radius:7px;padding:0.18rem 0.5rem;color:var(--ink-soft,#444);",
    "white-space:nowrap}",
    ".eopt__chip--good{border-color:#1e8e3e;color:#1e8e3e;font-weight:600}",
    ".eopt__chip--warn{border-color:#c0392b;color:#c0392b}",
    ".eopt__group{margin:0.9rem 0 0}",
    ".eopt__gtitle{font-size:0.76em;letter-spacing:0.05em;text-transform:uppercase;",
    "color:var(--muted,#888);margin:0 0 0.3rem}",
    ".eopt__ctls{display:grid;grid-template-columns:repeat(auto-fit,minmax(13rem,1fr));",
    "gap:0.5rem 1.1rem}",
    ".eopt__ctl{display:grid;gap:0.1rem}",
    ".eopt__clabel{font-size:0.78em;color:var(--muted,#666)}",
    ".eopt__range{width:100%;accent-color:var(--accent,#b4620e)}",
    ".eopt__toggles{display:flex;flex-wrap:wrap;gap:0.3rem;align-items:center}",
    ".eopt__say{margin:0.8rem 0 0;min-height:1.6em;font-size:0.98em}",
    ".eopt__say--ok{color:#1e8e3e;font-weight:600}",
    ".eopt__stars{font-size:1.5em;letter-spacing:0.12em;color:#e0a32d;",
    "margin:0.5rem 0 0;min-height:1.3em}",
    ".eopt__foot{display:flex;flex-wrap:wrap;gap:0.5rem;align-items:center;",
    "margin:0.9rem 0 0}",
    ".eopt__help{margin:0.7rem 0 0;font-size:0.8em;color:var(--muted,#666)}",
    "@media (max-width:30rem){.eopt{padding:0.8rem}.eopt__lead{font-size:0.9em}}"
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
    var key;
    for (key in attrs) {
      if (Object.prototype.hasOwnProperty.call(attrs, key)) {
        node.setAttribute(key, String(attrs[key]));
      }
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  function clamp(value, lo, hi) {
    return value < lo ? lo : (value > hi ? hi : value);
  }

  function round1(x) { return Math.round(x * 10) / 10; }
  function round2(x) { return Math.round(x * 100) / 100; }

  /* Diopters are quoted in quarter steps, because that is how they are ground
     and how a customer sees them written on the box. */
  function quarter(x) { return Math.round(x * 4) / 4; }

  function signed(x) {
    var v = quarter(x);
    return (v > 0 ? "+" : (v < 0 ? "−" : "")) + Math.abs(v).toFixed(2);
  }

  function readStars() {
    try {
      var raw = window.localStorage.getItem(STAR_KEY);
      var n = raw ? parseInt(raw, 10) : 0;
      return isFinite(n) && n > 0 ? n : 0;
    } catch (err) { return 0; }
  }

  function writeStars(n) {
    try { window.localStorage.setItem(STAR_KEY, String(n)); } catch (err) {}
  }

  function initialLang() {
    var stored = null;
    try { stored = window.localStorage.getItem(LANG_KEY); } catch (err) {}
    if (stored && LANGS.indexOf(stored) >= 0) return stored;
    var nav = (navigator.language || "de").slice(0, 2).toLowerCase();
    return LANGS.indexOf(nav) >= 0 ? nav : "de";
  }

  // ------------------------------------------------------------- the model

  /* Accommodation amplitude by age, Duane's curve flattened to a straight
     line. It is a population average and nobody's own eye, which is why the
     readout calls it an estimate. */
  function amplitude(age) {
    return clamp(15 - 0.25 * age, 0.4, 14);
  }

  function startState() {
    return {
      mode: "advice",
      defect: "myopia",
      L: 25.5,                 // axial length, mm
      age: 30,
      cyl: 1.5,                // corneal astigmatism, dpt
      axis: 90,                // degrees
      dist: 6,                 // metres to what is being looked at
      // Opens on the bare eye: the first picture should be the problem, not
      // a lens sitting in the frame doing nothing.
      kind: "none",             // none | glasses | contacts
      relax: false,            // true: the eye does not accommodate at all
      power: 0,                // sphere of the correction, dpt
      cylPower: 0,             // cylinder of the correction, dpt
      round: 1                 // which children's round we are on
    };
  }

  function clampState(s) {
    s.L = clamp(s.L, 20.5, 28);
    s.age = clamp(s.age, 6, 85);
    s.cyl = clamp(s.cyl, 0, 4);
    s.axis = clamp(s.axis, 0, 180);
    s.dist = clamp(s.dist, 0.25, 6);
    s.power = clamp(s.power, -12, 12);
    s.cylPower = clamp(s.cylPower, -4, 0);
  }

  /* Paraxial transfer of one ray, written out rather than hidden in a matrix,
     because every line here is a step a reader can check.
     y is in millimetres, u is a slope, F is in diopters. */
  function refract(y, u, F, nFrom, nTo) {
    return (nFrom * u - y * F / 1000) / nTo;
  }

  function vertexTo(F, d) {
    // the same power referred to a plane d millimetres nearer the eye
    return F / (1 - (d / 1000) * F);
  }

  /* One meridian of the eye, solved end to end. Everything the drawing and the
     readout need comes out of here, and nothing in here touches the DOM. */
  function meridian(s, eyePower) {
    var specPlane = s.kind === "glasses" ? VERTEX : 0;   // mm before the cornea
    var F = s.kind === "none" ? 0 : s.power;
    var Fcyl = s.kind === "none" ? 0 : s.cylPower;
    var power = F + (eyePower.cylShare || 0) * Fcyl;
    var Pe = eyePower.P;

    // vergence arriving at the correcting lens, from an object s.dist away
    var uObj = s.dist * 1000 - specPlane;                 // mm
    var V1 = -1000 / uObj;                                // dpt, diverging
    var V2 = V1 + power;
    var V3 = specPlane > 0 ? vertexTo(V2, specPlane) : V2;

    // The eye accommodates towards the retina, as far as it still can.
    //
    // s.relax switches that off. A young eye accommodates straight through a
    // minus lens that is too strong, so "which lens makes it sharp" has every
    // answer from the right one down to the end of the slider. A real
    // refraction meets this by fogging the eye first; the children's rounds
    // meet it by handing over an eye that is already relaxed, which is the
    // same state and needs no explaining to a child.
    var want = N_EYE / (s.L / 1000) - (V3 + Pe);
    var acc = clamp(want, 0, s.relax ? 0 : amplitude(s.age));
    var V4 = V3 + Pe + acc;
    var b = V4 > 0 ? N_EYE / V4 * 1000 : Infinity;        // mm behind the cornea

    // residual defocus referred to the retina, the number an optometrist says
    var resid = N_EYE / (s.L / 1000) - V4;

    // the blur circle is the spread of the bundle where the retina cuts it
    var blur = PUPIL * Math.abs(1 - s.L / b);   // b = Infinity gives PUPIL
    var alpha = blur / s.L;                               // radians

    return { Pe: Pe, power: power, V1: V1, V3: V3, acc: acc, accWant: want,
             V4: V4, b: b, resid: resid, blur: Math.abs(blur), alpha:
             Math.abs(alpha) };
  }

  /* Where the eye's two meridians sit. Astigmatism is the only case with two,
     and the side view can honestly draw one of them at a time: a single cut
     through a scene has one meridian in it and no second one to show. */
  function meridians(s) {
    var base = P_EYE;
    if (s.defect === "astig") {
      return [{ P: base, cylShare: 0 }, { P: base + s.cyl, cylShare: 1 }];
    }
    return [{ P: base, cylShare: 0 }];
  }

  function solve(s) {
    var ms = meridians(s).map(function (m) { return meridian(s, m); });
    var a = ms[0];
    var b = ms[1] || ms[0];
    var worst = a.alpha >= b.alpha ? a : b;

    // what the correction would have to be, with the eye left alone
    var ocular = N_EYE / (s.L / 1000) - P_EYE;            // error at the cornea
    var needContact = ocular;
    var needSpec = vertexTo(ocular, -VERTEX);
    var needCyl = s.defect === "astig" ? -s.cyl : 0;

    // the near addition: what is missing once the distance is corrected
    var nearNeed = 1000 / (s.dist * 1000) - amplitude(s.age);
    // The blur angle in arcminutes and the residual in diopters are what this
    // model computes. A visual acuity is deliberately not reported: a
    // geometric blur circle overstates the loss badly near focus, where the
    // eye's own aberrations and the brain decide the answer, and a number
    // quoted next to a real refraction has to be better than that.
    var mar = worst.alpha * 180 / Math.PI * 60;           // minutes of arc
    return {
      ms: ms, a: a, b: b, worst: worst,
      ocular: ocular, needContact: needContact, needSpec: needSpec,
      needCyl: needCyl, nearAdd: Math.max(0, nearNeed),
      sharp: worst.alpha <= SHARP_RAD, mar: mar,
      where: Math.abs(a.resid) < 0.12 ? "onRet"
        : (a.b < s.L ? "front" : "behind"),
      amp: s.relax ? 0 : amplitude(s.age)
    };
  }

  /* Trace the rays the picture draws. Returns, per ray, the four points it
     passes through, so the view does no optics of its own. */
  function trace(s, eyePower) {
    var specPlane = s.kind === "glasses" ? VERTEX : 0;
    var F = s.kind === "none" ? 0 : s.power;
    var Fcyl = s.kind === "none" ? 0 : s.cylPower;
    var power = F + (eyePower.cylShare || 0) * Fcyl;
    var m = meridian(s, eyePower);
    var xSpec = CORNEA_X - specPlane;
    var uObj = s.dist * 1000 - specPlane;      // object to spectacle plane, mm
    var out = [];
    var i;
    for (i = -2; i <= 2; i += 1) {
      // Each ray is named by the height h at which it crosses the pupil, so
      // every drawn ray is one the eye actually admits and their spread at
      // the retina IS the blur circle, not an artefact of where rays started.
      //
      // Working back to the spectacle plane needs one line of algebra, because
      // the height there decides how hard the lens bends it:
      //   uAfter = ySpec * (1 / uObj - power / 1000)
      //   h      = ySpec + uAfter * specPlane
      // which solves for ySpec in closed form.
      var h = (PUPIL / 2) * (i / 2);
      var bend = 1 / uObj - power / 1000;
      var ySpec = h / (1 + specPlane * bend);
      var uIn = ySpec / uObj;
      var uAfter = refract(ySpec, uIn, power, 1, 1);
      var uEye = refract(h, uAfter, m.Pe + m.acc, 1, N_EYE);
      out.push({ h: h, ySpec: ySpec, xSpec: xSpec, yCorn: h,
                 uIn: uIn, uAfter: uAfter, uEye: uEye,
                 yRet: h + uEye * s.L });
    }
    return out;
  }

  // -------------------------------------------------------------- the view

  var UID = 0;

  function Eye(mount) {
    this.mount = mount;
    this.lang = initialLang();
    this.s = startState();
    this.stars = readStars();
    this.uid = (UID += 1);
    this.nDef = 0;
    this.defs = null;
    this.inputs = {};
    this.drag = null;
    this.W = 0;
    this.H = 0;
    this.sc = 1;
    this.panelW = 0;
    this.hit = false;
    this.build();
    this.show();
  }

  Eye.prototype.t = function () { return TEXT[this.lang]; };

  Eye.prototype.build = function () {
    var self = this;
    var t = this.t();
    this.mount.classList.add("eopt");
    this.mount.innerHTML = "";

    var top = el("div", "eopt__top", this.mount);
    var modes = el("div", "eopt__modes", top);
    this.modeButtons = {};
    ["advice", "kids"].forEach(function (id) {
      var b = el("button", "eopt__btn", modes, t.modes[id]);
      b.type = "button";
      b.addEventListener("click", function () {
        self.s.mode = id;
        self.s.relax = id === "kids";
        self.hit = false;
        self.show();
      });
      self.modeButtons[id] = b;
    });

    var langs = el("div", "eopt__langs", top);
    this.langButtons = {};
    LANGS.forEach(function (code) {
      var b = el("button", "eopt__btn", langs, code.toUpperCase());
      b.type = "button";
      b.addEventListener("click", function () {
        self.lang = code;
        try { window.localStorage.setItem(LANG_KEY, code); } catch (err) {}
        self.show();
      });
      self.langButtons[code] = b;
    });

    this.head = el("p", "eopt__head", this.mount);
    this.lead = el("p", "eopt__lead", this.mount);

    this.stage = svgEl("svg", { "class": "eopt__stage", role: "img" });
    this.mount.appendChild(this.stage);

    this.outRow = el("div", "eopt__out", this.mount);
    this.groups = el("div", "", this.mount);
    this.say = el("p", "eopt__say", this.mount);
    this.starRow = el("p", "eopt__stars", this.mount);

    var foot = el("div", "eopt__foot", this.mount);
    this.againButton = el("button", "eopt__btn", foot, t.w.again);
    this.againButton.type = "button";
    this.againButton.addEventListener("click", function () {
      self.newRound();
    });

    this.help = el("p", "eopt__help", this.mount);
    this.bindPointer();

    if (window.addEventListener) {
      window.addEventListener("resize", function () { self.relayout(); });
    }
  };

  Eye.prototype.show = function () {
    var self = this;
    var t = this.t();
    var kids = this.s.mode === "kids";
    ["advice", "kids"].forEach(function (id) {
      self.modeButtons[id].textContent = t.modes[id];
      self.modeButtons[id].setAttribute("aria-pressed", self.s.mode === id);
    });
    LANGS.forEach(function (code) {
      self.langButtons[code].setAttribute("aria-pressed", code === self.lang);
    });
    this.head.textContent = kids ? t.kids.head : t.def[this.s.defect].head;
    this.lead.textContent = kids ? t.kids.lead : t.def[this.s.defect].lead;
    this.help.textContent = t.help;
    this.againButton.textContent = t.w.again;
    this.againButton.style.display = kids ? "" : "none";
    this.starRow.style.display = kids ? "" : "none";
    this.outRow.style.display = kids ? "none" : "";
    this.stage.setAttribute("aria-label", t.name);
    this.buildControls();
    this.layout();
    this.refresh();
  };

  Eye.prototype.ctlList = function () {
    var s = this.s;
    if (s.mode === "kids") {
      return [{ group: "corr", items: [
        { key: "power", kind: "range", min: -8, max: 8, step: 0.25 }
      ] }];
    }
    var eye = [{ key: "defect", kind: "toggle",
                 opts: ["myopia", "hyperopia", "presbyopia", "astig"] }];
    if (s.defect === "presbyopia") {
      eye.push({ key: "age", kind: "range", min: 6, max: 85, step: 1 });
    } else if (s.defect === "astig") {
      eye.push({ key: "cyl", kind: "range", min: 0, max: 4, step: 0.25 });
      eye.push({ key: "axis", kind: "range", min: 0, max: 180, step: 5 });
    } else {
      eye.push({ key: "L", kind: "range", min: 20.5, max: 28, step: 0.1 });
      eye.push({ key: "age", kind: "range", min: 6, max: 85, step: 1 });
    }
    var corr = [
      { key: "kind", kind: "toggle", opts: ["none", "glasses", "contacts"] },
      { key: "power", kind: "range", min: -12, max: 12, step: 0.25 }
    ];
    if (s.defect === "astig") {
      corr.push({ key: "cylPower", kind: "range", min: -4, max: 0, step: 0.25 });
    }
    return [
      { group: "eye", items: eye },
      { group: "corr", items: corr },
      { group: "look", items: [
        { key: "dist", kind: "range", min: 0.25, max: 6, step: 0.05 }
      ] }
    ];
  };

  Eye.prototype.buildControls = function () {
    var self = this;
    var t = this.t();
    this.groups.innerHTML = "";
    this.inputs = {};
    this.ctlList().forEach(function (block) {
      var wrap = el("div", "eopt__group", self.groups);
      el("p", "eopt__gtitle", wrap, t[block.group]);
      var grid = el("div", "eopt__ctls", wrap);
      block.items.forEach(function (ctl) {
        var cell = el("div", "eopt__ctl", grid);
        el("span", "eopt__clabel", cell, t.ctl[ctl.key] || "");
        if (ctl.kind === "range") {
          var input = el("input", "eopt__range", cell);
          input.type = "range";
          input.min = String(ctl.min);
          input.max = String(ctl.max);
          input.step = String(ctl.step);
          input.value = String(self.s[ctl.key]);
          input.addEventListener("input", function () {
            self.s[ctl.key] = parseFloat(input.value);
            self.refresh();
          });
          self.inputs[ctl.key] = input;
        } else {
          var row = el("div", "eopt__toggles", cell);
          ctl.opts.forEach(function (opt) {
            var label = ctl.key === "defect" ? t.def[opt].name
              : t.w[opt === "none" ? "bare" : opt];
            var b = el("button", "eopt__btn", row, label);
            b.type = "button";
            b.setAttribute("aria-pressed", self.s[ctl.key] === opt);
            b.addEventListener("click", function () {
              self.s[ctl.key] = opt;
              if (ctl.key === "defect") self.presetFor(opt);
              self.show();
            });
          });
        }
      });
    });
  };

  /* Each defect arrives with an eye that actually has it, so the picture is
     never a flat line waiting for the reader to find the interesting part. */
  Eye.prototype.presetFor = function (defect) {
    var s = this.s;
    s.power = 0;
    s.cylPower = 0;
    s.cyl = defect === "astig" ? 1.5 : 0;
    if (defect === "myopia") { s.L = 25.5; s.age = 25; s.dist = 6; }
    if (defect === "hyperopia") { s.L = 22.6; s.age = 45; s.dist = 6; }
    if (defect === "presbyopia") { s.L = L_EMM; s.age = 58; s.dist = 0.4; }
    if (defect === "astig") { s.L = L_EMM; s.age = 30; s.dist = 6; s.axis = 90; }
  };

  Eye.prototype.newRound = function () {
    var s = this.s;
    var pick = Math.random();
    s.round += 1;
    s.kind = "glasses";
    s.power = 0;
    s.cylPower = 0;
    s.cyl = 0;
    s.age = 20;
    s.dist = 6;
    // Myopia only, and only at distance. A young hyperopic eye accommodates
    // its own error away, so that round would award a star for touching
    // nothing; accommodation adds plus power and can never rescue a myope
    // looking into the distance.
    s.defect = "myopia";
    s.relax = true;
    // an eye whose error lands on a quarter diopter, so a slider can reach it
    var want = -(0.75 + Math.round(pick * 12) * 0.25);
    s.L = 1000 * N_EYE / (P_EYE + want);
    this.hit = false;
    this.show();
  };

  Eye.prototype.layout = function () {
    var width = this.mount.clientWidth || 640;
    this.W = width;
    this.H = Math.round(clamp(width * 0.5, 230, 400));
    this.panelW = Math.round(clamp(width * 0.27, 110, 210));
    this.sc = (this.W - this.panelW) / SPAN;
    this.stage.setAttribute("viewBox", "0 0 " + this.W + " " + this.H);
    this.stage.setAttribute("width", String(this.W));
    this.stage.setAttribute("height", String(this.H));
  };

  Eye.prototype.relayout = function () {
    var width = this.mount.clientWidth || 640;
    if (!width || Math.abs(width - this.W) < 1) return;
    this.layout();
    this.draw();
  };

  Eye.prototype.X = function (x) { return x * this.sc; };
  Eye.prototype.Y = function (y) { return this.H / 2 - y * this.sc; };
  Eye.prototype.P = function (x, y) {
    return round1(this.X(x)) + "," + round1(this.Y(y));
  };

  Eye.prototype.line = function (cls, x1, y1, x2, y2) {
    return svgEl("line", { "class": cls, x1: round1(this.X(x1)),
                           y1: round1(this.Y(y1)), x2: round1(this.X(x2)),
                           y2: round1(this.Y(y2)) }, this.stage);
  };

  Eye.prototype.path = function (cls, d) {
    return svgEl("path", { "class": cls, d: d }, this.stage);
  };

  Eye.prototype.dot = function (cls, x, y, rPx) {
    return svgEl("circle", { "class": cls, cx: round1(this.X(x)),
                             cy: round1(this.Y(y)), r: rPx }, this.stage);
  };

  Eye.prototype.txt = function (cls, x, y, text, anchor, dx, dy) {
    var node = svgEl("text", { "class": cls, x: round1(this.X(x) + (dx || 0)),
                               y: round1(this.Y(y) + (dy || 0)),
                               "text-anchor": anchor || "middle" }, this.stage);
    node.textContent = text;
    return node;
  };

  Eye.prototype.defsNode = function () {
    if (!this.defs) this.defs = svgEl("defs", {}, this.stage);
    this.nDef += 1;
    return this.defs;
  };

  Eye.prototype.pBlur = function (sdX, sdY) {
    var defs = this.defsNode();
    var id = "eopt-blur-" + this.uid + "-" + this.nDef;
    var f = svgEl("filter", { id: id, x: "-80%", y: "-80%", width: "260%",
                              height: "260%" }, defs);
    svgEl("feGaussianBlur", { stdDeviation: round2(Math.max(0, sdX)) + " "
                              + round2(Math.max(0, sdY)) }, f);
    return id;
  };

  Eye.prototype.sun = function (x, y) {
    var r0 = 10 / this.sc;
    var r1 = 15 / this.sc;
    for (var i = 0; i < 12; i += 1) {
      var a = i * Math.PI / 6;
      this.line("eopt__sunray", x + r0 * Math.cos(a), y + r0 * Math.sin(a),
                x + r1 * Math.cos(a), y + r1 * Math.sin(a));
    }
    return this.dot("eopt__sun", x, y, 8);
  };

  Eye.prototype.refresh = function () {
    clampState(this.s);
    this.d = solve(this.s);
    this.draw();
    this.showOut();
    this.syncInputs();
    this.checkHit();
  };

  Eye.prototype.syncInputs = function () {
    var key;
    for (key in this.inputs) {
      if (Object.prototype.hasOwnProperty.call(this.inputs, key)) {
        this.inputs[key].value = String(this.s[key]);
      }
    }
  };

  Eye.prototype.draw = function () {
    var s = this.s;
    var d = this.d;
    var t = this.t();
    while (this.stage.firstChild) this.stage.removeChild(this.stage.firstChild);
    this.defs = null;
    this.nDef = 0;

    this.line("eopt__axis", 0, 0, SPAN, 0);
    this.drawEye();
    this.drawRays();
    this.drawSpec();
    this.drawScene();

    // the panel, and the rule that separates the two views
    svgEl("line", { "class": "eopt__panelrule", x1: this.W - this.panelW,
                    y1: 6, x2: this.W - this.panelW, y2: this.H - 6 },
          this.stage);
    this.drawCard();
  };

  Eye.prototype.drawEye = function () {
    var s = this.s;
    var t = this.t();
    var r = s.L / 2;
    var cx = CORNEA_X + r;

    // the globe, then the retina as the back of it, then the front parts
    svgEl("circle", { "class": "eopt__globe", cx: round1(this.X(cx)),
                      cy: round1(this.Y(0)), r: round1(this.X(r)) },
          this.stage);
    var rp = round1(this.X(r));
    this.path("eopt__retina", "M" + this.P(cx, r * 0.92)
      + " A" + rp + "," + rp + " 0 0 1 " + this.P(cx, -r * 0.92));
    this.path("eopt__cornea", "M" + this.P(CORNEA_X + 1.6, 5.2)
      + " Q" + this.P(CORNEA_X - 1.9, 0) + " "
      + this.P(CORNEA_X + 1.6, -5.2));
    this.line("eopt__iris", CORNEA_X + 1.4, 5.4, CORNEA_X + 1.4, PUPIL / 2);
    this.line("eopt__iris", CORNEA_X + 1.4, -5.4, CORNEA_X + 1.4, -PUPIL / 2);
    this.path("eopt__eyelens", "M" + this.P(CORNEA_X + 4, 3.6)
      + " Q" + this.P(CORNEA_X + 6.4, 0) + " " + this.P(CORNEA_X + 4, -3.6)
      + " Q" + this.P(CORNEA_X + 1.6, 0) + " " + this.P(CORNEA_X + 4, 3.6)
      + " Z");

    this.txt("eopt__label--small", CORNEA_X, -6.6, t.w.cornea, "middle", 0, 13);
    this.txt("eopt__label--small", CORNEA_X + s.L, 0, t.w.retina, "start", 7, -6);
  };

  Eye.prototype.drawRays = function () {
    var s = this.s;
    var d = this.d;
    var m = meridians(s)[0];
    var rays = trace(s, m);
    var xSpec = s.kind === "glasses" ? CORNEA_X - VERTEX : CORNEA_X;
    var self = this;

    rays.forEach(function (ray) {
      self.line("eopt__ray eopt__ray--in", 0,
                ray.ySpec - ray.uIn * xSpec, xSpec, ray.ySpec);
      if (xSpec < CORNEA_X) {
        self.line("eopt__ray", xSpec, ray.ySpec, CORNEA_X, ray.yCorn);
      }
      self.line("eopt__ray", CORNEA_X, ray.yCorn, CORNEA_X + s.L, ray.yRet);
    });

    // where the bundle actually crosses, and how wide it is at the retina
    if (isFinite(d.a.b) && d.a.b > 0 && d.a.b < s.L * 1.7) {
      this.dot("eopt__focus", CORNEA_X + d.a.b, 0, 3.4);
    }
    var half = d.a.blur / 2;
    if (half > 0.06) {
      this.line("eopt__blur", CORNEA_X + s.L, half, CORNEA_X + s.L, -half);
    }
  };

  Eye.prototype.drawSpec = function () {
    var s = this.s;
    var t = this.t();
    if (s.kind === "none") return;
    var x = s.kind === "glasses" ? CORNEA_X - VERTEX : CORNEA_X + 0.4;
    var h = s.kind === "glasses" ? 11 : 6.2;
    // The waist grows with the power and the rim stays, so a weak minus lens
    // still reads as a minus lens and a strong one reads as a stronger one.
    var bulge = clamp(Math.abs(s.power) * 0.18 + 0.5, 0.6, 2.4);
    var d;
    if (s.power >= 0) {
      d = "M" + this.P(x, h) + " Q" + this.P(x + bulge, 0) + " "
        + this.P(x, -h) + " Q" + this.P(x - bulge, 0) + " "
        + this.P(x, h) + " Z";
    } else {
      var rim = 0.45;
      d = "M" + this.P(x - rim, h) + " Q" + this.P(x + bulge, 0) + " "
        + this.P(x - rim, -h) + " L" + this.P(x + rim, -h)
        + " Q" + this.P(x - bulge, 0) + " " + this.P(x + rim, h) + " Z";
    }
    this.path("eopt__spec", d);
    this.txt("eopt__label--small", x, h,
             t.w[s.kind === "glasses" ? "glasses" : "contacts"],
             "middle", 0, -8);
    this.dot("eopt__grab", x, h + 3.4, 7);
  };

  /* What the eye is looking at, and the sun that lights it.
   *
   * The sun sits north-east of the object and above it, never behind it: a
   * thing lit from behind is a silhouette, and the light this eye receives
   * left a lit object, not a lamp aimed down the axis.
   *
   * The object cannot be drawn to scale. It stands metres away and the eye is
   * 24 mm long, so the axis carries a break where the drawing stops telling
   * the truth about distance, and the distance is written next to it. */
  Eye.prototype.drawScene = function () {
    var s = this.s;
    var t = this.t();
    var ox = 3.5;
    var top = 5.5;
    var sx = 14;
    var sy = 19.5;

    // parallel arrivals from a distant sun, landing along the object
    var dx = ox - sx;
    var dy = -sy;
    var len = Math.hypot(dx, dy);
    dx /= len;
    dy /= len;
    var self = this;
    [0.2, 0.6, 1.0].forEach(function (u) {
      var ty = top * u;
      self.line("eopt__sunray", ox - dx * 11, ty - dy * 11,
                ox - dx * 1.3, ty - dy * 1.3);
    });
    this.sun(sx, sy);
    this.txt("eopt__label--small", sx, sy, t.w.sun, "middle", 0, 24);

    // the object itself, a stroked arrow like the one on the optical bench
    var head = 6 / this.sc;
    this.path("eopt__object", "M" + this.P(ox, -0.4) + " L" + this.P(ox, top)
      + " M" + this.P(ox - head * 0.6, top - head) + " L" + this.P(ox, top)
      + " L" + this.P(ox + head * 0.6, top - head));

    // the break in the axis, and what the drawing is not showing
    var bx = 9.5;
    this.line("eopt__break", bx - 0.7, -1.9, bx + 0.5, 1.9);
    this.line("eopt__break", bx + 0.9, -1.9, bx + 2.1, 1.9);
    this.txt("eopt__label--small", bx + 0.7, 0,
             (s.dist >= 1 ? round1(s.dist) + " m"
              : Math.round(s.dist * 100) + " cm"), "middle", 0, -8);
  };

  /* The card on the right: what the eye in the picture is actually seeing.
     The side view can say where the light lands. It cannot say what that looks
     like, because the retina is edge-on in it, and the retina is the whole
     question. */
  Eye.prototype.drawCard = function () {
    var s = this.s;
    var d = this.d;
    var t = this.t();
    var pad = 12;
    var inner = this.panelW - 2 * pad;
    var side = Math.max(40, Math.min(inner, this.H - 2 * pad - 30));
    var cx = this.W - this.panelW / 2;
    var cy = this.H / 2 - 6;

    svgEl("rect", { "class": "eopt__card", x: round1(cx - side / 2),
                    y: round1(cy - side / 2), width: round1(side),
                    height: round1(side), rx: 4 }, this.stage);

    var clipId = "eopt-clip-" + this.uid + "-" + (this.nDef += 1);
    var cp = svgEl("clipPath", { id: clipId }, this.defsNode());
    svgEl("rect", { x: round1(cx - side / 2 + 2), y: round1(cy - side / 2 + 2),
                    width: round1(side - 4), height: round1(side - 4) }, cp);
    var into = svgEl("g", { "clip-path": "url(#" + clipId + ")" }, this.stage);

    // Blur in pixels: the blur circle is an angle, and the card spans FOV.
    // A uniform disc of diameter D has the standard deviation D/4, which is
    // what makes a Gaussian stand in for it honestly.
    var perRad = side / FOV;
    var sdA = d.a.alpha * perRad / 4;
    var sdB = d.b.alpha * perRad / 4;
    // Defocus in the meridian at angle theta smears the picture along theta.
    // Meridian A lies at the prescription axis and meridian B ninety degrees
    // from it, so blurring by (sdA, sdB) inside a frame turned to the axis
    // puts each smear where it belongs. Optical angles run anticlockwise and
    // SVG turns clockwise, hence the sign.
    // Defocus in the meridian at angle theta smears the picture along theta.
    // Meridian A lies at the prescription axis, meridian B ninety degrees
    // from it. feGaussianBlur only blurs along x and y, so the smear is
    // turned by nesting: an outer group carries the rotation, the filter sits
    // on a group inside it and therefore blurs along the turned axes, and
    // each letter is turned back so it still reads upright. Optical angles
    // run anticlockwise and SVG turns clockwise, hence the sign.
    //
    // Which standard deviation belongs on which axis was settled by rendering
    // both and looking: tools/eye_dom_proof.html keeps that check, because a
    // filter's coordinate space is a thing browsers have disagreed about.
    var rot = s.defect === "astig" ? s.axis : 0;
    var upright = "rotate(" + round1(rot) + " " + round1(cx) + " "
      + round1(cy) + ")";
    var frame = svgEl("g", { transform: "rotate(" + round1(-rot) + " "
                             + round1(cx) + " " + round1(cy) + ")" }, into);
    var chart = svgEl("g", { filter: "url(#" + this.pBlur(
                               clamp(sdA, 0, side), clamp(sdB, 0, side))
                               + ")" }, frame);

    // three rows, each a plausible eye-chart line: 0.70, 0.35 and 0.18 degrees
    var rows = [
      { y: -side * 0.26, deg: 0.70, text: "E" },
      { y: side * 0.02, deg: 0.35, text: "F P T" },
      { y: side * 0.26, deg: 0.18, text: "O Z L D C" }
    ];
    rows.forEach(function (row) {
      var px = row.deg * Math.PI / 180 * perRad;
      var node = svgEl("text", { "class": "eopt__letter", x: round1(cx),
                                 y: round1(cy + row.y + px * 0.36),
                                 "font-size": round1(px),
                                 transform: upright }, chart);
      node.textContent = row.text;
    });

    var cap = svgEl("text", { "class": "eopt__label--small", x: round1(cx),
                              y: round1(cy + side / 2 + 15),
                              "text-anchor": "middle" }, this.stage);
    cap.textContent = t.w.card;
    var verdict = svgEl("text", { "class": "eopt__label", x: round1(cx),
                                  y: round1(cy + side / 2 + 31),
                                  "text-anchor": "middle" }, this.stage);
    verdict.textContent = d.sharp ? t.w.sharp : t.w.blurred;
  };

  Eye.prototype.showOut = function () {
    var self = this;
    var s = this.s;
    var d = this.d;
    var t = this.t();
    this.outRow.innerHTML = "";
    if (s.mode === "kids") return;

    function chip(label, value, tone) {
      var cls = "eopt__chip" + (tone ? " eopt__chip--" + tone : "");
      el("span", cls, self.outRow, label ? label + ": " + value : value);
    }

    chip(t.w.need + " · " + t.w.glasses, signed(d.needSpec) + " " + t.w.dpt);
    chip(t.w.need + " · " + t.w.contacts,
         signed(d.needContact) + " " + t.w.dpt);
    if (s.defect === "astig") {
      chip(t.w.need + " · " + t.ctl.cylPower,
           signed(d.needCyl) + " " + t.w.dpt + ", " + t.w.axis + " "
           + Math.round(s.axis) + "°");
    }
    chip("", t.w[d.where], d.where === "onRet" ? "good" : "");
    chip(t.w.resid, signed(d.a.resid) + " " + t.w.dpt,
         Math.abs(d.a.resid) < 0.3 ? "good" : "warn");
    chip(t.w.blurAng, round1(d.mar) + "′");
    if (d.a.acc > 0.05) {
      chip(t.w.accUsed, round1(d.a.acc) + " / " + round1(d.amp) + " "
           + t.w.dpt);
    }
    if (s.defect === "presbyopia" && d.nearAdd > 0.1) {
      chip("Add", "+" + quarter(d.nearAdd).toFixed(2) + " " + t.w.dpt);
    }
  };

  Eye.prototype.checkHit = function () {
    var t = this.t();
    if (this.s.mode !== "kids") {
      this.say.textContent = "";
      this.say.className = "eopt__say";
      this.starRow.textContent = "";
      return;
    }
    if (this.d.sharp && !this.hit) {
      this.hit = true;
      this.stars += 1;
      writeStars(this.stars);
    }
    this.say.textContent = this.hit ? t.w.got : t.w.tryIt;
    this.say.className = "eopt__say" + (this.hit ? " eopt__say--ok" : "");
    var shown = Math.min(this.stars, 12);
    this.starRow.textContent = new Array(shown + 1).join("★")
      + (this.stars > 12 ? " ×" + this.stars : "");
  };

  // ------------------------------------------------------------- the mouse

  Eye.prototype.toStage = function (clientX, clientY) {
    var box = this.stage.getBoundingClientRect();
    var x = (clientX - box.left) * (this.W / box.width);
    var y = (clientY - box.top) * (this.H / box.height);
    return { x: x / this.sc, y: (this.H / 2 - y) / this.sc };
  };

  Eye.prototype.handleAt = function (p) {
    var s = this.s;
    if (s.kind === "none") return false;
    var x = s.kind === "glasses" ? CORNEA_X - VERTEX : CORNEA_X + 0.4;
    var h = (s.kind === "glasses" ? 11 : 6.2) + 3.4;
    var dx = (p.x - x) * this.sc;
    var dy = (p.y - h) * this.sc;
    return Math.hypot(dx, dy) <= GRAB_PX;
  };

  /* Dragging the lens up and down changes its power. It is the one gesture the
     whole applet needs, and it is the gesture an optician makes with a trial
     lens: stronger, weaker, until it sits. */
  Eye.prototype.bindPointer = function () {
    var self = this;
    this.stage.addEventListener("pointerdown", function (ev) {
      var p = self.toStage(ev.clientX, ev.clientY);
      if (!self.handleAt(p)) return;
      self.drag = { y0: p.y, power0: self.s.power };
      if (self.stage.setPointerCapture) {
        try { self.stage.setPointerCapture(ev.pointerId); } catch (err) {}
      }
      ev.preventDefault();
    });
    this.stage.addEventListener("pointermove", function (ev) {
      if (!self.drag) return;
      var p = self.toStage(ev.clientX, ev.clientY);
      self.s.power = quarter(self.drag.power0 + (p.y - self.drag.y0) * 0.5);
      self.refresh();
      ev.preventDefault();
    });
    ["pointerup", "pointercancel"].forEach(function (type) {
      self.stage.addEventListener(type, function () { self.drag = null; });
    });
  };

  // ------------------------------------------------------------------ boot

  function mountAll() {
    var style = document.createElement("style");
    style.textContent = CSS;
    document.head.appendChild(style);
    var nodes = document.querySelectorAll(".eopt");
    for (var i = 0; i < nodes.length; i += 1) {
      var eye = new Eye(nodes[i]);
      if (window.__EOPT_TEST__) window.__EOPT_TEST__.eyes.push(eye);
    }
  }

  // The test hooks: a harness sets window.__EOPT_TEST__ before this file loads
  // and then reaches the model without a browser, or the mounts with one.
  if (window.__EOPT_TEST__) {
    window.__EOPT_TEST__ = {
      Eye: Eye, eyes: [], text: TEXT, langs: LANGS,
      startState: startState, clampState: clampState, solve: solve,
      trace: trace, meridians: meridians, meridian: meridian,
      amplitude: amplitude, vertexTo: vertexTo, refract: refract,
      quarter: quarter,
      consts: { N_EYE: N_EYE, L_EMM: L_EMM, P_EYE: P_EYE, VERTEX: VERTEX,
                PUPIL: PUPIL, FOV: FOV, CORNEA_X: CORNEA_X, SPAN: SPAN }
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountAll);
  } else {
    mountAll();
  }
}());
