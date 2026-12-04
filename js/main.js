(function () {
  "use strict";

  var root = document.documentElement;

  function $(id) {
    return document.getElementById(id);
  }

  function isTypingTarget(node) {
    if (!node || !node.closest) return false;
    return !!node.closest("input, textarea, select, [contenteditable='true']");
  }

  function prefersReducedMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function motionPaused() {
    return root.getAttribute("data-motion") === "paused";
  }

  /* —— avisos visíveis —— */
  var toast = $("toast");
  var toastTimer = 0;

  function announce(message) {
    if (!toast) return;
    toast.hidden = false;
    toast.textContent = message;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.hidden = true;
    }, 2600);
  }

  /* —— tema e pausa de movimento —— */
  var themeBtn = $("theme-toggle");
  var motionBtn = $("motion-toggle");
  var themeColor = $("theme-color");

  function syncTheme(theme) {
    root.setAttribute("data-theme", theme === "light" ? "light" : "dark");
    try {
      localStorage.setItem("gbw-theme", root.getAttribute("data-theme"));
    } catch (err) { /* armazenamento indisponível */ }
    if (themeColor) {
      themeColor.setAttribute("content", theme === "light" ? "#f3f5ed" : "#0a0c0b");
    }
    if (themeBtn) {
      themeBtn.textContent = theme === "light" ? "Usar tema escuro" : "Usar tema claro";
    }
  }

  function syncMotion(paused) {
    if (paused) root.setAttribute("data-motion", "paused");
    else root.removeAttribute("data-motion");
    try {
      localStorage.setItem("gbw-motion", paused ? "paused" : "on");
    } catch (err) { /* armazenamento indisponível */ }
    if (motionBtn) {
      motionBtn.textContent = paused ? "Retomar animações" : "Pausar animações";
    }
    syncMatrixRain();
  }

  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      syncTheme(root.getAttribute("data-theme") === "light" ? "dark" : "light");
    });
  }
  if (motionBtn) {
    motionBtn.addEventListener("click", function () {
      syncMotion(!motionPaused());
    });
  }
  syncTheme(root.getAttribute("data-theme") === "light" ? "light" : "dark");
  syncMotion(motionPaused());

  var lastScrollGap = 0;
  var lastScrollWidth = window.innerWidth;
  var scrollGapLock = false;

  function syncScrollOffset() {
    if (scrollGapLock) return;
    var header = document.querySelector(".site-header");
    if (!header) return;
    var gap = Math.ceil(header.getBoundingClientRect().height + 16);
    var width = window.innerWidth;
    root.style.setProperty("--scroll-offset", gap + "px");
    /* O cabeçalho cresce (chip da matrix, quebra de linha) sem mudar a
       largura da janela. Empurra a leitura para baixo do cabeçalho. */
    if (lastScrollGap && width === lastScrollWidth && gap !== lastScrollGap && window.scrollY > 0) {
      scrollGapLock = true;
      var previous = root.style.scrollBehavior;
      root.style.scrollBehavior = "auto";
      window.scrollBy(0, lastScrollGap - gap);
      root.style.scrollBehavior = previous;
      scrollGapLock = false;
    }
    lastScrollGap = gap;
    lastScrollWidth = width;
  }
  syncScrollOffset();
  window.addEventListener("resize", syncScrollOffset);
  /* O foco num controle do cabeçalho grudado faz o Chrome rolar a página
     mesmo com o botão já visível. Guarda a rolagem e devolve. */
  var stickyHeader = document.querySelector(".site-header");
  if (stickyHeader) {
    var scrollBeforeHeaderFocus = null;
    stickyHeader.addEventListener("pointerdown", function () {
      scrollBeforeHeaderFocus = window.scrollY;
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Tab") scrollBeforeHeaderFocus = window.scrollY;
    });
    stickyHeader.addEventListener("focusin", function () {
      if (scrollBeforeHeaderFocus == null) return;
      var y = scrollBeforeHeaderFocus;
      scrollBeforeHeaderFocus = null;
      if (window.scrollY === y) return;
      var previous = root.style.scrollBehavior;
      root.style.scrollBehavior = "auto";
      window.scrollTo(0, y);
      root.style.scrollBehavior = previous;
    });
  }
  if (window.ResizeObserver) {
    var header = document.querySelector(".site-header");
    if (header) new ResizeObserver(syncScrollOffset).observe(header);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(syncScrollOffset);

  /* —— placeholders (js/config.js) —— */
  var cfg = window.WORKSHOP_CONFIG || {};

  function safeHttps(value) {
    try {
      var url = new URL(value);
      return url.protocol === "https:" ? url.href : "";
    } catch (err) {
      return "";
    }
  }

  var youtube = safeHttps(typeof cfg.youtubeUrl === "string" ? cfg.youtubeUrl.trim() : "");
  if (youtube) {
    document.querySelectorAll(".js-youtube").forEach(function (link) {
      link.href = youtube;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      if (link.getAttribute("data-youtube-label") === "placeholder") {
        link.textContent = youtube;
      }
      if (!link.querySelector(".ext")) {
        var note = document.createElement("span");
        note.className = "visually-hidden ext";
        note.textContent = " (abre em nova aba)";
        link.appendChild(note);
      }
    });
    var boxYt = $("box-youtube");
    if (boxYt) boxYt.classList.add("is-filled");
  }

  function fillSpan(id, value) {
    var el = $(id);
    if (!el || !value) return false;
    el.textContent = value;
    return true;
  }

  var wifiOk = fillSpan("wifi-rede", (cfg.wifiRede || "").trim()) && fillSpan("wifi-senha", (cfg.wifiSenha || "").trim());
  if (wifiOk) {
    var boxWifi = $("box-wifi");
    if (boxWifi) boxWifi.classList.add("is-filled");
  }

  if ((cfg.creditos || "").trim()) {
    var cred = $("creditos-texto");
    if (cred) cred.textContent = cfg.creditos.trim();
    var boxCred = $("box-creditos");
    if (boxCred) boxCred.classList.add("is-filled");
  }

  /* —— copiar —— */
  var copyTimers = new WeakMap();

  function copyWithCommand(text) {
    return new Promise(function (resolve, reject) {
      var area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.top = "0";
      area.style.left = "0";
      area.style.width = "2em";
      area.style.height = "2em";
      area.style.opacity = "0";
      area.style.pointerEvents = "none";
      document.body.appendChild(area);
      area.focus();
      area.select();
      area.setSelectionRange(0, area.value.length);
      try {
        var ok = document.execCommand("copy");
        document.body.removeChild(area);
        if (ok) resolve();
        else reject(new Error("copy"));
      } catch (err) {
        document.body.removeChild(area);
        reject(err);
      }
    });
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () {
        return copyWithCommand(text);
      });
    }
    return copyWithCommand(text);
  }

  function selectNode(node) {
    var range = document.createRange();
    range.selectNodeContents(node);
    var selection = window.getSelection();
    if (!selection) return;
    selection.removeAllRanges();
    selection.addRange(range);
  }

  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var target = $(btn.getAttribute("data-copy"));
      if (!target) return;
      var text = target.textContent.replace(/\n$/, "");
      var original = btn.getAttribute("data-label") || btn.textContent;
      btn.setAttribute("data-label", original);
      copyText(text).then(function () {
        btn.textContent = "Copiado";
        announce("Texto copiado.");
      }).catch(function () {
        selectNode(target);
        btn.textContent = "Use Ctrl+C";
        announce("Não deu para copiar sozinho. O texto foi selecionado.");
      });
      clearTimeout(copyTimers.get(btn));
      copyTimers.set(btn, setTimeout(function () {
        btn.textContent = original;
      }, 2000));
    });
  });

  /* —— trilhas —— */
  var tabs = [
    { key: "geral", btn: $("tab-geral"), panel: $("panel-geral") },
    { key: "tecnica", btn: $("tab-tecnica"), panel: $("panel-tecnica") }
  ].filter(function (tab) { return tab.btn && tab.panel; });

  function selectTrack(key, focusBtn) {
    root.setAttribute("data-track", key);
    try { localStorage.setItem("gbw-track", key); } catch (err) { /* segue sem gravar */ }
    tabs.forEach(function (tab) {
      var on = tab.key === key;
      tab.btn.setAttribute("aria-selected", on ? "true" : "false");
      tab.btn.tabIndex = on ? 0 : -1;
      tab.panel.hidden = !on;
      if (on && focusBtn) tab.btn.focus();
    });
  }

  if (tabs.length === 2) {
    var initial = root.getAttribute("data-track") === "tecnica" ? "tecnica" : "geral";
    selectTrack(initial, false);
    tabs.forEach(function (tab) {
      tab.btn.addEventListener("click", function () {
        selectTrack(tab.key, false);
      });
    });
    var switcher = $("track-switch");
    if (switcher) {
      switcher.addEventListener("keydown", function (event) {
        if (isTypingTarget(event.target)) return;
        var index = tabs.findIndex(function (tab) { return tab.btn === document.activeElement; });
        if (index < 0) return;
        var next = index;
        if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % tabs.length;
        else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === "Home") next = 0;
        else if (event.key === "End") next = tabs.length - 1;
        else return;
        event.preventDefault();
        selectTrack(tabs[next].key, true);
      });
    }
  }

  /* —— checklist: uma chave por item, para duas abas não se apagarem —— */
  var CHECK_PREFIX = "gbw-check:";

  function checkStorageKey(id) {
    return CHECK_PREFIX + id;
  }

  function migrateChecks() {
    var raw = null;
    try { raw = localStorage.getItem("gbw-checks"); } catch (err) { return; }
    if (!raw) return;
    try {
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        Object.keys(parsed).forEach(function (id) {
          if (parsed[id]) localStorage.setItem(checkStorageKey(id), "1");
        });
      }
      localStorage.removeItem("gbw-checks");
    } catch (err) { /* JSON antigo ilegível permanece até a próxima gravação válida */ }
  }

  function isChecked(id) {
    try { return localStorage.getItem(checkStorageKey(id)) === "1"; }
    catch (err) { return false; }
  }

  function setChecked(id, on) {
    try {
      if (on) localStorage.setItem(checkStorageKey(id), "1");
      else localStorage.removeItem(checkStorageKey(id));
    } catch (err) { /* segue na sessão */ }
  }

  function progressFor(prefix) {
    var boxes = document.querySelectorAll("input[data-save^='" + prefix + ":']");
    var done = 0;
    boxes.forEach(function (box) { if (box.checked) done += 1; });
    document.querySelectorAll("[data-progress='" + prefix + "']").forEach(function (el) {
      el.textContent = done + " de " + boxes.length;
    });
  }

  migrateChecks();

  var prefixes = {};
  document.querySelectorAll("input[data-save]").forEach(function (box) {
    var key = box.getAttribute("data-save");
    if (isChecked(key)) box.checked = true;
    var prefix = key.split(":").slice(0, 2).join(":");
    prefixes[prefix] = true;
    box.addEventListener("change", function () {
      setChecked(key, box.checked);
      progressFor(prefix);
    });
  });
  Object.keys(prefixes).forEach(progressFor);

  window.addEventListener("storage", function (event) {
    if (!event.key || event.key.indexOf(CHECK_PREFIX) !== 0) return;
    var id = event.key.slice(CHECK_PREFIX.length);
    var box = document.querySelector("input[data-save='" + id + "']");
    if (box) box.checked = event.newValue === "1";
    progressFor(id.split(":").slice(0, 2).join(":"));
  });

  document.querySelectorAll("[data-reset-track]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var track = btn.getAttribute("data-reset-track");
      var prefix = CHECK_PREFIX + track + ":";
      var stale = [];
      try {
        for (var i = 0; i < localStorage.length; i += 1) {
          var stored = localStorage.key(i);
          if (stored && stored.indexOf(prefix) === 0) stale.push(stored);
        }
        stale.forEach(function (stored) { localStorage.removeItem(stored); });
      } catch (err) { /* segue na sessão */ }
      document.querySelectorAll("input[data-save^='" + track + ":']").forEach(function (box) {
        box.checked = false;
      });
      Object.keys(prefixes).forEach(function (item) {
        if (item.indexOf(track + ":") === 0) progressFor(item);
      });
      announce("Checklist da trilha limpo neste navegador.");
    });
  });

  var dorSaved = "";
  try { dorSaved = localStorage.getItem("gbw-dor") || ""; } catch (err) { dorSaved = ""; }
  document.querySelectorAll("input[name='dor']").forEach(function (radio) {
    if (radio.value === dorSaved) radio.checked = true;
    radio.addEventListener("change", function () {
      if (!radio.checked) return;
      try { localStorage.setItem("gbw-dor", radio.value); } catch (err) { /* segue na sessão */ }
    });
  });

  /* —— timer de apoio —— */
  var MARKS = [
    { at: 0, cp: "1", msg: "Checkpoint 1, até 10 minutos. Criar os 2 Bots e o brief." },
    { at: 10 * 60, cp: "2", msg: "Checkpoint 2, de 10 a 22 minutos. Primeiro handoff." },
    { at: 22 * 60, cp: "3", msg: "Checkpoint 3, de 22 a 36 minutos. Salvar a skill." },
    { at: 36 * 60, cp: "4", msg: "Checkpoint 4, de 36 a 50 minutos. Rotina e teste final." }
  ];
  var LIMIT = 50 * 60;
  var clock = $("timer-digits");
  var timerStatus = $("timer-status");
  var startBtn = $("timer-start");
  var pauseBtn = $("timer-pause");
  var resetBtn = $("timer-reset");
  var acc = 0;
  var running = false;
  var startedAt = 0;
  var tickId = 0;
  var lastCp = "";

  function elapsedSeconds() {
    var ms = acc + (running ? Date.now() - startedAt : 0);
    return Math.min(LIMIT, Math.floor(ms / 1000));
  }

  function formatClock(total) {
    var m = Math.floor(total / 60);
    var s = total % 60;
    return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  }

  function renderTimer() {
    var seconds = elapsedSeconds();
    var active = running || acc > 0;
    if (clock) clock.textContent = formatClock(active ? seconds : 0);
    var mark = MARKS[0];
    MARKS.forEach(function (item) {
      if (seconds >= item.at) mark = item;
    });
    var done = active && seconds >= LIMIT;
    var msg = "Timer de apoio parado. Ele não começa sozinho.";
    if (done) msg = "50 minutos. A janela do hands-on fechou. Vale o nível mínimo ou o completo, o que você tiver.";
    else if (active) msg = mark.msg;
    if (timerStatus && timerStatus.textContent !== msg) timerStatus.textContent = msg;
    document.querySelectorAll(".checkpoint").forEach(function (card) {
      var on = active && !done && card.getAttribute("data-cp") === mark.cp;
      card.classList.toggle("is-now", on);
      if (on) card.setAttribute("aria-current", "step");
      else card.removeAttribute("aria-current");
    });
    if (startBtn) {
      startBtn.disabled = running || done;
      startBtn.textContent = active && !running && !done ? "Continuar timer" : "Iniciar timer";
    }
    if (pauseBtn) pauseBtn.disabled = !running;
    if (done && running) {
      acc = LIMIT * 1000;
      running = false;
      clearInterval(tickId);
      if (startBtn) startBtn.disabled = true;
    }
    if (active && mark.cp !== lastCp) lastCp = mark.cp;
  }

  function startTimer() {
    if (running) return;
    if (acc >= LIMIT * 1000) acc = 0;
    running = true;
    startedAt = Date.now();
    clearInterval(tickId);
    tickId = setInterval(renderTimer, 250);
    renderTimer();
  }

  function pauseTimer() {
    if (!running) return;
    acc += Date.now() - startedAt;
    running = false;
    clearInterval(tickId);
    renderTimer();
  }

  function resetTimer() {
    running = false;
    acc = 0;
    lastCp = "";
    clearInterval(tickId);
    renderTimer();
  }

  if (startBtn && pauseBtn && resetBtn) {
    startBtn.addEventListener("click", startTimer);
    pauseBtn.addEventListener("click", pauseTimer);
    resetBtn.addEventListener("click", resetTimer);
    resetTimer();
  }

  /* —— capivara: três cliques na mesma figura —— */
  document.querySelectorAll(".capivara-hit").forEach(function (btn) {
    var clicks = 0;
    btn.addEventListener("click", function () {
      clicks += 1;
      if (clicks < 3) return;
      clicks = 0;
      var block = btn.closest(".mascot-block");
      var note = block && block.querySelector(".secret");
      if (!note) return;
      note.hidden = false;
      note.focus();
    });
  });
  document.querySelectorAll("[data-close-secret]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var note = btn.closest(".secret");
      if (!note) return;
      note.hidden = true;
      var hit = note.parentElement && note.parentElement.querySelector(".capivara-hit");
      if (hit) hit.focus();
    });
  });

  /* —— modo oficina (Konami) —— */
  var konami = ["arrowup", "arrowup", "arrowdown", "arrowdown", "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "a"];
  var konamiPos = 0;

  function setKonami(on) {
    if (on) root.setAttribute("data-konami", "on");
    else root.removeAttribute("data-konami");
    try { localStorage.setItem("gbw-konami", on ? "on" : "off"); } catch (err) { /* segue na sessão */ }
    announce(on ? "Modo oficina ligado. Dá para desligar no crachá." : "Modo oficina desligado.");
  }

  var konamiOff = $("konami-off");
  if (konamiOff) {
    konamiOff.addEventListener("click", function () { setKonami(false); });
  }

  function recordKonami(key) {
    if (key === "Shift" || key === "Control" || key === "Alt" || key === "Meta") return;
    var value = key.toLowerCase();
    if (value === konami[konamiPos]) {
      konamiPos += 1;
      if (konamiPos >= konami.length) {
        konamiPos = 0;
        setKonami(root.getAttribute("data-konami") !== "on");
      }
      return;
    }
    konamiPos = value === konami[0] ? 1 : 0;
  }

  /* —— terminal —— */
  var dialog = $("terminal");
  var log = $("terminal-log");
  var input = $("terminal-input");
  var form = $("terminal-form");
  var openBtn = $("terminal-open");
  var closeBtn = $("terminal-close");
  var opener = null;
  var history = [];
  var historyAt = 0;
  var greeted = false;

  function printLine(text) {
    if (!log) return;
    var line = document.createElement("div");
    line.className = "terminal-line";
    line.textContent = text;
    log.appendChild(line);
    log.scrollTop = log.scrollHeight;
  }

  function greet() {
    if (greeted) return;
    greeted = true;
    printLine("Oficina do Grok Bot Workshop São Paulo.");
    printLine("Digite help. Este terminal não executa código.");
  }

  function openTerminal() {
    if (!dialog || !dialog.showModal) return;
    opener = document.activeElement;
    greet();
    dialog.showModal();
    if (input) input.focus();
    syncMatrixRain();
  }

  function closeTerminal() {
    if (!dialog || !dialog.open) return;
    dialog.close();
  }

  function toggleTerminal() {
    if (dialog && dialog.open) closeTerminal();
    else openTerminal();
  }

  if (dialog) {
    dialog.addEventListener("close", function () {
      syncMatrixRain();
      if (opener && opener.focus) opener.focus({ preventScroll: true });
    });
  }
  if (openBtn) openBtn.addEventListener("click", openTerminal);
  if (closeBtn) closeBtn.addEventListener("click", closeTerminal);
  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!input) return;
      runCommand(input.value);
      input.value = "";
      historyAt = history.length;
    });
  }
  if (input) {
    input.addEventListener("keydown", function (event) {
      if (event.key === "ArrowUp" || event.key === "ArrowDown") {
        if (!history.length) return;
        event.preventDefault();
        if (event.key === "ArrowUp") historyAt = Math.max(0, historyAt - 1);
        else historyAt = Math.min(history.length, historyAt + 1);
        input.value = history[historyAt] || "";
      }
    });
  }

  function runCommand(raw) {
    var line = String(raw || "").trim();
    printLine("> " + line);
    if (!line) return;
    history.push(line);
    if (history.length > 40) history.shift();
    var name = line.split(/\s+/)[0].toLowerCase();
    var arg = line.slice(name.length).trim().toLowerCase();
    if (name === "help") {
      printLine("help       lista os comandos");
      printLine("capivara   dica da oficina");
      printLine("matrix     liga ou desliga a frequência");
      printLine("spacexsi   grafia e créditos");
      printLine("agenda     os 9 blocos");
      printLine("trilhas    geral e técnica");
      printLine("brief      as 4 partes");
      printLine("coffee     o intervalo");
      printLine("clear      limpa a tela");
      printLine("Atalho: botão Terminal ou Ctrl+K, fora de campos. A crase também abre quando o teclado entrega esse caractere direto. No ABNT2, use Ctrl+K. Escape fecha.");
      return;
    }
    if (name === "capivara") {
      printLine("  (\\_/)");
      printLine("  (•‿•)   capivara de moletom");
      printLine("  /| |\\   { }");
      printLine("A capivara não aperta enviar. Ela aponta.");
      printLine("Escreva as 4 partes, passe as notas adiante e leia o rascunho antes de mandar.");
      return;
    }
    if (name === "matrix") {
      var turnOn = arg === "on" ? true : arg === "off" ? false : root.getAttribute("data-matrix") !== "true";
      if (turnOn) root.setAttribute("data-matrix", "true");
      else root.removeAttribute("data-matrix");
      try { localStorage.setItem("gbw-matrix", turnOn ? "on" : "off"); } catch (err) { /* segue na sessão */ }
      syncMatrixRain();
      if (!turnOn) {
        printLine("Frequência matrix desligada.");
        return;
      }
      if (prefersReducedMotion() || motionPaused()) {
        printLine("Frequência matrix ligada na cor. A chuva fica parada: o movimento está reduzido ou pausado.");
      } else {
        printLine("Frequência matrix ligada. A faixa acima é a chuva, devagar.");
      }
      return;
    }
    if (name === "spacexsi") {
      printLine("A grafia é SpaceXSI.");
      var creditos = $("creditos-texto");
      printLine(creditos ? creditos.textContent.trim() : "[CONFIRMAR forma de resgate dos créditos SpaceXSI]");
      printLine("Condução: Emerson Delatorre, Build Ambassador da comunidade SpaceXSI.");
      return;
    }
    if (name === "agenda") {
      printLine("14:00 Boas-vindas");
      printLine("14:30 Apresentação");
      printLine("14:40 Cinco casos de uso");
      printLine("15:10 Fluxos confiáveis e demo. Janela do YouTube às 15:38.");
      printLine("15:40 Coffee");
      printLine("16:10 Definição do caso. Janela do YouTube às 16:27.");
      printLine("16:30 Hands-on, 50 min");
      printLine("17:20 Showcase e desafio da semana");
      printLine("17:45 Fechamento e Q&A. Janela do YouTube.");
      return;
    }
    if (name === "trilhas") {
      printLine("Geral: Gmail, Notion e Google Docs. Sem código.");
      printLine("O Pesquisador lê e-mail, texto ou página. O Redator rascunha.");
      printLine("Técnica: GitHub com Gmail ou Notion.");
      printLine("O Pesquisador lê issue ou PR. O Redator rascunha o update.");
      return;
    }
    if (name === "brief") {
      printLine("Entrega: o que o Bot devolve, e para quem.");
      printLine("Leitura: o que ele abre. Nada além disso.");
      printLine("Checagem: como provar cada frase, com fonte.");
      printLine("Parar e perguntar: quando faltar peça, ele para. Não inventa.");
      return;
    }
    if (name === "coffee") {
      printLine("Coffee break, 15:40–16:10.");
      printLine("Na Zup: café, conversa e ajuda de login.");
      printLine("No YouTube: a cartela fica no ar. Dá para escolher o caso e escrever o brief.");
      return;
    }
    if (name === "clear") {
      if (log) log.textContent = "";
      printLine("Tela limpa. Digite help.");
      return;
    }
    printLine("Não conheço \"" + name + "\". Digite help. Aqui não roda código.");
  }

  /* —— chuva matrix, só na faixa do terminal —— */
  var canvas = $("matrix-canvas");
  var rainId = 0;
  var columns = [];

  function matrixOn() {
    return root.getAttribute("data-matrix") === "true";
  }

  function matrixMotionOk() {
    return !prefersReducedMotion() && !motionPaused();
  }

  var rainStart = 0;

  function syncMatrixRain() {
    if (!canvas) return;
    if (rainId) cancelAnimationFrame(rainId);
    rainId = 0;
    if (rainStart) cancelAnimationFrame(rainStart);
    rainStart = 0;
    if (!matrixOn() || !dialog || !dialog.open) return;
    rainStart = requestAnimationFrame(function () {
      rainStart = 0;
      if (!matrixOn() || !dialog || !dialog.open) return;
      if (!matrixMotionOk()) {
        paintRain(false);
        return;
      }
      if (!rainId) rainId = requestAnimationFrame(drawRain);
    });
  }

  /* A faixa do terminal é sempre escura. No tema claro o --accent fica
     escuro para o texto da página, então a chuva usa o neon. */
  function paintRain(advance) {
    var ctx = canvas.getContext("2d");
    if (!ctx) return;
    var width = canvas.clientWidth || 640;
    var height = 56;
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    var size = 14;
    var count = Math.ceil(width / size);
    if (columns.length !== count) {
      columns = [];
      for (var i = 0; i < count; i += 1) columns.push(Math.random() * height);
    }
    ctx.fillStyle = "rgba(10, 12, 11, 0.28)";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = getComputedStyle(root).getPropertyValue("--neon").trim() || "#56e5ce";
    ctx.font = "12px ui-monospace, monospace";
    columns.forEach(function (y, index) {
      var glyph = index % 9 === 0 ? "{" : index % 4 === 0 ? "}" : String(index % 10);
      ctx.globalAlpha = 0.85;
      ctx.fillText(glyph, index * size, y);
      if (advance) columns[index] = y > height + 8 ? -8 : y + 0.55;
    });
    ctx.globalAlpha = 1;
  }

  function drawRain() {
    rainId = 0;
    if (!matrixOn() || !dialog || !dialog.open || !matrixMotionOk()) return;
    paintRain(true);
    rainId = requestAnimationFrame(drawRain);
  }

  var motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (motionQuery.addEventListener) {
    motionQuery.addEventListener("change", syncMatrixRain);
  }
  syncMatrixRain();

  /* —— atalhos globais —— */
  document.addEventListener("keydown", function (event) {
    if (event.repeat) return;
    if (isTypingTarget(event.target)) return;
    var key = event.key || "";
    if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && key.toLowerCase() === "k") {
      event.preventDefault();
      toggleTerminal();
      return;
    }
    if (!event.ctrlKey && !event.metaKey && !event.altKey && key === "`") {
      event.preventDefault();
      toggleTerminal();
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target.closest && event.target.closest("#track-switch, #terminal")) return;
    recordKonami(key);
  });
})();
