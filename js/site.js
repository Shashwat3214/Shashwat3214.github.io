(function () {
  "use strict";

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- Decision: one branch open at a time ---- */
  var tablist = document.querySelector(".branches");
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".branch"));
  var panels = tabs.map(function (tab) {
    return document.getElementById(tab.getAttribute("aria-controls"));
  });

  function placeRail() {
    var selected = tabs.filter(function (tab) { return tab.getAttribute("aria-selected") === "true"; })[0];
    if (!selected || !tablist) return;
    var box = tablist.getBoundingClientRect();
    var tabBox = selected.getBoundingClientRect();
    tablist.style.setProperty("--sel", (tabBox.left + tabBox.width / 2 - box.left) + "px");
  }

  function choose(index, moveFocus) {
    tabs.forEach(function (tab, i) {
      var on = i === index;
      tab.setAttribute("aria-selected", on ? "true" : "false");
      tab.tabIndex = on ? 0 : -1;
      panels[i].hidden = !on;
    });
    if (moveFocus) tabs[index].focus();
    placeRail();
    measure();
    update();
  }

  tabs.forEach(function (tab, i) {
    tab.addEventListener("click", function () { choose(i, false); });
    tab.addEventListener("keydown", function (event) {
      var next = null;
      if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (i + 1) % tabs.length;
      if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (i - 1 + tabs.length) % tabs.length;
      if (event.key === "Home") next = 0;
      if (event.key === "End") next = tabs.length - 1;
      if (next !== null) { event.preventDefault(); choose(next, true); }
    });
  });

  /* ---- The run: a highlighted wire that follows the reader down the flow ---- */
  var flow = document.getElementById("flow");
  var run = document.querySelector(".run");
  var endEl = document.querySelector(".el--end");
  var maxRun = 0;
  var ticking = false;

  function measure() {
    if (!flow || !endEl) return;
    var first = document.querySelector(".el--start");
    maxRun = Math.max(0, endEl.offsetTop - first.offsetTop);
  }

  function update() {
    ticking = false;
    if (!flow || !run) return;
    var top = flow.getBoundingClientRect().top;
    var reached = window.innerHeight * 0.55 - top - 78;
    var atBottom = window.innerHeight + window.pageYOffset >= document.documentElement.scrollHeight - 4;
    var length = atBottom ? maxRun : Math.min(Math.max(reached, 0), maxRun);
    flow.style.setProperty("--run", length + "px");
  }

  function requestUpdate() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(update);
  }

  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", function () { placeRail(); measure(); requestUpdate(); });
  window.addEventListener("load", function () { placeRail(); measure(); update(); });

  /* ---- Demo clips: play while on screen, pause when they leave ---- */
  var clips = Array.prototype.slice.call(document.querySelectorAll(".frame video"));
  if (!reduceMotion && "IntersectionObserver" in window) {
    var watcher = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var clip = entry.target;
        if (entry.isIntersecting) {
          var playing = clip.play();
          if (playing && playing.catch) playing.catch(function () {});
        } else {
          clip.pause();
        }
      });
    }, { threshold: 0.6 });
    clips.forEach(function (clip) { watcher.observe(clip); });
  }

  /* ---- Sample questions: tap to copy ---- */
  Array.prototype.forEach.call(document.querySelectorAll(".ask"), function (button) {
    button.addEventListener("click", function () {
      var note = button.closest(".demo").querySelector(".copied");
      var text = button.getAttribute("data-copy");
      var done = function () {
        button.classList.add("is-copied");
        note.textContent = "Copied. Paste it into the chat on the demo.";
        window.setTimeout(function () { button.classList.remove("is-copied"); }, 1600);
      };
      var failed = function () { note.textContent = "Couldn't copy it here. Type the question into the demo instead."; };
      try {
        navigator.clipboard.writeText(text).then(done, failed);
      } catch (error) {
        failed();
      }
    });
  });

  /* ---- start ---- */
  choose(0, false);
})();
