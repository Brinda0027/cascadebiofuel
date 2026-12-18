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

  /* ---------- Generic 3D tilt for [data-tilt] ---------- */
  function initTilt() {
    if (reduceMotion || !canHover) return;
    document.querySelectorAll("[data-tilt]").forEach(function (el) {
      el.addEventListener("mousemove", function (e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        el.style.transform = "perspective(1000px) rotateY(" + ((px - .5) * 10).toFixed(2) + "deg) rotateX(" + ((.5 - py) * 8).toFixed(2) + "deg) scale(1.02)";
        el.style.setProperty("--gx", (px * 100).toFixed(1) + "%");
        el.style.setProperty("--gy", (py * 100).toFixed(1) + "%");
      });
      el.addEventListener("mouseleave", function () { el.style.transform = ""; });
    });
  }

  /* ---------- Service pages: banner parallax + timeline progress ---------- */
  function initServicePage() {
    var bg = document.querySelector(".svc-hero__bg");
    var steps = document.querySelector(".svc-steps");
    if (!bg && !steps) return;
    var items = steps ? steps.querySelectorAll("li") : [];
    var ticking = false;
    function update() {
      ticking = false;
      var vh = window.innerHeight;
      if (bg && !reduceMotion) bg.style.setProperty("--parallax", (window.scrollY * 0.3).toFixed(1));
      if (steps) {
        var r = steps.getBoundingClientRect();
        var p = reduceMotion ? 1 : Math.max(0, Math.min(1, (vh * 0.75 - r.top) / r.height));
        steps.style.setProperty("--progress", p.toFixed(3));
        items.forEach(function (li) {
          var lr = li.getBoundingClientRect();
          li.classList.toggle("is-on", reduceMotion || lr.top + 24 < vh * 0.75);
        });
      }
    }
    function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
    document.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
  }

  /* entrance animations: keep delays short so sections don't feel slow */
  document.querySelectorAll("[data-aos-delay]").forEach(function (el) {
    var d = parseInt(el.getAttribute("data-aos-delay"), 10) || 0;
    if (d > 150) el.setAttribute("data-aos-delay", "150");
  });

  /* ---------- WhatsApp chat button (all pages) ---------- */
  var WHATSAPP_NUMBER = "919746074641";   // country code + number, digits only
  function initWhatsApp() {
    if (document.querySelector(".wa-float")) return;
    var msg = "Hello Cascade Biofuels, I would like to know more about your services.";
    var a = document.createElement("a");
    a.className = "wa-float";
    a.href = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(msg);
    a.target = "_blank"; a.rel = "noopener";
    a.setAttribute("aria-label", "Chat with us on WhatsApp");
    a.innerHTML = '<span class="wa-btn"><i class="bi bi-whatsapp" aria-hidden="true"></i></span><span class="wa-label">Chat with us</span>';
    document.body.appendChild(a);
  }

  function init() { initWhatsApp(); initMagnetic(); initProcessLine(); initTilt(); initServicePage(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
