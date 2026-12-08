/* Progressive enhancement only: every page reads and works without this file. */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ------------------------------------------------------------ colour theme */

  function currentTheme() {
    var stamped = document.documentElement.dataset.theme;
    if (stamped) return stamped;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  function setUpThemeToggle() {
    var button = document.querySelector("[data-theme-toggle]");
    if (!button) return;

    function sync() {
      var theme = currentTheme();
      button.dataset.state = theme;
      button.setAttribute("aria-label",
        theme === "dark" ? "Switch to light theme" : "Switch to dark theme");
    }

    button.addEventListener("click", function () {
      var next = currentTheme() === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem("theme", next); } catch (e) {}
      sync();
      window.dispatchEvent(new CustomEvent("themechange"));
    });

    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () {
      sync();
      window.dispatchEvent(new CustomEvent("themechange"));
    });
    sync();
  }

  /* -------------------------------------------------------------- maths */

  function renderMaths(root) {
    if (typeof katex === "undefined") return;
    (root || document).querySelectorAll(".math[data-tex]").forEach(function (node) {
      try {
        katex.render(node.dataset.tex, node, {
          displayMode: node.classList.contains("math--display"),
          throwOnError: false,
          strict: false,
          trust: false,
          macros: { "\\bm": "\\boldsymbol" }
        });
      } catch (e) {
        node.classList.add("math--failed");
      }
    });
  }

  /* --------------------------------------------------- home section index */

  function setUpSectionIndex() {
    var links = document.querySelectorAll(".section-index__list a");
    if (!links.length || !("IntersectionObserver" in window)) return;

    var byId = {};
    links.forEach(function (link) { byId[link.getAttribute("href").slice(1)] = link; });

    var visible = new Set();
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) visible.add(entry.target.id);
        else visible.delete(entry.target.id);
      });
      links.forEach(function (link) { link.removeAttribute("aria-current"); });
      var first = Object.keys(byId).find(function (id) { return visible.has(id); });
      if (first) byId[first].setAttribute("aria-current", "true");
    }, { rootMargin: "-30% 0px -60% 0px" });

    Object.keys(byId).forEach(function (id) {
      var section = document.getElementById(id);
      if (section) observer.observe(section);
    });
  }

  /* ------------------------------------------- the hero: a ring of clocks
     Twelve oscillators in two interleaved groups. Every oscillator is coupled
     to every member of the OTHER group and to none of its own, and each link
     carries the same transmission delay tau:

       d(phi_k)/dt = omega_k + (K / n) * sum_partners sin(phi_l(t - tau) - phi_k(t))

     There is no reference clock. Two states are stable at the delay used here,
     and which one the ring falls into depends only on where it was pushed:

       in phase    every hand points the same way
       anti-phase  the two groups point opposite ways, so the hands alternate

     Both branches run at their own frequency, Omega = omega -/+ K sin(Omega tau),
     and that is exactly why both can be stable at one delay. The anti-phase
     branch is the faster of the two, by about a factor of three here, so the
     ring visibly speeds up when it falls into it.

     The window was found by simulation, not by eye: at tau = T/4 and
     K = 2 pi * 0.70 a random scatter lands in each of the two about equally
     often (46 against 50 out of 96 starts), and both survive a perturbation.
     Changing either constant without re-checking will quietly collapse the
     system onto one state, which is the whole point lost.

     SPEED is set by the hands, not by the model. Nothing on screen may turn
     faster than once a second, and the anti-phase branch is what sets the
     bound: 1.49 model turns per model second times 0.5 is 0.75 turns a second.
     The in-phase branch then shows 0.25. Raising SPEED above about 0.67 would
     push the anti-phase state past one turn a second.

     The coupling and the display rate pull against each other. Weaker coupling
     brings the two branch frequencies closer together, which looks calmer, but
     the relock then takes tens of seconds at this display rate. K = 2 pi * 0.70
     relocks in about five seconds of wall-clock time, measured, which is what a
     visitor will actually wait.

     Drag or swipe across the ring to push the hands apart and watch it relock.
     The kick is applied to the phases only. The delayed history keeps what it
     already held, which is what a real impulse does to a real oscillator. */

  var N = 12;                  // oscillators, alternating between two groups
  var DT = 0.004;              // integration step, model seconds
  var PERIOD = 1;              // free-running period, model seconds
  var TAU = 0.25 * PERIOD;     // transmission delay on every link
  var K = 2 * Math.PI * 0.70;  // coupling strength, rad/s
  var SPREAD = 0.01;           // relative spread of intrinsic frequencies
  var SPEED = 0.5;             // model seconds per wall-clock second
  var LOCKED = 0.08;           // rad, how tight a group must be to count as locked
  var KICK_REACH = 0.42;       // share of the canvas width the pointer reaches
  var KICK_GAIN = 9;           // radians of phase per canvas width dragged

  function group(k) { return k % 2; }

  function Ring(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.steps = Math.ceil(TAU / DT) + 2;
    this.partners = [];
    for (var k = 0; k < N; k++) {
      var list = [];
      for (var j = 0; j < N; j++) if (group(j) !== group(k)) list.push(j);
      this.partners.push(list);
    }
    this.reset();
    this.readColours();
    for (var warm = 0; warm < Math.round(18 / DT); warm++) this.step();
  }

  Ring.prototype.reset = function () {
    var seed = 20170630; // the date of the first post; keeps the opening frame stable
    function random() {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    }
    this.omega = [];
    this.history = [];
    this.head = 0;
    this.phase = new Float32Array(N);
    for (var k = 0; k < N; k++) {
      this.omega.push(2 * Math.PI / PERIOD * (1 + SPREAD * (random() - 0.5)));
      this.history.push(new Float32Array(this.steps));
      var start = random() * 2 * Math.PI;
      this.phase[k] = start;
      for (var i = 0; i < this.steps; i++) this.history[k][i] = start;
    }
    this.gap = 0;      // phase difference between the two groups, radians
    this.tight = 0;    // how tightly each group holds together, 0 to 1
  };

  Ring.prototype.readColours = function () {
    var style = getComputedStyle(document.documentElement);
    this.ink = style.getPropertyValue("--ink-soft").trim() || "#453e63";
    this.quiet = style.getPropertyValue("--rule").trim() || "#e3dfee";
    this.accent = style.getPropertyValue("--accent").trim() || "#b4620e";
    this.muted = style.getPropertyValue("--muted").trim() || "#6e6788";
  };

  Ring.prototype.delayed = function (k) {
    var back = Math.round(TAU / DT);
    return this.history[k][(this.head - back + this.steps * 2) % this.steps];
  };

  Ring.prototype.step = function () {
    var next = new Float32Array(N);
    for (var k = 0; k < N; k++) {
      var mine = this.phase[k];
      var list = this.partners[k];
      var sum = 0;
      for (var p = 0; p < list.length; p++) {
        sum += Math.sin(this.delayed(list[p]) - mine);
      }
      // wrapped, or a Float32 phase loses its resolution after a few minutes;
      // only differences of phases are ever used, so wrapping changes nothing
      next[k] = (mine + DT * (this.omega[k] + K * sum / list.length)) % (2 * Math.PI);
    }
    this.phase = next;
    this.head = (this.head + 1) % this.steps;
    for (var j = 0; j < N; j++) this.history[j][this.head] = next[j];
    this.measure();
  };

  /* What state the ring is in. The global order parameter will not do: in the
     anti-phase state it reads near zero while the ring is perfectly locked.
     So each group is measured on its own, and then the angle between them. */
  Ring.prototype.measure = function () {
    var sums = [[0, 0], [0, 0]];
    var counts = [0, 0];
    for (var k = 0; k < N; k++) {
      var g = group(k);
      sums[g][0] += Math.sin(this.phase[k]);
      sums[g][1] += Math.cos(this.phase[k]);
      counts[g] += 1;
    }
    var coherence = [];
    var mean = [];
    for (var g2 = 0; g2 < 2; g2++) {
      coherence.push(Math.hypot(sums[g2][0], sums[g2][1]) / counts[g2]);
      mean.push(Math.atan2(sums[g2][0], sums[g2][1]));
    }
    this.tight = Math.min(coherence[0], coherence[1]);
    var d = (mean[0] - mean[1] + Math.PI * 3) % (2 * Math.PI) - Math.PI;
    this.gap = Math.abs(d);
  };

  Ring.prototype.state = function () {
    if (this.tight < 0.97) return "settling";
    if (this.gap < LOCKED * 4) return "in phase";
    if (Math.PI - this.gap < LOCKED * 4) return "anti-phase";
    return "settling";
  };

  /* A pointer dragged across the ring pushes the hands it passes. The push
     falls off with distance, so a swipe shears the ring rather than turning
     all of it, which is what makes the two states reachable by hand. */
  Ring.prototype.kick = function (x, y, dx, dy, geometry) {
    var reach = geometry.size * KICK_REACH;
    var along = Math.hypot(dx, dy) / geometry.size * KICK_GAIN;
    if (!along) return;
    var turn = (dx * -(y - geometry.cy) + dy * (x - geometry.cx));
    var sign = turn >= 0 ? 1 : -1;
    for (var k = 0; k < N; k++) {
      var hx = geometry.cx + geometry.radius * Math.cos(geometry.angle(k));
      var hy = geometry.cy + geometry.radius * Math.sin(geometry.angle(k));
      var far = Math.hypot(hx - x, hy - y) / reach;
      var weight = Math.exp(-far * far);
      this.phase[k] = (this.phase[k] + sign * along * weight) % (2 * Math.PI);
    }
    // the newest history entry follows the kick so the buffer stays consistent;
    // everything older keeps what it held, which is the point of an impulse
    for (var j = 0; j < N; j++) this.history[j][this.head] = this.phase[j];
    this.measure();
  };

  Ring.prototype.geometry = function (width, height) {
    var size = Math.min(width, height);
    return {
      size: size,
      cx: width / 2,
      cy: height / 2,
      radius: size * 0.40,
      hand: size * 0.105,
      angle: function (k) { return -Math.PI / 2 + 2 * Math.PI * k / N; }
    };
  };

  Ring.prototype.draw = function () {
    var canvas = this.canvas;
    var ratio = Math.min(window.devicePixelRatio || 1, 2);
    var width = canvas.clientWidth || 900;
    var height = Math.round(width * 5 / 8);
    if (canvas.width !== Math.round(width * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    var ctx = this.ctx;
    var g = this.geometry(width, height);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);

    var locked = this.state() !== "settling";
    var live = locked ? this.accent : this.ink;

    // the circle the oscillators sit on, drawn faintly so the ring reads as
    // one object without putting a frame around anything
    ctx.strokeStyle = this.quiet;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(g.cx, g.cy, g.radius, 0, 2 * Math.PI);
    ctx.stroke();

    for (var k = 0; k < N; k++) {
      var a = g.angle(k);
      var hx = g.cx + g.radius * Math.cos(a);
      var hy = g.cy + g.radius * Math.sin(a);
      var phi = this.phase[k];

      ctx.strokeStyle = this.quiet;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(hx, hy, g.hand, 0, 2 * Math.PI);
      ctx.stroke();

      ctx.strokeStyle = live;
      ctx.lineWidth = 2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.lineTo(hx + g.hand * Math.cos(phi), hy + g.hand * Math.sin(phi));
      ctx.stroke();

      ctx.fillStyle = live;
      ctx.beginPath();
      ctx.arc(hx, hy, 2.2, 0, 2 * Math.PI);
      ctx.fill();
    }

    // the two group means, as one line across the middle. In phase they lie on
    // top of each other; in anti-phase they point opposite ways.
    var sums = [[0, 0], [0, 0]];
    for (var m = 0; m < N; m++) {
      sums[group(m)][0] += Math.sin(this.phase[m]);
      sums[group(m)][1] += Math.cos(this.phase[m]);
    }
    for (var gi = 0; gi < 2; gi++) {
      var ang = Math.atan2(sums[gi][0], sums[gi][1]);
      var len = Math.hypot(sums[gi][0], sums[gi][1]) / (N / 2) * g.radius * 0.5;
      ctx.strokeStyle = gi === 0 ? live : this.muted;
      ctx.lineWidth = gi === 0 ? 2.4 : 1.6;
      ctx.beginPath();
      ctx.moveTo(g.cx, g.cy);
      ctx.lineTo(g.cx + len * Math.cos(ang), g.cy + len * Math.sin(ang));
      ctx.stroke();
    }
    ctx.fillStyle = this.muted;
    ctx.beginPath();
    ctx.arc(g.cx, g.cy, 2.6, 0, 2 * Math.PI);
    ctx.fill();
  };

  function setUpClocks() {
    var canvas = document.querySelector("[data-coupled-clocks]");
    if (!canvas || !canvas.getContext) return;
    var valueOut = document.querySelector("[data-clocks-order]");
    var stateOut = document.querySelector("[data-clocks-state]");
    var ring = new Ring(canvas);
    // Test hook, inert on the live page. tools/hero_proof.html sets
    // window.__HERO_TEST__ before this file loads and then drives the ring.
    if (window.__HERO_TEST__) {
      window.__HERO_TEST__.ring = ring;
      window.__HERO_TEST__.consts = { N: N, DT: DT, TAU: TAU, K: K,
                                      PERIOD: PERIOD, SPEED: SPEED };
      window.__HERO_TEST__.group = group;
    }

    function showState() {
      if (valueOut) valueOut.textContent = Math.round(ring.gap * 180 / Math.PI);
      if (stateOut) stateOut.textContent = ring.state();
    }

    window.addEventListener("themechange", function () {
      ring.readColours();
      ring.draw();
    });
    window.addEventListener("resize", function () { ring.draw(); });

    /* The pointer. Touch keeps vertical scrolling, so the page still works on
       a phone; a sideways swipe is what reaches the ring. */
    var dragging = false;
    var lastX = 0;
    var lastY = 0;

    function at(event) {
      var box = canvas.getBoundingClientRect();
      return {
        x: (event.clientX - box.left) * (canvas.clientWidth / box.width),
        y: (event.clientY - box.top) * (canvas.clientHeight / box.height)
      };
    }

    canvas.addEventListener("pointerdown", function (event) {
      dragging = true;
      var p = at(event);
      lastX = p.x;
      lastY = p.y;
      if (canvas.setPointerCapture) {
        try { canvas.setPointerCapture(event.pointerId); } catch (err) {}
      }
    });
    canvas.addEventListener("pointermove", function (event) {
      if (!dragging) return;
      var p = at(event);
      var g = ring.geometry(canvas.clientWidth,
                            Math.round(canvas.clientWidth * 5 / 8));
      ring.kick(p.x, p.y, p.x - lastX, p.y - lastY, g);
      lastX = p.x;
      lastY = p.y;
      ring.draw();
      showState();
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach(function (type) {
      canvas.addEventListener(type, function () { dragging = false; });
    });

    if (reduceMotion.matches) {
      for (var i = 0; i < Math.round(20 / DT); i++) ring.step();
      ring.draw();
      showState();
      return;
    }

    var running = true;
    var last = 0;
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        running = entries[0].isIntersecting;
        if (running) last = 0;
      }, { threshold: 0 }).observe(canvas);
    }

    function frame(now) {
      requestAnimationFrame(frame);
      if (!running || document.hidden) return;
      if (!last) last = now;
      var elapsed = Math.min((now - last) / 1000, 0.1) * SPEED;
      last = now;
      var count = Math.round(elapsed / DT);
      for (var i = 0; i < count; i++) ring.step();
      ring.draw();
      showState();
    }
    requestAnimationFrame(frame);
  }

  /* ------------------------------------------------- embedded instrument panels
     A tool under /tools/ lives in an iframe so its own stylesheet cannot collide
     with the page's. It reports the height it needs and follows our theme.     */

  function setUpEmbeds() {
    var frames = document.querySelectorAll(".embed__frame");
    if (!frames.length) return;

    function pushTheme() {
      frames.forEach(function (frame) {
        if (!frame.contentWindow) return;
        frame.contentWindow.postMessage({ theme: currentTheme() }, "*");
      });
    }

    window.addEventListener("message", function (event) {
      var height = event.data && event.data.embedHeight;
      if (!height) return;
      frames.forEach(function (frame) {
        if (frame.contentWindow === event.source) {
          frame.style.height = Math.max(480, Math.min(height, 3000)) + "px";
        }
      });
    });

    frames.forEach(function (frame) { frame.addEventListener("load", pushTheme); });
    window.addEventListener("themechange", pushTheme);
  }

  /* -------------------------------------------------------------- framing */

  /* The inline script in <head> stamps data-framed before the body is parsed and
     the stylesheet hides everything under it. Replace that hidden content with a
     notice rather than let the page lend its authority to whatever is drawn
     around it. The way out is a link the reader clicks: a user gesture is the
     one top navigation from a frame that no browser refuses. */
  function refuseToBeFramed() {
    if (window.self === window.top) return false;

    var notice = document.createElement("main");
    notice.className = "framed";
    notice.id = "main";

    var lead = document.createElement("p");
    lead.className = "framed__lead";
    lead.textContent = "This page is being shown inside another site.";

    var note = document.createElement("p");
    note.className = "framed__note";
    note.textContent = "Whatever surrounds it was not written by Lucas Wetzel, "
      + "and any contact details shown around it are not his. Open the page "
      + "directly to see what it actually says.";

    var link = document.createElement("a");
    link.className = "button";
    link.href = window.self.location.href;
    link.target = "_top";
    link.rel = "noopener";
    link.textContent = "Open lucaswetzel.de";

    notice.append(lead, note, link);
    document.body.replaceChildren(notice);
    document.body.classList.add("is-framed-notice");
    return true;
  }

  /* ---------------------------------------------------------------- start */

  /* Exposed for content that arrives after load, such as the fragment the
     password gate decrypts. One set of KaTeX options, not two. */
  window.renderMathIn = renderMaths;

  function start() {
    if (refuseToBeFramed()) return;
    setUpThemeToggle();
    renderMaths();
    setUpSectionIndex();
    setUpClocks();
    setUpEmbeds();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
