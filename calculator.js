(function () {
  const math = window.math;
  if (!math) {
    console.error("math.js failed to load");
    return;
  }

  const displayExpr = document.getElementById("display-expr");
  const displayMain = document.getElementById("display-main");
  const keypadBasic = document.getElementById("keypad-basic");
  const keypadAdvanced = document.getElementById("keypad-advanced");
  const advancedWrap = document.getElementById("advanced-wrap");
  const advToggle = document.getElementById("adv-toggle");
  const angleDeg = document.getElementById("angle-deg");
  const chatLog = document.getElementById("chat-log");
  const chatForm = document.getElementById("chat-form");
  const chatInput = document.getElementById("chat-input");
  const suggestedChips = document.getElementById("suggested-chips");
  const useOllama = document.getElementById("use-ollama");
  const ollamaModel = document.getElementById("ollama-model");

  let expr = "";
  let lastResult = null;
  let lastEquation = "";
  let justEvaluated = false;
  let memory = 0;

  const KEYS_BASIC = [
    { label: "AC", cls: "fn danger", act: "ac" },
    { label: "⌫", cls: "fn", act: "bs" },
    { label: "%", cls: "fn op", act: "percent" },
    { label: "÷", cls: "op", ins: "/" },
    { label: "7", cls: "num" },
    { label: "8", cls: "num" },
    { label: "9", cls: "num" },
    { label: "×", cls: "op", ins: "*" },
    { label: "4", cls: "num" },
    { label: "5", cls: "num" },
    { label: "6", cls: "num" },
    { label: "−", cls: "op", ins: "-" },
    { label: "1", cls: "num" },
    { label: "2", cls: "num" },
    { label: "3", cls: "num" },
    { label: "+", cls: "op" },
    { label: "(", cls: "fn op" },
    { label: "0", cls: "num keypad-zero" },
    { label: ".", cls: "num" },
    { label: "=", cls: "op success keypad-eq-wide", act: "eq" },
  ];

  const KEYS_ADVANCED = [
    { label: ")", cls: "fn op" },
    { label: "mod", cls: "fn op", ins: "mod(" },
    { label: "n!", cls: "fn op", act: "fact" },
    { label: "sin", cls: "fn", ins: "sin(" },
    { label: "cos", cls: "fn", ins: "cos(" },
    { label: "tan", cls: "fn", ins: "tan(" },
    { label: "asin", cls: "fn", ins: "asin(" },
    { label: "acos", cls: "fn", ins: "acos(" },
    { label: "atan", cls: "fn", ins: "atan(" },
    { label: "ln", cls: "fn", ins: "ln(" },
    { label: "log10", cls: "fn", ins: "log10(" },
    { label: "exp", cls: "fn", ins: "exp(" },
    { label: "√", cls: "fn", ins: "sqrt(" },
    { label: "∛", cls: "fn", ins: "cbrt(" },
    { label: "x²", cls: "fn op", ins: "^2" },
    { label: "x³", cls: "fn op", ins: "^3" },
    { label: "xʸ", cls: "fn op", ins: "^(" },
    { label: "|x|", cls: "fn", ins: "abs(" },
    { label: "1/x", cls: "fn op", ins: "1/(" },
    { label: "π", cls: "fn op", ins: "pi" },
    { label: "e", cls: "fn op", ins: "e" },
    { label: "MS", cls: "fn", act: "ms" },
    { label: "MR", cls: "fn", act: "mr" },
    { label: "M+", cls: "fn", act: "mplus" },
    { label: "M−", cls: "fn", act: "mminus" },
    { label: "MC", cls: "fn", act: "mc" },
  ];

  function setAngleConfig() {
    math.config({ angleUnit: angleDeg.checked ? "deg" : "rad" });
  }

  angleDeg.addEventListener("change", setAngleConfig);
  setAngleConfig();

  function normalize(s) {
    return s
      .replace(/×/g, "*")
      .replace(/−/g, "-")
      .replace(/π/g, "pi")
      .replace(/\s+/g, "");
  }

  function formatValue(v) {
    if (typeof v === "number" && Number.isFinite(v)) {
      const abs = Math.abs(v);
      if (abs !== 0 && (abs < 1e-12 || abs > 1e12)) {
        return String(v);
      }
      const rounded = Math.round(v * 1e12) / 1e12;
      return String(rounded);
    }
    return String(v);
  }

  function tryEvaluate(raw) {
    const n = normalize(raw);
    if (!n) return null;
    try {
      return math.evaluate(n);
    } catch {
      return null;
    }
  }

  function render() {
    if (justEvaluated && lastEquation) {
      displayExpr.textContent = lastEquation + " =";
      displayMain.textContent = formatValue(lastResult);
    } else {
      displayExpr.textContent = lastEquation ? "Ans: " + formatValue(lastResult) : "";
      displayMain.textContent = expr || "0";
    }
  }

  function appendIns(s) {
    if (justEvaluated && /[\d.]/.test(s)) {
      expr = "";
      justEvaluated = false;
      lastEquation = "";
    } else if (justEvaluated && !/[\d.]/.test(s)) {
      expr = lastResult != null ? formatValue(lastResult) : "";
      justEvaluated = false;
      lastEquation = "";
    }
    expr += s;
    render();
  }

  function actionAc() {
    expr = "";
    lastEquation = "";
    lastResult = null;
    justEvaluated = false;
    render();
  }

  function actionBs() {
    if (justEvaluated) {
      actionAc();
      return;
    }
    expr = expr.slice(0, -1);
    render();
  }

  function wrapFactorial(s) {
    if (!s) return "factorial(";
    const mNum = s.match(/(\d+\.?\d*)$/);
    if (mNum) {
      return s.slice(0, -mNum[1].length) + "factorial(" + mNum[1] + ")";
    }
    if (s.endsWith(")")) {
      let depth = 0;
      let i = s.length - 1;
      for (; i >= 0; i--) {
        const ch = s[i];
        if (ch === ")") depth++;
        else if (ch === "(") {
          depth--;
          if (depth === 0) break;
        }
      }
      if (depth === 0 && i >= 0) {
        const group = s.slice(i);
        return s.slice(0, i) + "factorial" + group;
      }
    }
    return s + "factorial(";
  }

  function actionFact() {
    if (justEvaluated) {
      expr = lastResult != null ? formatValue(lastResult) : "";
      justEvaluated = false;
      lastEquation = "";
    }
    expr = wrapFactorial(expr);
    render();
  }

  function actionPercent() {
    if (justEvaluated) {
      expr = lastResult != null ? formatValue(lastResult) : "";
      justEvaluated = false;
      lastEquation = "";
    }
    const mNum = expr.match(/(\d+\.?\d*)$/);
    if (mNum) {
      const v = parseFloat(mNum[1]);
      expr = expr.slice(0, -mNum[1].length) + String(v / 100);
    } else {
      expr += "/100";
    }
    render();
  }

  function currentDisplayedValue() {
    if (justEvaluated && lastResult != null) return Number(lastResult);
    const v = tryEvaluate(expr);
    if (v != null && typeof v === "number") return v;
    const n = parseFloat(normalize(expr));
    return Number.isFinite(n) ? n : 0;
  }

  function actionMs() {
    memory = currentDisplayedValue();
    pushBot("Memory stored: " + formatValue(memory));
  }

  function actionMr() {
    if (justEvaluated) {
      expr = "";
      justEvaluated = false;
      lastEquation = "";
    }
    expr += formatValue(memory);
    render();
  }

  function actionMplus() {
    memory += currentDisplayedValue();
    pushBot("M+ → memory now " + formatValue(memory));
  }

  function actionMminus() {
    memory -= currentDisplayedValue();
    pushBot("M− → memory now " + formatValue(memory));
  }

  function actionMc() {
    memory = 0;
    pushBot("Memory cleared.");
  }

  function actionEq() {
    const n = normalize(expr);
    if (!n) return;
    try {
      setAngleConfig();
      const v = math.evaluate(n);
      lastResult = v;
      lastEquation = expr;
      justEvaluated = true;
      expr = "";
      render();
    } catch (err) {
      displayExpr.textContent = "Error";
      displayMain.textContent = err.message || "Invalid expression";
      justEvaluated = false;
    }
  }

  function wireKeyButton(k, b) {
    b.addEventListener("click", () => {
      if (k.act === "ac") actionAc();
      else if (k.act === "bs") actionBs();
      else if (k.act === "fact") actionFact();
      else if (k.act === "percent") actionPercent();
      else if (k.act === "ms") actionMs();
      else if (k.act === "mr") actionMr();
      else if (k.act === "mplus") actionMplus();
      else if (k.act === "mminus") actionMminus();
      else if (k.act === "mc") actionMc();
      else if (k.act === "eq") actionEq();
      else appendIns(k.ins != null ? k.ins : k.label);
    });
  }

  function buildKeys(keys, container) {
    keys.forEach((k) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "key " + (k.cls || "");
      b.textContent = k.label;
      const tip = window.CalcGuide?.btnHelp?.[k.label];
      if (tip) b.title = tip;
      wireKeyButton(k, b);
      container.appendChild(b);
    });
  }

  function setAdvancedOpen(open) {
    advancedWrap.hidden = !open;
    advToggle.setAttribute("aria-expanded", open ? "true" : "false");
    const textEl = advToggle.querySelector(".adv-toggle-text");
    if (textEl) {
      textEl.textContent = open ? "Hide advanced & algebra keys" : "Show advanced & algebra keys";
    }
    const hint = advToggle.querySelector(".adv-toggle-hint");
    if (hint) hint.textContent = open ? "▲" : "▼";
  }

  advToggle.addEventListener("click", () => {
    setAdvancedOpen(advancedWrap.hidden);
  });

  function pushMsg(role, text, rawHtml) {
    const wrap = document.createElement("div");
    wrap.className = "msg " + (role === "user" ? "user" : "bot");
    const label = document.createElement("div");
    label.className = "label";
    label.textContent = role === "user" ? "You" : "Assistant";
    const body = document.createElement("div");
    if (rawHtml) body.innerHTML = text;
    else body.textContent = text;
    wrap.appendChild(label);
    wrap.appendChild(body);
    chatLog.appendChild(wrap);
    chatLog.scrollTop = chatLog.scrollHeight;
  }

  function pushBot(text) {
    pushMsg("bot", window.CalcGuide.stripMarkdownBold(text));
  }

  function pushBotHtml(html) {
    pushMsg("bot", html, true);
  }

  async function handleAsk(q) {
    const question = q.trim();
    if (!question) return;
    pushMsg("user", question);

    const offline = window.CalcGuide.offlineAnswer(question);
    const wantOllama = useOllama.checked;

    if (wantOllama) {
      try {
        const ai = await window.CalcGuide.ollamaAnswer(question, ollamaModel.value.trim());
        pushBot(ai);
        return;
      } catch {
        pushBot("Ollama unavailable — showing built-in answer:\n\n" + offline);
        return;
      }
    }

    const esc = offline
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    pushBotHtml(esc.replace(/\n/g, "<br/>"));
  }

  chatForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const q = chatInput.value;
    chatInput.value = "";
    handleAsk(q);
  });

  window.CalcGuide.suggestedQuestions.forEach((q) => {
    const c = document.createElement("button");
    c.type = "button";
    c.className = "chip";
    c.textContent = q;
    c.addEventListener("click", () => handleAsk(q));
    suggestedChips.appendChild(c);
  });

  buildKeys(KEYS_BASIC, keypadBasic);
  buildKeys(KEYS_ADVANCED, keypadAdvanced);
  pushBot(
    "Hi — I explain keys and algebra-style steps. Try a chip above or ask about **sin**, **mod**, or **memory**."
  );
  render();
})();
