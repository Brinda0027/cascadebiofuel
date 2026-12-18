/**
 * Cascade Biofuels - motion helpers
 * - Magnetic hover on the hero buttons
 * - "How it works" line fills as the section scrolls through view
 */
(function () {
  "use strict";
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var canHover = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  function initMagnetic() {
    if (reduceMotion || !canHover) return;
    document.querySelectorAll(".magnetic").forEach(function (el) {
      el.addEventListener("mousemove", function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left - r.width / 2) * 0.25;
        var y = (e.clientY - r.top - r.height / 2) * 0.35;
        el.style.setProperty("--mx", x.toFixed(1) + "px");
        el.style.setProperty("--my", y.toFixed(1) + "px");
      });
      el.addEventListener("mouseleave", function () {
        el.style.setProperty("--mx", "0px");
        el.style.setProperty("--my", "0px");
      });
    });
  }

  function initProcessLine() {
    var section = document.getElementById("process");
    var track = section && section.querySelector(".process-track");
    if (!track) return;
    if (reduceMotion) { track.style.setProperty("--progress", 1); return; }
    var ticking = false;
    function update() {
      ticking = false;
      var r = track.getBoundingClientRect();
      var vh = window.innerHeight;
      // 0 when the track enters the bottom of the screen, 1 when its middle reaches ~40% from the top
      var p = (vh - r.top) / (vh * 0.6 + r.height * 0.5);
      track.style.setProperty("--progress", Math.max(0, Math.min(1, p)).toFixed(3));
    }
    function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
    document.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
  }

  function init() { initMagnetic(); initProcessLine(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
