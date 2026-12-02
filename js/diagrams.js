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
  }

  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(draw, 30);
  }

  schedule();

  var observer = new MutationObserver(schedule);
  observer.observe(root, {
    attributes: true,
    attributeFilter: ["data-theme", "data-matrix"]
  });
})();
