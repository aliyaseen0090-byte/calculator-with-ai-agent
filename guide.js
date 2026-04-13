/**
 * Built-in guidance (offline) + optional Ollama on localhost.
 */
(function () {
  const KNOWLEDGE = [
    {
      keys: ["start", "begin", "hello", "hi", "help", "overview"],
      reply:
        "Welcome. Build an expression with the keypad, then tap **=**. Use **AC** to clear everything, **⌫** to delete one character. Toggle **Degrees** for trig in degrees vs radians. Memory: **MS** stores the current value, **MR** recalls, **M+** / **M−** add or subtract from memory, **MC** clears memory.",
    },
    {
      keys: ["sin", "cos", "tan", "trig", "sine", "cosine", "tangent"],
      reply:
        "**sin**, **cos**, **tan** need an angle inside parentheses, e.g. `sin(30)` with Degrees on. **asin**, **acos**, **atan** are inverse (arc) functions in radians unless Degrees mode wraps your input as documented in math.js — for predictable results, use radians for inverses or convert manually.",
    },
    {
      keys: ["degree", "degrees", "radian", "radians", "deg", "rad"],
      reply:
        "Check **Degrees** in the header. When on, trig functions treat plain numbers as degrees (e.g. `sin(90)` → 1). When off, angles are in radians (e.g. `sin(pi/2)` → 1).",
    },
    {
      keys: ["log", "ln", "natural"],
      reply:
        "**ln** is natural logarithm (base e). **log10** is base 10. Example: `log10(100)` → 2, `ln(e)` → 1.",
    },
    {
      keys: ["sqrt", "root", "cbrt", "cube"],
      reply:
        "**√** appends `sqrt(` — close with `)`. **∛** is cube root `cbrt(`. You can also use `^(1/n)` for nth roots, e.g. `8^(1/3)`.",
    },
    {
      keys: ["power", "^", "exp", "square", "cube", "x^"],
      reply:
        "**x²** and **x³** insert `^2` and `^3`. **xʸ** inserts `^(` so you type the exponent and **)** . **exp** is e raised to a power: `exp(x)`.",
    },
    {
      keys: ["pi", "e", "constant"],
      reply:
        "**π** inserts the constant pi. **e** inserts Euler’s number. Use them inside expressions like `2*pi` or `e^2`.",
    },
    {
      keys: ["mod", "remainder", "%"],
      reply:
        "**mod** inserts `mod( , )` pattern — replace the comma with your values, e.g. `mod(7,3)` → 1. It is the remainder after division.",
    },
    {
      keys: ["factorial", "!", "n!"],
      reply:
        "**n!** wraps the last number or closing paren in `factorial(...)`. You can also type `factorial(5)` → 120. Works for non-negative integers in typical use.",
    },
    {
      keys: ["abs", "absolute"],
      reply:
        "**|x|** inserts `abs(` — put your expression inside and close with `)`.",
    },
    {
      keys: ["parentheses", "bracket", "(", ")"],
      reply:
        "**(** and **)** control order of operations. Example: `(2+3)*4` vs `2+3*4`.",
    },
    {
      keys: ["fraction", "divide", "/"],
      reply:
        "**÷** inserts `/`. For fractions, use parentheses: `(1+2)/(3+4)`.",
    },
    {
      keys: ["memory", "ms", "mr", "mc", "m+", "m-"],
      reply:
        "**MS** saves the displayed value to memory. **MR** inserts that value into the expression. **M+** / **M−** add or subtract the displayed value to memory. **MC** sets memory to 0.",
    },
    {
      keys: ["percent", "%"],
      reply:
        "**%** divides the last number by 100 (handy for `50%` → `0.5`). Combine carefully with operators.",
    },
    {
      keys: ["1/x", "reciprocal", "inverse"],
      reply:
        "**1/x** inserts `1/(` — add your value and close with `)`.",
    },
    {
      keys: ["error", "invalid", "nan"],
      reply:
        "If evaluation fails, check unmatched parentheses, division by zero, or factorial on non-integers. Use **AC** and rebuild the expression.",
    },
    {
      keys: ["algebra", "expression", "variable"],
      reply:
        "This calculator evaluates numeric expressions (including constants **π** and **e**). Named algebra variables are not built in; substitute numbers or use **MR** to paste a stored value.",
    },
  ];

  const BTN_HELP = {
    "0": "Digit 0",
    "1": "Digit 1",
    "2": "Digit 2",
    "3": "Digit 3",
    "4": "Digit 4",
    "5": "Digit 5",
    "6": "Digit 6",
    "7": "Digit 7",
    "8": "Digit 8",
    "9": "Digit 9",
    ".": "Decimal point",
    "+": "Addition",
    "−": "Subtraction",
    "×": "Multiplication",
    "÷": "Division",
    "(": "Open parenthesis",
    ")": "Close parenthesis",
    "=": "Evaluate the expression",
    AC: "All clear — reset expression and display",
    "⌫": "Backspace — remove last character",
    "x²": "Square: inserts ^2",
    "x³": "Cube: inserts ^3",
    "xʸ": "Power: inserts ^( — type exponent then )",
    "√": "Square root: sqrt(",
    "∛": "Cube root: cbrt(",
    "mod": "Remainder: mod(a,b)",
    "n!": "Factorial of preceding value",
    "|x|": "Absolute value: abs(",
    "1/x": "Reciprocal: 1/(",
    "%": "Divide last number by 100",
    π: "Constant pi",
    e: "Constant Euler e",
    sin: "Sine — sin(",
    cos: "Cosine — cos(",
    tan: "Tangent — tan(",
    asin: "Arc sine — asin(",
    acos: "Arc cosine — acos(",
    atan: "Arc tangent — atan(",
    ln: "Natural log — ln(",
    log10: "Base-10 log — log10(",
    exp: "e^x — exp(",
    MS: "Memory store — save display to memory",
    MR: "Memory recall — insert memory value",
    "M+": "Add display to memory",
    "M−": "Subtract display from memory",
    MC: "Memory clear",
  };

  function stripMarkdownBold(s) {
    return s.replace(/\*\*([^*]+)\*\*/g, "$1");
  }

  function offlineAnswer(question) {
    const q = question.toLowerCase().trim();
    if (!q) {
      return "Ask something like “How does memory work?” or tap a suggested question.";
    }

    const hits = [];
    for (const block of KNOWLEDGE) {
      if (block.keys.some((k) => q.includes(k))) {
        hits.push(block.reply);
      }
    }
    if (hits.length) {
      return hits.slice(0, 3).join("\n\n");
    }

    for (const [label, tip] of Object.entries(BTN_HELP)) {
      if (q.includes(label.toLowerCase()) || q.includes(label)) {
        return `**${label}**: ${tip}\n\nTry the overview: type “help”.`;
      }
    }

    return (
      "I could not match that to a specific key. Try: **degrees**, **sin**, **mod**, **memory**, **factorial**, or say **help** for an overview.\n\n" +
      "Short catalog: " +
      Object.keys(BTN_HELP).slice(0, 12).join(", ") +
      ", …"
    );
  }

  async function ollamaAnswer(question, model) {
    const url = "http://127.0.0.1:11434/api/chat";
    const system =
      "You are a concise guide for a scientific calculator web app with keys: numbers, +−×÷, parentheses, sin/cos/tan and inverses, ln, log10, sqrt, cbrt, powers, mod, factorial, abs, pi, e, memory MS/MR/M+/M−/MC, degrees toggle. Answer in under 120 words unless asked for detail.";
    const body = {
      model: model || "llama3.2",
      stream: false,
      messages: [
        { role: "system", content: system },
        { role: "user", content: question },
      ],
    };
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      throw new Error("Ollama not reachable or model missing");
    }
    const data = await res.json();
    const text = data.message?.content || data.response || "";
    return text.trim() || "(empty response)";
  }

  window.CalcGuide = {
    offlineAnswer,
    stripMarkdownBold,
    ollamaAnswer,
    suggestedQuestions: [
      "How do degrees work for sin?",
      "Explain memory keys",
      "What is mod vs divide?",
      "How do I type powers and roots?",
    ],
    btnHelp: BTN_HELP,
  };
})();
