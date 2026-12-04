/* Diagramas Mermaid do guia.
   O texto-fonte fica no HTML: sem JavaScript, ou se o desenho falhar, ele continua legível.
   As cores seguem os tokens do tema (claro, escuro e frequência matrix). */
(function () {
  "use strict";

  var root = document.documentElement;
  var mermaid = window.mermaid;
  var nodes = [];
  var token = 0;
  var timer = 0;
  var userMoved = false;
  var aligned = false;

  if (!mermaid || !mermaid.render) return;

  document.querySelectorAll("[data-diagram]").forEach(function (canvas) {
    var figure = canvas.parentElement;
    var src = figure && figure.querySelector(".diagram-src");
    if (!src) return;
    nodes.push({
      key: canvas.getAttribute("data-diagram") || "d",
      canvas: canvas,
      src: src,
      code: src.textContent
        .split("\n")
        .map(function (line) { return line.trim(); })
        .filter(Boolean)
        .join("\n")
    });
  });

  function colorOf(name, fallback) {
    var value = getComputedStyle(root).getPropertyValue(name).trim();
    return value || fallback;
  }

  function fit(svg) {
    if (!svg) return;
    svg.removeAttribute("height");
    svg.style.maxWidth = "100%";
    svg.style.height = "auto";
    if (!svg.getAttribute("role")) svg.setAttribute("role", "img");
    var box = svg.viewBox && svg.viewBox.baseVal;
    if (box && box.width) svg.setAttribute("width", String(Math.ceil(box.width)));
  }

  function paint() {
    var accent = colorOf("--accent", "#c1fa4c");
    var onAccent = colorOf("--on-accent", "#10150a");
    var surface = colorOf("--surface", "#111510");
    var fg = colorOf("--fg", "#eff1e9");
    var bg = colorOf("--bg", "#0a0c0b");
    var border = colorOf("--border", "#2b3328");
    var light = root.getAttribute("data-theme") === "light";
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: "strict",
      suppressErrorRendering: true,
      logLevel: "fatal",
      theme: "base",
      fontFamily: '"Space Grotesk", Inter, sans-serif',
      themeVariables: {
        darkMode: !light,
        background: surface,
        fontFamily: '"Space Grotesk", Inter, sans-serif',
        fontSize: "16px",
        primaryColor: surface,
        primaryTextColor: fg,
        primaryBorderColor: accent,
        secondaryColor: surface,
        secondaryTextColor: fg,
        secondaryBorderColor: accent,
        tertiaryColor: bg,
        tertiaryTextColor: fg,
        tertiaryBorderColor: border,
        lineColor: accent,
        textColor: fg,
        mainBkg: surface,
        nodeBorder: accent,
        clusterBkg: bg,
        clusterBorder: border,
        titleColor: fg,
        edgeLabelBackground: surface,
        nodeTextColor: fg,
        defaultLinkColor: accent
      },
      flowchart: {
        htmlLabels: false,
        useMaxWidth: false,
        curve: "linear",
        padding: 16,
        nodeSpacing: 28,
        rankSpacing: 42,
        diagramPadding: 8,
        wrappingWidth: 220
      }
    });
    return "classDef foco fill:" + accent + ",stroke:" + fg + ",color:" + onAccent;
  }

  function draw() {
    var generation = ++token;
    var classDef = paint();
    var marker = null;
    var markerTop = 0;
    if (aligned) {
      marker = viewportMarker();
      if (marker) markerTop = marker.getBoundingClientRect().top;
    }
    var chain = Promise.resolve();
    nodes.forEach(function (item) {
      chain = chain.then(function () {
        if (generation !== token) return;
        var id = "mmd-" + item.key + "-" + generation;
        return mermaid.render(id, item.code + "\n" + classDef).then(function (result) {
          if (generation !== token) return;
          if (!result || !result.svg || result.svg.indexOf("Syntax error") !== -1) {
            throw new Error("diagram");
          }
          item.canvas.innerHTML = result.svg;
          fit(item.canvas.querySelector("svg"));
          item.canvas.hidden = false;
          item.src.hidden = true;
          var stray = document.getElementById(id);
          if (stray && !item.canvas.contains(stray)) stray.remove();
        }).catch(function () {
          item.canvas.hidden = true;
          item.src.hidden = false;
        });
      });
    });
    chain.then(function () {
      if (generation !== token) return;
      pinViewport(marker, markerTop);
      realignHash();
      root.setAttribute("data-diagrams-ready", "1");
    });
  }

  function noteUserMove(event) {
    var node = event && event.target;
    if (node && node.closest && node.closest("input, textarea, select, [contenteditable='true']")) return;
    userMoved = true;
  }

  function realignHash() {
    if (aligned || userMoved) return;
    aligned = true;
    var hash = location.hash;
    if (!hash || hash.length < 2) return;
    var id;
    try { id = decodeURIComponent(hash.slice(1)); } catch (err) { return; }
    var target = document.getElementById(id);
    if (!target) return;
    var previous = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    target.scrollIntoView();
    root.style.scrollBehavior = previous;
  }

  /* Trocar o SVG muda a altura. Sem isto, o navegador solta a rolagem
     e a leitura pula no meio da página. */
  function viewportMarker() {
    var header = document.querySelector(".site-header");
    var bottom = header ? header.getBoundingClientRect().bottom : 0;
    var y = Math.min(window.innerHeight - 8, Math.ceil(bottom + 24));
    var stack = document.elementsFromPoint ? document.elementsFromPoint(Math.min(80, window.innerWidth / 2), y) : [];
    var i;
    for (i = 0; i < stack.length; i += 1) {
      var el = stack[i];
      if (!el || el === document.body || el === root) continue;
      if (el.closest && el.closest("dialog, .diagram-canvas, .diagram-src")) continue;
      var node = el;
      while (node && node !== document.body) {
        if (node.id) return node;
        node = node.parentElement;
      }
    }
    return document.getElementById("conteudo");
  }

  function pinViewport(marker, top) {
    if (!marker || !marker.isConnected) return;
    var delta = marker.getBoundingClientRect().top - top;
    if (Math.abs(delta) < 2) return;
    var previous = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    window.scrollBy(0, delta);
    root.style.scrollBehavior = previous;
  }

  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(draw, 30);
  }

  window.addEventListener("wheel", noteUserMove, { passive: true });
  window.addEventListener("touchmove", noteUserMove, { passive: true });
  window.addEventListener("keydown", function (event) {
    var key = event.key;
    if (key !== "ArrowDown" && key !== "ArrowUp" && key !== "PageDown" && key !== "PageUp" && key !== "Home" && key !== "End" && key !== " ") return;
    noteUserMove(event);
  });

  schedule();

  var observer = new MutationObserver(schedule);
  observer.observe(root, {
    attributes: true,
    attributeFilter: ["data-theme", "data-matrix"]
  });
})();
