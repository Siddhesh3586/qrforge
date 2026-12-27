/* QRForge — "QR Print Studio" animation personality (uniqueness pass).
   Motion idea: modules assemble. Blocks snap in from scale .6 with a
   back-ease stagger in grid order, like QR modules being printed row by
   row; the hero + poster slide in like proof sheets off the press.
   Safe by design (same contract as the shared layer):
   - No GSAP (CDN fail / offline)  -> does nothing, site works as before.
   - prefers-reduced-motion        -> does nothing.
   - Never hides content via CSS; initial states are set by GSAP only,
     and a safety timeout force-shows anything still hidden.
   - Transform/opacity only. No scroll-jacking, pinning, blur or filter.
   - Never animates the QR canvas, inputs, editors or form controls.
   - Idempotent: a second run is a no-op. */
(function () {
  "use strict";
  if (typeof window === "undefined") return;
  if (window.__gsapEnhanceDone) return;
  window.__gsapEnhanceDone = true;

  var gsap = window.gsap;
  if (!gsap) return; // CDN failed: leave the page exactly as it was.
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var hasST = typeof window.ScrollTrigger !== "undefined";
  if (hasST) gsap.registerPlugin(window.ScrollTrigger);

  function visible(el) {
    if (!el) return false;
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }
  function all(sel) {
    return Array.prototype.slice.call(document.querySelectorAll(sel)).filter(visible);
  }
  var CLEAR = "transform,opacity,visibility";

  function run() {
    /* ---------- 1. Press strip drops in, stepped like a print head ---------- */
    var header = document.querySelector(".topbar");
    if (visible(header)) {
      gsap.from(header, {
        y: -26, autoAlpha: 0, duration: 0.42, ease: "steps(6)",
        clearProps: CLEAR
      });
    }

    /* Brand modules assemble in 2x2 grid order. */
    var modules = all(".brand-mark i");
    if (modules.length) {
      gsap.from(modules, {
        scale: 0, autoAlpha: 0, duration: 0.45, delay: 0.15,
        ease: "back.out(2.4)",
        stagger: { each: 0.07, grid: [2, 2], from: "start" },
        clearProps: CLEAR
      });
    }

    /* ---------- 2. Hero slides in like a proof sheet ---------- */
    var hero = document.querySelector(".hero");
    if (visible(hero)) {
      gsap.from(hero, {
        x: -52, y: 10, rotation: -0.7, autoAlpha: 0,
        duration: 0.7, ease: "power4.out", clearProps: CLEAR
      });
    }

    /* Stat blocks = QR modules assembling, left to right. */
    var stats = all(".stats .stat");
    if (stats.length) {
      gsap.from(stats, {
        scale: 0.6, y: 16, autoAlpha: 0, duration: 0.55, delay: 0.3,
        ease: "back.out(2.2)",
        stagger: { each: 0.08, from: "start" },
        clearProps: CLEAR
      });
    }

    /* ---------- 3. Poster proof drops onto the desk ---------- */
    var poster = document.querySelector("#poster");
    if (visible(poster)) {
      gsap.from(poster, {
        y: 34, rotation: 1.4, scale: 0.94, autoAlpha: 0,
        duration: 0.65, delay: 0.35, ease: "back.out(1.5)",
        clearProps: CLEAR
      });
    }

    /* ---------- 4. Scroll: tip cards assemble module by module ---------- */
    if (hasST) {
      var targets = all(".tips article");
      if (targets.length) {
        gsap.set(targets, { scale: 0.6, y: 20, autoAlpha: 0 });
        window.ScrollTrigger.batch(targets, {
          start: "top 92%",
          once: true,
          onEnter: function (batch) {
            gsap.to(batch, {
              scale: 1, y: 0, autoAlpha: 1, duration: 0.55,
              ease: "back.out(1.9)", overwrite: true,
              stagger: { each: 0.08, from: "start" },
              clearProps: CLEAR
            });
          }
        });
        /* Safety net: content must never stay invisible. */
        setTimeout(function () {
          targets.forEach(function (el) {
            if (gsap.getProperty(el, "opacity") === 0) {
              gsap.set(el, { clearProps: CLEAR });
            }
          });
        }, 4000);
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run);
  } else {
    run();
  }
})();
