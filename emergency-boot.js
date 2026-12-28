// Emergency boot v9 — real-ish diagnose, clickable console, canvas preview
(function () {
  function $(id) { return document.getElementById(id); }
  // Shared click-binder. Must live at IIFE top level: start() and bindTools()
  // both call it; a nested copy inside bindTools() caused ReferenceError: bind is not defined.
  function bind(id, fn) {
    var el = $(id);
    if (el && !el.dataset.emBound) { el.dataset.emBound = "1"; el.addEventListener("click", fn); }
  }

  var TEMPLATES = {
    html: "<!DOCTYPE html>\n<html lang=\"zh-Hant\">\n<head>\n  <meta charset=\"UTF-8\">\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n  <title>預覽頁面</title>\n</head>\n<body>\n  <h1>預覽頁面</h1>\n  <button type=\"button\" id=\"btn\">點我</button>\n</body>\n</html>",
    css: "body {\n  font-family: system-ui, sans-serif;\n  margin: 2rem;\n}\nbutton {\n  padding: 0.5rem 1rem;\n  border-radius: 999px;\n  border: none;\n  background: #2563eb;\n  color: #fff;\n}",
    js1: "document.getElementById(\"btn\")?.addEventListener(\"click\", function () {\n  alert(\"Hello\");\n});",
    js2: "// script2.js\nconsole.log(\"script2 loaded\");",
    js3: "// script3.js\nconsole.log(\"script3 loaded\");",
    python: "# Hello World - Python\nprint(\"Hello, World!\")\n\ndef main():\n    name = \"Web Visual IDE\"\n    print(f\"Welcome to {name}\")\n\nif __name__ == \"__main__\":\n    main()",
    cmdBat: "@echo off\nREM Hello World - CMD/BAT\necho Hello, World!\necho Current directory: %CD%\npause",
    powershell: "# Hello World - PowerShell\nWrite-Host \"Hello, World!\" -ForegroundColor Green\n$name = 'Web Visual IDE'\nWrite-Host \"Welcome to $name\"",
    swift: "// Hello World - Swift\nprint(\"Hello, World!\")\n\nfunc greet(_ name: String) {\n    print(\"Welcome to \\(name)\")\n}\n\ngreet(\"Web Visual IDE\")",
    csharp: "// Hello World - C#\nusing System;\n\nclass Program {\n    static void Main() {\n        Console.WriteLine(\"Hello, World!\");\n        Console.WriteLine(\"Welcome to Web Visual IDE\");\n    }\n}",
    cpp: "// Hello World - C++\n#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << \"Hello, World!\" << endl;\n    cout << \"Welcome to Web Visual IDE\" << endl;\n    return 0;\n}",
    rust: "// Hello World - Rust\nfn main() {\n    println!(\"Hello, World!\");\n    println!(\"Welcome to Web Visual IDE\");\n}",
    dll: "; DLL stub\nLIBRARY mylib\nEXPORTS\n    HelloWorld @1\n    GetVersion @2"
  };

  var SNIPPETS = {
    htmlJs: [
      { cat: "表單與按鈕", label: "<button>", desc: "可點擊按鈕，用來觸發動作", code: "<button type=\"button\" id=\"btn1\">按鈕</button>" },
      { cat: "表單與按鈕", label: "<input>", desc: "文字輸入框，讓用戶輸入內容", code: "<input type=\"text\" id=\"input1\" placeholder=\"請輸入\" />" },
      { cat: "表單與按鈕", label: "<form>", desc: "表單容器，用來包住多個輸入並送出", code: "<form id=\"form1\">\n  <input type=\"text\" name=\"q\" />\n  <button type=\"submit\">送出</button>\n</form>" },
      { cat: "表單與按鈕", label: "<select>", desc: "下拉選單，從多個選項中揀一個", code: "<select id=\"sel1\">\n  <option>選項一</option>\n  <option>選項二</option>\n</select>" },
      { cat: "表單與按鈕", label: "<textarea>", desc: "多行文字輸入區", code: "<textarea id=\"ta1\" rows=\"3\" placeholder=\"內容\"></textarea>" },
      { cat: "資料與版面", label: "<div>", desc: "通用區塊容器，用來排版分區", code: "<div id=\"box1\" style=\"padding:12px;border:1px solid #ccc;\">區塊</div>" },
      { cat: "資料與版面", label: "<a>", desc: "超連結，點擊後跳去其他網頁", code: "<a href=\"https://example.com\" id=\"link1\" target=\"_blank\">連結</a>" },
      { cat: "資料與版面", label: "<table>", desc: "表格，用來顯示行列資料", code: "<table border=\"1\" id=\"tbl1\"><tr><th>A</th><th>B</th></tr><tr><td>1</td><td>2</td></tr></table>" },
      { cat: "資料與版面", label: "<p>", desc: "段落文字", code: "<p id=\"p1\">這是一段文字</p>" },
      { cat: "資料與版面", label: "<h1>", desc: "大標題", code: "<h1 id=\"h1\">標題</h1>" },
      { cat: "多媒體", label: "<img>", desc: "圖片", code: "<img src=\"https://via.placeholder.com/120\" alt=\"圖\" id=\"img1\" width=\"120\" />" },
      { cat: "多媒體", label: "<video>", desc: "影片播放器", code: "<video id=\"vid1\" controls width=\"240\" src=\"\"></video>" },
      { cat: "多媒體", label: "<audio>", desc: "音訊播放器", code: "<audio id=\"aud1\" controls src=\"\"></audio>" },
      { cat: "多媒體", label: "<canvas>", desc: "畫布，可用 JS 繪圖", code: "<canvas id=\"cv1\" width=\"200\" height=\"100\" style=\"border:1px solid #999\"></canvas>" },
      { cat: "CSS 樣式", label: "Flex 排版", desc: "水平／垂直彈性排版", code: "display: flex;\nalign-items: center;\ngap: 8px;" },
      { cat: "CSS 樣式", label: "圓角按鈕", desc: "常見按鈕外觀", code: "padding: 0.5rem 1rem;\nborder-radius: 999px;\nborder: none;\nbackground: #2563eb;\ncolor: #fff;" },
      { cat: "JavaScript", label: "Click 事件", desc: "監聽按鈕點擊並彈出提示", code: "document.getElementById(\"btn1\")?.addEventListener(\"click\", function () {\n  alert(\"clicked\");\n});" },
      { cat: "JavaScript", label: "href 跳轉", desc: "用程式導向另一個網址", code: "location.href = \"https://example.com\";" }
    ],
    python: [
      { cat: "基礎", label: "print", desc: "輸出文字到 Console", code: "print(\"Hello\")" },
      { cat: "基礎", label: "for 迴圈", desc: "重複執行多次", code: "for i in range(10):\n    print(i)" },
      { cat: "基礎", label: "def 函數", desc: "定義可重用函數", code: "def func(x):\n    return x" },
      { cat: "基礎", label: "if main", desc: "程式入口判斷", code: "if __name__ == \"__main__\":\n    main()" }
    ],
    cmdBat: [
      { cat: "指令", label: "echo", desc: "顯示文字", code: "echo Hello" },
      { cat: "指令", label: "if exist", desc: "檢查檔案是否存在", code: "if exist file.txt (\n  echo found\n)" }
    ],
    powershell: [
      { cat: "指令", label: "Write-Host", desc: "輸出彩色文字", code: "Write-Host \"Hello\"" },
      { cat: "指令", label: "Get-ChildItem", desc: "列出資料夾內容", code: "Get-ChildItem -Path ." }
    ],
    swift: [
      { cat: "基礎", label: "print", desc: "輸出文字", code: "print(\"Hello\")" },
      { cat: "基礎", label: "func", desc: "定義函數", code: "func name(_ x: String) {\n    print(x)\n}" }
    ],
    csharp: [
      { cat: "基礎", label: "WriteLine", desc: "輸出一行文字", code: "Console.WriteLine(\"Hello\");" }
    ],
    cpp: [
      { cat: "基礎", label: "cout", desc: "輸出到終端", code: "cout << \"Hello\" << endl;" }
    ],
    rust: [
      { cat: "基礎", label: "println", desc: "輸出一行文字", code: "println!(\"Hello\");" }
    ],
    dll: [
      { cat: "結構", label: "EXPORTS", desc: "匯出函數表", code: "EXPORTS\n    MyFunc @1" }
    ]
  };

  var PY_FILES = [
    { id: "python", name: "main.py" },
    { id: "python2", name: "fetch_apple.py" },
    { id: "python3", name: "spec_utils.py" },
    { id: "python4", name: "script4.py" },
    { id: "python5", name: "script5.py" }
  ];
  var HTML_FILES = [
    { id: "html", name: "index.html" },
    { id: "css", name: "style.css" },
    { id: "js1", name: "script1.js" },
    { id: "js2", name: "script2.js" },
    { id: "js3", name: "script3.js" }
  ];

  var LANG_META = {
    html: { title: "HTML", color: "#e34c26" },
    css: { title: "CSS", color: "#264de4" },
    js1: { title: "JavaScript", color: "#f7df1e" },
    js2: { title: "JavaScript", color: "#f7df1e" },
    js3: { title: "JavaScript", color: "#f7df1e" },
    python: { title: "Python", color: "#3776ab" },
    cmdBat: { title: "CMD / BAT", color: "#4d4d4d" },
    powershell: { title: "PowerShell", color: "#012456" },
    swift: { title: "Swift", color: "#f05138" },
    csharp: { title: "C#", color: "#239120" },
    cpp: { title: "C++", color: "#00599c" },
    rust: { title: "Rust", color: "#dea584" },
    dll: { title: "DLL", color: "#6b7280" }
  };

  var content = {};
  try {
    var saved = localStorage.getItem("wvi_drafts_v2");
    if (saved) content = JSON.parse(saved);
  } catch (e) {}

  HTML_FILES.forEach(function (f) {
    if (typeof content[f.id] !== "string") content[f.id] = TEMPLATES[f.id];
  });
  Object.keys(TEMPLATES).forEach(function (k) {
    if (typeof content[k] !== "string") content[k] = TEMPLATES[k];
  });
  if (typeof content.python2 !== "string") content.python2 = "# fetch_apple.py\nprint(\"fetch_apple ready\")\n";
  if (typeof content.python3 !== "string") content.python3 = "# spec_utils.py\ndef hello():\n    return \"ok\"\n";
  if (typeof content.python4 !== "string") content.python4 = "# script4.py\nprint(\"script4\")\n";
  if (typeof content.python5 !== "string") content.python5 = "# script5.py\nprint(\"script5\")\n";



  var I18N = {
    "zh-TW": {
      "toolbar.theme": "主題",
      "toolbar.open": "上傳檔案",
      "toolbar.export": "匯出 / 下載",
      "toolbar.snippet": "Snippet",
      "toolbar.format": "整理縮排",
      "toolbar.template": "載入範本",
      "toolbar.monaco": "切換 Monaco",
      "toolbar.translate": "翻譯",
      "toolbar.spreadsheet": "試算表",
      "preview.run": "重新預覽",
      "export.title": "匯出 / 下載",
      "export.copy": "複製程式碼",
      "export.native": "下載為專用副檔名",
      "export.cancel": "取消",
      "export.copied": "已複製到剪貼簿",
      "export.done": "已開始下載",
      "lang.label": "繁體中文"
    },
    "en": {
      "toolbar.theme": "Theme",
      "toolbar.open": "Upload",
      "toolbar.export": "Export / Download",
      "toolbar.snippet": "Snippet",
      "toolbar.format": "Indent",
      "toolbar.template": "Load template",
      "toolbar.monaco": "Toggle Monaco",
      "toolbar.translate": "Translate",
      "toolbar.spreadsheet": "Spreadsheet",
      "preview.run": "Refresh preview",
      "export.title": "Export / Download",
      "export.copy": "Copy code",
      "export.native": "Download native extension",
      "export.cancel": "Cancel",
      "export.copied": "Copied to clipboard",
      "export.done": "Download started",
      "lang.label": "English"
    }
  };
  var uiLang = "zh-TW";
  try { uiLang = localStorage.getItem("wvi_ui_lang") || "zh-TW"; } catch (e) {}

  function t(key) {
    var pack = I18N[uiLang] || I18N["zh-TW"];
    return (pack && pack[key]) || (I18N["zh-TW"] && I18N["zh-TW"][key]) || key;
  }
  function applyI18n() {
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var k = el.getAttribute("data-i18n");
      if (k) el.textContent = t(k);
    });
    var bl = $("btnLang");
    if (bl) bl.textContent = t("lang.label");
    document.documentElement.lang = uiLang === "en" ? "en" : "zh-Hant";
  }

  function nativeExtForKey(key) {
    var map = {
      html: "html", css: "css", js1: "js", js2: "js", js3: "js",
      python: "py", python2: "py", python3: "py", python4: "py", python5: "py",
      cmdBat: "bat", powershell: "ps1", swift: "swift", csharp: "cs",
      cpp: "cpp", rust: "rs", dll: "def"
    };
    return map[key] || "txt";
  }
  function nativeNameForKey(key) {
    if (mode === "htmlJs") {
      var hf = HTML_FILES.find(function (x) { return x.id === key; });
      return hf ? hf.name : key + "." + nativeExtForKey(key);
    }
    if (mode === "python") {
      var pf = PY_FILES.find(function (x) { return x.id === key; });
      return pf ? pf.name : key + ".py";
    }
    return key + "." + nativeExtForKey(key);
  }
  function downloadText(filename, text) {
    var blob = new Blob([text], { type: "application/octet-stream" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 500);
  }
  function openExportSheet() {
    var sheet = $("exportSheet");
    if (sheet) sheet.hidden = false;
  }
  function closeExportSheet() {
    var sheet = $("exportSheet");
    if (sheet) sheet.hidden = true;
  }
  function doExport(kind) {
    if (ta) setCurrentText(ta.value);
    var code = currentText();
    var key = currentKey();
    if (kind === "cancel") { closeExportSheet(); return; }
    if (kind === "copy") {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).then(function () {
          alert(t("export.copied"));
        }).catch(function () {
          // fallback
          var area = document.createElement("textarea");
          area.value = code;
          document.body.appendChild(area);
          area.select();
          try { document.execCommand("copy"); alert(t("export.copied")); } catch (e) {}
          area.remove();
        });
      } else {
        var area2 = document.createElement("textarea");
        area2.value = code;
        document.body.appendChild(area2);
        area2.select();
        try { document.execCommand("copy"); alert(t("export.copied")); } catch (e) {}
        area2.remove();
      }
      closeExportSheet();
      return;
    }
    var base = nativeNameForKey(key).replace(/\.[^.]+$/, "") || key;
    var filename = base + "." + kind;
    if (kind === "native") filename = nativeNameForKey(key);
    if (kind === "json") {
      downloadText(base + ".json", JSON.stringify({ file: filename, language: key, content: code }, null, 2));
    } else if (kind === "md") {
      downloadText(base + ".md", "```" + nativeExtForKey(key) + "\n" + code + "\n```\n");
    } else if (kind === "txt") {
      downloadText(base + ".txt", code);
    } else if (kind === "native") {
      downloadText(filename, code);
    } else {
      downloadText(filename, code);
    }
    closeExportSheet();
  }

  var mode = "htmlJs";
  var activeFile = "html";
  var ta = null;
  var lineBox = null;
  var lastIssues = [];
  var pyodideReady = null;
  var pyodideLoading = false;

  function save() {
    try { localStorage.setItem("wvi_drafts_v2", JSON.stringify(content)); } catch (e) {}
  }
  function currentKey() {
    if (mode === "htmlJs") return activeFile;
    if (mode === "python") return activeFile.indexOf("python") === 0 ? activeFile : "python";
    return mode;
  }
  function currentText() { return content[currentKey()] || ""; }
  function setCurrentText(v) { content[currentKey()] = v; save(); }
  function langLabel() {
    var m = LANG_META[currentKey()];
    return m ? m.title : currentKey();
  }

  function updateLineNumbers() {
    if (window.__syncGutter) window.__syncGutter();
  }

  function updateStatus() {
    if (!ta) return;
    var pos = ta.selectionStart || 0;
    var lines = ta.value.slice(0, pos).split("\n");
    var el = $("statusPos"), sz = $("statusSize"), lg = $("statusLang");
    if (el) el.textContent = "Ln " + lines.length + ", Col " + (lines[lines.length - 1].length + 1);
    if (sz) {
      var b = new Blob([ta.value]).size;
      sz.textContent = b < 1024 ? b + " B" : (b / 1024).toFixed(1) + " KB";
    }
    if (lg) lg.textContent = langLabel();
    updateLineNumbers();
  }

  function jumpToLine(line) {
    if (!ta) return;
    var lines = ta.value.split("\n");
    var pos = 0;
    for (var i = 0; i < line - 1 && i < lines.length; i++) pos += lines[i].length + 1;
    ta.focus();
    ta.selectionStart = pos;
    ta.selectionEnd = pos + (lines[line - 1] ? lines[line - 1].length : 0);
    var lh = 20;
    ta.scrollTop = Math.max(0, (line - 3) * lh);
    updateStatus();
  }

  // ---------- Error console (always under editor) ----------
  function ensureConsole() {
    var card = document.querySelector(".editor-card");
    if (!card) return null;
    var box = $("errorConsole");
    if (box) return box;
    box = document.createElement("div");
    box.id = "errorConsole";
    box.style.cssText = "max-height:28vh;overflow:auto;border-top:1px solid #e2e5ea;background:#fff;font-size:12.5px;";
    // insert before preview is sibling - append inside editor-card after status
    var status = $("editorStatus");
    if (status && status.parentElement === card) {
      // after diagnose panel if any
      card.appendChild(box);
    } else {
      card.appendChild(box);
    }
    return box;
  }

  function renderErrorConsole(issues) {
    lastIssues = issues || [];
    updateLineNumbers();
    // Hide duplicate diagnose panel — use single console UI
    var panel = $("diagnosePanel");
    if (panel) {
      panel.classList.remove("active");
      panel.style.display = "none";
    }
    var box = ensureConsole();
    if (!box) return;
    box.innerHTML = "";
    if (!issues.length) {
      box.innerHTML = '<div style="padding:10px 12px;color:#00b894;font-weight:600">✓ 未發現問題</div>';
      return;
    }
    var head = document.createElement("div");
    head.style.cssText = "padding:8px 12px;font-weight:600;background:#fef2f2;color:#b91c1c;border-bottom:1px solid #fecaca;";
    head.textContent = "發現 " + issues.length + " 個問題（點擊跳到該行 · 可選修復）";
    box.appendChild(head);
    issues.forEach(function (it, idx) {
      var row = document.createElement("div");
      row.style.cssText = "padding:10px 12px;border-bottom:1px solid #f1f5f9;background:#fff;";
      var main = document.createElement("button");
      main.type = "button";
      main.style.cssText = "display:block;width:100%;text-align:left;border:1px solid #fecaca;border-radius:10px;padding:10px 12px;background:#fff;cursor:pointer;font-size:12.5px;";
      main.innerHTML = '<span style="color:#dc2626;font-weight:700">L' + it.line + "</span> " +
        (it.message || "") +
        (it.suggestion ? '<div style="color:#94a3b8;margin-top:4px;font-size:11px">' + it.suggestion + "</div>" : "");
      main.addEventListener("click", function () { jumpToLine(it.line); });
      row.appendChild(main);
      var fixes = suggestFixes(it);
      if (fixes.length) {
        var fixBar = document.createElement("div");
        fixBar.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;";
        fixes.forEach(function (fx) {
          var b = document.createElement("button");
          b.type = "button";
          b.textContent = "修復：" + fx.label;
          b.style.cssText = "font-size:12px;padding:6px 10px;border-radius:999px;border:1px solid #93c5fd;background:#eff6ff;color:#1d4ed8;cursor:pointer;";
          b.addEventListener("click", function (e) {
            e.stopPropagation();
            applyFix(it, fx);
          });
          fixBar.appendChild(b);
        });
        row.appendChild(fixBar);
      }
      box.appendChild(row);
    });
  }

  function suggestFixes(it) {
    var fixes = [];
    var code = it.code || "";
    if (code === "E_CSS_BRACE" || code === "E_JS_BRACE" || code === "E_PY_BRACE" || /BRACE/.test(code)) {
      fixes.push({ id: "close_brace", label: "在檔案末尾補 }" });
      fixes.push({ id: "close_brace_line", label: "在該行末尾補 }" });
    }
    if (/PAREN/.test(code)) {
      fixes.push({ id: "close_paren", label: "在檔案末尾補 )" });
    }
    if (code === "W_CSS_SEMI" || /SEMI/.test(code)) {
      fixes.push({ id: "add_semi", label: "在該行末尾加 ;" });
    }
    if (code === "E_PY_COLON" || code === "E_PY_COLON_JUNK") {
      fixes.push({ id: "add_colon", label: "在該行末尾加 :" });
    }
    if (code === "E_HTML_BAD_CLOSE") {
      fixes.push({ id: "fix_close_tag", label: "嘗試修正結束標籤" });
    }
    if (code === "E_HTML_GT") {
      fixes.push({ id: "add_gt", label: "在該行末尾加 >" });
    }
    if (code === "W_CSS_UNKNOWN_PROP") {
      fixes.push({ id: "comment_line", label: "將該行變成註解" });
    }
    return fixes;
  }

  function applyFix(it, fx) {
    if (!ta) return;
    var lines = ta.value.split("\n");
    var li = Math.max(0, (it.line || 1) - 1);
    if (fx.id === "close_brace") {
      ta.value = ta.value.replace(/\s*$/, "") + "\n}\n";
    } else if (fx.id === "close_brace_line") {
      if (lines[li] !== undefined) {
        lines[li] = lines[li].replace(/\s*$/, "") + " }";
        ta.value = lines.join("\n");
      }
    } else if (fx.id === "close_paren") {
      ta.value = ta.value.replace(/\s*$/, "") + ")\n";
    } else if (fx.id === "add_semi") {
      if (lines[li] !== undefined && !/;\s*$/.test(lines[li])) {
        lines[li] = lines[li].replace(/\s*$/, "") + ";";
        ta.value = lines.join("\n");
      }
    } else if (fx.id === "add_colon") {
      if (lines[li] !== undefined && lines[li].indexOf(":") === -1) {
        lines[li] = lines[li].replace(/\s*$/, "") + ":";
        ta.value = lines.join("\n");
      }
    } else if (fx.id === "add_gt") {
      if (lines[li] !== undefined && lines[li].indexOf(">") === -1) {
        lines[li] = lines[li].replace(/\s*$/, "") + ">";
        ta.value = lines.join("\n");
      }
    } else if (fx.id === "comment_line") {
      if (lines[li] !== undefined) {
        if (currentKey() === "css" || currentKey().indexOf("js") === 0)
          lines[li] = "/* " + lines[li] + " */";
        else if (currentKey().indexOf("python") === 0)
          lines[li] = "# " + lines[li];
        else
          lines[li] = "<!-- " + lines[li] + " -->";
        ta.value = lines.join("\n");
      }
    } else if (fx.id === "fix_close_tag") {
      if (lines[li] !== undefined) {
        lines[li] = lines[li].replace(/<\/[^>]*\d[^>]*>/g, function (m) {
          return m.replace(/\d+/g, "");
        });
        ta.value = lines.join("\n");
      }
    }
    setCurrentText(ta.value);
    updateStatus();
    if (window.__syncGutter) window.__syncGutter();
    scheduleDiagnose();
    renderPreview();
    jumpToLine(it.line || 1);
  }


  function loadPyodideOnce() {
    if (pyodideReady) return pyodideReady;
    if (pyodideLoading) return pyodideReady;
    pyodideLoading = true;
    pyodideReady = new Promise(function (resolve) {
      if (window.loadPyodide) {
        window.loadPyodide({ indexURL: "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/" })
          .then(resolve).catch(function () { resolve(null); });
        return;
      }
      var s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js";
      s.onload = function () {
        window.loadPyodide({ indexURL: "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/" })
          .then(resolve).catch(function () { resolve(null); });
      };
      s.onerror = function () { resolve(null); };
      document.head.appendChild(s);
    });
    return pyodideReady;
  }

  async function diagnosePythonReal(text) {
    var issues = [];
    try {
      var py = await loadPyodideOnce();
      if (py) {
        py.globals.set("_src", text);
        try {
          py.runPython("import ast\nast.parse(_src)");
        } catch (e) {
          var msg = String(e.message || e);
          var line = 1;
          var m = msg.match(/line\s+(\d+)/i) || msg.match(/\((\d+)\)/);
          if (m) line = parseInt(m[1], 10) || 1;
          // clean pyodide noise
          msg = msg.replace(/File "<exec>".*/g, "").trim();
          issues.push({
            severity: "error",
            code: "E_PY_AST",
            message: msg.slice(0, 200) || "Python 語法錯誤",
            line: line,
            suggestion: "由 Pyodide / Python AST 解析器檢測"
          });
        }
        return issues;
      }
    } catch (e) {}
    return null; // fall through to rules
  }


  // Offline language diagnostic dictionaries (no network)
  var OFFLINE_DICT = {
    htmlTags: ["html","head","body","div","span","p","a","img","ul","ol","li","table","tr","td","th","thead","tbody","form","input","button","label","select","option","textarea","script","style","link","meta","title","h1","h2","h3","h4","h5","h6","header","footer","nav","main","section","article","aside","video","audio","canvas","svg","iframe","br","hr","strong","em","code","pre"],
    htmlVoid: ["br","hr","img","input","meta","link","area","base","col","embed","source","track","wbr"],
    cssProps: ["color","background","background-color","margin","padding","border","border-radius","display","flex","grid","width","height","font-size","font-family","font-weight","line-height","text-align","position","top","left","right","bottom","z-index","opacity","overflow","box-shadow","transform","transition","gap","align-items","justify-content","flex-direction","min-width","max-width","min-height","max-height","cursor","outline","white-space","object-fit","content"],
    pyKeywords: ["False","None","True","and","as","assert","async","await","break","class","continue","def","del","elif","else","except","finally","for","from","global","if","import","in","is","lambda","nonlocal","not","or","pass","raise","return","try","while","with","yield"],
    jsKeywords: ["break","case","catch","class","const","continue","debugger","default","delete","do","else","export","extends","finally","for","function","if","import","in","instanceof","let","new","return","super","switch","this","throw","try","typeof","var","void","while","with","yield","async","await"]
  };

  function diagnoseRules(text, key) {
    var issues = [];
    var lines = text.split("\n");
    function add(sev, code, msg, line, sug) {
      issues.push({ severity: sev, code: code, message: msg, line: line || 1, suggestion: sug || "" });
    }
    function checkBraces(openCh, closeCh, code) {
      var stack = [];
      for (var i = 0; i < text.length; i++) {
        var ch = text[i];
        if (ch === '"' || ch === "'") {
          var q = ch; i++;
          while (i < text.length && text[i] !== q) { if (text[i] === "\\") i++; i++; }
          continue;
        }
        if (ch === openCh) stack.push(i);
        else if (ch === closeCh) {
          if (!stack.length) {
            add("error", code, "多餘的 " + closeCh, text.slice(0, i).split("\n").length);
            return;
          }
          stack.pop();
        }
      }
      if (stack.length) {
        add("error", code, "未閉合的 " + openCh, text.slice(0, stack[stack.length - 1]).split("\n").length);
      }
    }

    if (key === "html") {
      var tagRe = /<\/?([A-Za-z0-9][\w:-]*)\b[^>]*>/g;
      var openStack = [];
      var mm;
      while ((mm = tagRe.exec(text)) !== null) {
        var full = mm[0];
        var name = mm[1].toLowerCase();
        var line = text.slice(0, mm.index).split("\n").length;
        // tag name must start with letter
        if (!/^[a-zA-Z]/.test(mm[1]) || /\d/.test(mm[1].replace(/[:-]/g,"")) && !/^[a-zA-Z][\w:-]*$/.test(mm[1])) {
          // numeric in tag like 1button or button1 as tag name
        }
        if (/^\/?[0-9]/.test(mm[1]) || /[0-9]/.test(mm[1]) && !/h[1-6]/i.test(mm[1])) {
          // allow h1-h6 only for digits in tags
          if (!/^h[1-6]$/i.test(mm[1])) {
            add("error", "E_HTML_BAD_TAG", "非法標籤名「" + mm[1] + "」", line, "標籤名只能字母開頭，不可含隨意數字");
          }
        }
        if (OFFLINE_DICT.htmlTags.indexOf(name.replace(/^\/?/, "")) === -1 && OFFLINE_DICT.htmlTags.indexOf(name) === -1) {
          var pure = name.replace(/^\//, "");
          if (OFFLINE_DICT.htmlTags.indexOf(pure) === -1 && !/^h[1-6]$/.test(pure) && pure.length < 20) {
            add("warning", "W_HTML_UNKNOWN_TAG", "非標準標籤「" + pure + "」", line, "請確認是否自訂元素或拼寫錯誤");
          }
        }
        if (full.charAt(1) === "/") {
          // closing
          var cn = name;
          if (openStack.length && openStack[openStack.length - 1] === cn) openStack.pop();
        } else if (!/\/>$/.test(full) && OFFLINE_DICT.htmlVoid.indexOf(name) === -1) {
          openStack.push(name);
        }
      }
      // broken close like </1button>
      lines.forEach(function (line, idx) {
        var ln = idx + 1;
        var badClose = line.match(/<\/[^>]*\d[^>]*>/g);
        if (badClose) {
          badClose.forEach(function (b) {
            if (!/<\/h[1-6]>/i.test(b)) {
              add("error", "E_HTML_BAD_CLOSE", "非法結束標籤 " + b, ln, "例如應為 </button> 而非 </1button>");
            }
          });
        }
        // type="button1" style issues - attribute value ok; flag tag with number in name mid-parse
        if (/<(button|div|span|p|a)\d/i.test(line)) {
          add("error", "E_HTML_TAG_DIGIT", "標籤名含非法數字", ln);
        }
        // unclosed <
        if (/<[^>]*$/.test(line) && line.indexOf(">") === -1 && line.indexOf("<") !== -1) {
          add("error", "E_HTML_UNCLOSED_BRACKET", "本行標籤可能缺少 >", ln);
        }
        if (((line.match(/"/g) || []).length % 2) === 1) add("warning", "W_HTML_QUOTE", "引號可能未成對", ln);
        // trailing text after structural open tags
        if (/<(html|head|body)[\s>]/i.test(line)) {
          var tr = line.match(/>(\s*)([A-Za-z0-9]{1,24})\s*$/);
          if (tr && tr[2]) add("error", "E_HTML_TRAILING_TEXT", "標籤後多餘文字「" + tr[2] + "」", ln);
        }
      });
        } else if (key === "css") {
      checkBraces("{", "}", "E_CSS_BRACE");
      lines.forEach(function (line, idx) {
        var t = line.trim();
        if (!t || t.indexOf("/*") === 0 || t[0] === "*" || t.indexOf("{") !== -1 || t.indexOf("}") !== -1 || t.indexOf("@") === 0) return;
        if (t.indexOf(":") !== -1) {
          var prop = t.split(":")[0].trim().toLowerCase();
          if (prop && OFFLINE_DICT.cssProps.indexOf(prop) === -1 && prop.indexOf("-") !== 0) {
            add("warning", "W_CSS_UNKNOWN_PROP", "可能非標準屬性「" + prop + "」", idx + 1);
          }
          if (t.indexOf(";") === -1) add("warning", "W_CSS_SEMI", "可能缺少分號", idx + 1);
        }
      });
    } else if (key === "js1" || key === "js2" || key === "js3") {
      try { new Function(text); }
      catch (err) {
        var line = 1;
        var lm = String(err.stack || "").match(/<anonymous>:(\d+)/) || String(err.message).match(/line\s+(\d+)/i);
        if (lm) line = parseInt(lm[1], 10) || 1;
        add("error", "E_JS_SYNTAX", err.message, line, "瀏覽器 JS 引擎語法檢查");
      }
      checkBraces("{", "}", "E_JS_BRACE");
    } else if (key === "python") {
      lines.forEach(function (line, idx) {
        var ln = idx + 1, t = line.trim();
        if (!t || t[0] === "#") return;
        if (/\b(def|if|for|while|class)(\d+)/.test(t)) {
          var km = t.match(/\b(def|if|for|while|class)\d+/);
          add("error", "E_PY_KEYWORD_GLUE", "關鍵字與數字黏在一起：「" + (km && km[0]) + "」", ln);
        }
        if (/^def\d/.test(t) || /^def[^ \t(#]/.test(t)) add("error", "E_PY_DEF", "無效 def 語法", ln, "應為 def name():");
        if (/^def\s+\w+\s*\([^)]*\)\s*:\s*\d/.test(t)) add("error", "E_PY_DEF_TRAIL", "冒號後多餘內容", ln);
        if (/:\s*\d+/.test(t) && t.indexOf("#") === -1) add("error", "E_PY_COLON_JUNK", "冒號後不應跟數字", ln);
        if (/^(def|class|if|elif|else|for|while|try|except|finally|with)\b/.test(t) && t.indexOf(":") === -1)
          add("error", "E_PY_COLON", "缺少結尾冒號 :", ln);
        if (/\bif\b/.test(t) && /name/.test(t) && /main/.test(t) && !/if\s+__name__\s*==\s*["']__main__["']\s*:/.test(t))
          add("error", "E_PY_MAIN", "if __name__ 寫法不正確", ln, "if __name__ == \"__main__\":");
        if (/^print\s+[^\s(]/.test(t)) add("error", "E_PY3_PRINT", "需使用 print(...)", ln);
      });
      checkBraces("(", ")", "E_PY_PAREN");
      checkBraces("[", "]", "E_PY_BRACKET");
    } else if (key === "cmdBat") {
      var op = (text.match(/\(/g) || []).length, cp = (text.match(/\)/g) || []).length;
      if (op !== cp) add("error", "E_BAT_PAREN", "括號數量不匹配", 1);
      lines.forEach(function (line, idx) {
        if (((line.match(/"/g) || []).length % 2) === 1) add("warning", "W_BAT_QUOTE", "引號未成對", idx + 1);
      });
    } else if (key === "powershell") {
      checkBraces("{", "}", "E_PS_BRACE");
      lines.forEach(function (line, idx) {
        if (((line.match(/"/g) || []).length % 2) === 1) add("warning", "W_PS_QUOTE", "引號未成對", idx + 1);
      });
    } else if (key === "swift") {
      checkBraces("{", "}", "E_SWIFT_BRACE");
      lines.forEach(function (line, idx) {
        var t = line.trim();
        if (/^func\d/.test(t) || /^func[^ \t(]/.test(t)) add("error", "E_SWIFT_FUNC", "無效 func", idx + 1);
      });
    } else if (key === "csharp") {
      checkBraces("{", "}", "E_CS_BRACE");
      if (/Console\./.test(text) && !/using\s+System\s*;/.test(text)) add("warning", "W_CS_USING", "缺少 using System;", 1);
    } else if (key === "cpp") {
      checkBraces("{", "}", "E_CPP_BRACE");
      if (/(cout|cin)\b/.test(text) && !/#include\s*<iostream>/.test(text)) add("warning", "W_CPP_IOSTREAM", "缺少 #include <iostream>", 1);
      lines.forEach(function (line, idx) {
        var t = line.trim();
        if (/^(return|cout|cin|int)\b/.test(t) && !/;\s*$/.test(t) && t.indexOf("{") === -1)
          add("warning", "W_CPP_SEMI", "可能缺少分號", idx + 1);
      });
    } else if (key === "rust") {
      checkBraces("{", "}", "E_RS_BRACE");
      if (!/\bfn\s+main\s*\(/.test(text) && text.trim()) add("warning", "W_RS_MAIN", "未找到 fn main()", 1);
      lines.forEach(function (line, idx) {
        if (/^fn\d/.test(line.trim())) add("error", "E_RS_FN", "無效 fn 語法", idx + 1);
      });
    } else if (key === "dll") {
      if (!/EXPORTS/i.test(text)) add("warning", "W_DLL_EXPORTS", "缺少 EXPORTS", 1);
    }
    return issues;
  }

  async function diagnose() {
    var text = currentText();
    var key = currentKey();
    var issues = (window.WVI_LINT && window.WVI_LINT.lint)
      ? window.WVI_LINT.lint(key, text)
      : (typeof diagnoseRules === "function" ? diagnoseRules(text, key) : []);
    renderErrorConsole(issues);
    if (window.__syncGutter) window.__syncGutter();
    // also sync diagnose panel if open
    var body = $("diagnoseBody");
    if (body && $("diagnosePanel") && $("diagnosePanel").classList.contains("active")) {
      if (!issues.length) body.innerHTML = '<div class="diag-empty" style="color:#00b894">✓ 未發現問題</div>';
      else {
        body.innerHTML = "";
        issues.forEach(function (it) {
          var div = document.createElement("div");
          div.className = "diag-item error";
          div.style.cssText = "padding:8px;margin:4px 0;border-left:3px solid #e17055;cursor:pointer;";
          div.innerHTML = "<b>L" + it.line + "</b> " + it.message;
          div.addEventListener("click", function () { jumpToLine(it.line); });
          body.appendChild(div);
        });
      }
    }
    return issues;
  }

  var diagTimer = null;
  function scheduleDiagnose() {
    clearTimeout(diagTimer);
    diagTimer = setTimeout(function () { diagnose(); }, 350);
  }

  // ---------- Canvas preview for non-HTML ----------
  function extractPrints(text, key) {
    var outs = [];
    var lines = text.split("\n");
    lines.forEach(function (line) {
      var t = line.trim();
      var m;
      if (key === "python") {
        m = t.match(/^print\s*\(\s*f?["']([^"']*)["']/);
        if (m) outs.push(m[1]);
        m = t.match(/^print\s*\(\s*f?["']([^"']*)["']\s*$/);
      } else if (key === "cmdBat") {
        m = t.match(/^echo\s+(.+)/i);
        if (m) outs.push(m[1].replace(/%\w+%/g, "…"));
      } else if (key === "powershell") {
        m = t.match(/Write-Host\s+["']([^"']*)["']/i);
        if (m) outs.push(m[1]);
      } else if (key === "swift" || key === "rust") {
        m = t.match(/print(?:ln!)?\s*\(\s*"([^"]*)"/);
        if (m) outs.push(m[1]);
      } else if (key === "csharp") {
        m = t.match(/WriteLine\s*\(\s*"([^"]*)"/);
        if (m) outs.push(m[1]);
      } else if (key === "cpp") {
        m = t.match(/cout\s*<<\s*"([^"]*)"/);
        if (m) outs.push(m[1]);
      }
    });
    if (!outs.length) outs.push("(無偵測到輸出語句)");
    return outs;
  }

  function renderCanvasPreview() {
    var wrap = $("previewFrameWrap");
    var iframe = $("previewFrame");
    if (!wrap) return;
    var key = currentKey();
    var text = currentText();
    var meta = LANG_META[key] || { title: key, color: "#2563eb" };
    var outputs = extractPrints(text, key);
    var lineCount = text.split("\n").length;
    var errN = lastIssues.length;

    // Hide iframe, show canvas
    if (iframe) iframe.style.display = "none";
    var canvas = $("langCanvas");
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.id = "langCanvas";
      canvas.style.cssText = "width:100%;height:100%;display:block;background:#0f172a;";
      wrap.appendChild(canvas);
    }
    canvas.style.display = "block";

    var dpr = window.devicePixelRatio || 1;
    var w = wrap.clientWidth || 320;
    var h = wrap.clientHeight || 220;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    var ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // background
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, w, h);

    // header bar
    ctx.fillStyle = meta.color;
    ctx.fillRect(0, 0, w, 40);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 15px system-ui,sans-serif";
    ctx.fillText(meta.title + " 執行預覽 (Canvas)", 14, 26);

    // stats
    ctx.fillStyle = "#94a3b8";
    ctx.font = "12px ui-monospace,monospace";
    ctx.fillText("行數 " + lineCount + "  ·  字元 " + text.length + "  ·  問題 " + errN, 14, 60);

    // terminal window
    var tx = 12, ty = 72, tw = w - 24, th = h - 84;
    ctx.fillStyle = "#020617";
    roundRect(ctx, tx, ty, tw, th, 10);
    ctx.fill();
    ctx.strokeStyle = "#1e293b";
    ctx.stroke();

    ctx.fillStyle = "#22c55e";
    ctx.font = "12px ui-monospace,monospace";
    ctx.fillText("$ run " + meta.title.toLowerCase(), tx + 12, ty + 22);

    var y = ty + 44;
    ctx.font = "13px ui-monospace,monospace";
    outputs.forEach(function (line) {
      if (y > ty + th - 16) return;
      ctx.fillStyle = "#e2e8f0";
      ctx.fillText("› " + String(line).slice(0, 48), tx + 12, y);
      y += 20;
    });

    if (errN > 0) {
      ctx.fillStyle = "#f87171";
      ctx.fillText("⚠ " + errN + " 個診斷問題 — 見上方錯誤列表", tx + 12, Math.min(y + 12, ty + th - 12));
    } else {
      ctx.fillStyle = "#4ade80";
      ctx.fillText("✓ 診斷通過（靜態 / 引擎檢查）", tx + 12, Math.min(y + 12, ty + th - 12));
    }
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function buildHtmlDoc() {
    var css = content.css || "";
    var htmlDoc = content.html || "";
    var js1 = content.js1 || "", js2 = content.js2 || "", js3 = content.js3 || "";
    var js = [js1, js2, js3].filter(Boolean).join("\n;\n");
    // block non same-dir assets
    htmlDoc = htmlDoc.replace(/<link[^>]+href=["']([^"']+)["'][^>]*>/gi, function (m, href) {
      var h = String(href).replace(/^\.\//, "").split("?")[0];
      if (h === "style.css") return m;
      return "<!-- blocked external css: " + href + " -->";
    });
    htmlDoc = htmlDoc.replace(/<script[^>]+src=["']([^"']+)["'][^>]*>\s*<\/script>/gi, function (m, src) {
      var h = String(src).replace(/^\.\//, "").split("?")[0];
      if (h === "script1.js" || h === "script2.js" || h === "script3.js") return m;
      return "<!-- blocked external js: " + src + " -->";
    });
    // Move stray tags after </html> or outside body back into body
    try {
      var stray = htmlDoc.match(/<\/html>\s*([\s\S]+)$/i);
      if (stray && stray[1].trim()) {
        var extra = stray[1].trim();
        htmlDoc = htmlDoc.replace(/<\/html>[\s\S]*$/i, "");
        if (/<\/body>/i.test(htmlDoc)) htmlDoc = htmlDoc.replace(/<\/body>/i, "\n" + extra + "\n</body>");
        else htmlDoc += "\n" + extra;
        htmlDoc += "\n</html>";
      }
    } catch (e) {}

    htmlDoc = htmlDoc.replace(/<link[^>]+href=["']style\.css["'][^>]*>/gi, "");
    htmlDoc = htmlDoc.replace(/<script\s+src=["']script\d\.js["']\s*>\s*<\/script>/gi, "");
    if (htmlDoc.indexOf("<title") === -1) {
      if (htmlDoc.indexOf("</head>") !== -1)
        htmlDoc = htmlDoc.replace("</head>", "<title>預覽頁面</title></head>");
      else if (htmlDoc.indexOf("<head>") !== -1)
        htmlDoc = htmlDoc.replace("<head>", "<head><title>預覽頁面</title>");
    }
    if (htmlDoc.indexOf("</head>") !== -1)
      htmlDoc = htmlDoc.replace("</head>", "<style>" + css + "</style></head>");
    else htmlDoc = "<style>" + css + "</style>" + htmlDoc;
    var mode0 = window.__wviPreviewMode || "browse";
    var pick = "<script>(function(){\n"
      + "var MODE='" + mode0 + "';\n"
      + "window.__wviMode=MODE;\n"
      + "window.addEventListener('message',function(e){if(e.data&&e.data.type==='wvi-set-mode'){MODE=e.data.mode;window.__wviMode=MODE;}});\n"
      + "var st=document.createElement('style');\n"
      + "st.textContent='html,body{margin:0;padding:8px;min-height:100%;box-sizing:border-box}body{position:relative;overflow:auto}"
      + ".__pick{outline:2px solid #2563eb!important;outline-offset:2px}"
      + ".__dragging{opacity:.9;z-index:99999!important;outline:2px dashed #f59e0b!important}"
      + "[data-wvi-mode=browse] *{cursor:auto}"
      + "[data-wvi-mode=edit] *{cursor:pointer}"
      + "[data-wvi-mode=move] *{cursor:grab}'\n"
      + "document.documentElement.appendChild(st);\n"
      + "function setModeAttr(){document.documentElement.setAttribute('data-wvi-mode',MODE);}\n"
      + "setModeAttr();\n"
      + "var pressT=null,drag=null,sx=0,sy=0,ol=0,ot=0,moved=false,long=false;\n"
      + "function pt(e){if(e.touches&&e.touches[0])return{x:e.touches[0].clientX,y:e.touches[0].clientY};if(e.changedTouches&&e.changedTouches[0])return{x:e.changedTouches[0].clientX,y:e.changedTouches[0].clientY};return{x:e.clientX,y:e.clientY};}\n"
      + "function clamp(el){var r=el.getBoundingClientRect();var br=document.body.getBoundingClientRect();var left=parseFloat(el.style.left)||0;var top=parseFloat(el.style.top)||0;"
      + "var maxL=Math.max(0, document.documentElement.clientWidth - el.offsetWidth - 4);"
      + "var maxT=Math.max(0, Math.max(document.documentElement.scrollHeight, document.body.scrollHeight, 400) - el.offsetHeight - 4);"
      + "if(left<0)left=0;if(top<0)top=0;if(left>maxL)left=maxL;if(top>maxT)top=maxT;"
      + "el.style.left=left+'px';el.style.top=top+'px';}\n"
      + "function sel(t){document.querySelectorAll('.__pick').forEach(function(n){n.classList.remove('__pick');});t.classList.add('__pick');\n"
      + "parent.postMessage({type:'wvi-pick',tag:t.tagName,id:t.id||'',text:(t.innerText||t.value||'').slice(0,80),href:t.getAttribute('href')||'',onclick:t.getAttribute('onclick')||'',left:t.style.left||'',top:t.style.top||'',width:t.style.width||'',position:t.style.position||'',bg:t.style.backgroundColor||'',color:t.style.color||''},'*');}\n"
      + "function arm(e){if(MODE!=='move')return;var t=e.target;if(!t||t===document.body||t===document.documentElement)return;long=false;moved=false;var p=pt(e);sx=p.x;sy=p.y;clearTimeout(pressT);\n"
      + "pressT=setTimeout(function(){long=true;drag=t;try{e.preventDefault();}catch(err){}var cs=window.getComputedStyle(t);if(!t.style.position||cs.position==='static'){t.style.position='absolute';}ol=parseFloat(t.style.left);if(isNaN(ol))ol=t.offsetLeft;ot=parseFloat(t.style.top);if(isNaN(ot))ot=t.offsetTop;t.style.left=ol+'px';t.style.top=ot+'px';t.classList.add('__dragging');if(navigator.vibrate)try{navigator.vibrate(20);}catch(err){}},400);}\n"
      + "function move(e){if(MODE!=='move')return;if(pressT&&!long){var p=pt(e);if(Math.abs(p.x-sx)>10||Math.abs(p.y-sy)>10){clearTimeout(pressT);pressT=null;}}if(!drag||!long)return;e.preventDefault();e.stopPropagation();moved=true;var p=pt(e);drag.style.left=(ol+(p.x-sx))+'px';drag.style.top=(ot+(p.y-sy))+'px';clamp(drag);}\n"
      + "function end(e){clearTimeout(pressT);pressT=null;if(drag&&long&&MODE==='move'){if(moved){clamp(drag);parent.postMessage({type:'wvi-drag',id:drag.id||'',tag:drag.tagName,left:drag.style.left,top:drag.style.top,position:drag.style.position||'absolute'},'*');}drag.classList.remove('__dragging');}drag=null;long=false;moved=false;}\n"
      + "document.addEventListener('mousedown',function(e){if(MODE==='move')arm(e);},{capture:true});\n"
      + "document.addEventListener('mousemove',move,{capture:true});\n"
      + "document.addEventListener('mouseup',end,{capture:true});\n"
      + "document.addEventListener('touchstart',function(e){if(MODE==='move')arm(e);},{capture:true,passive:false});\n"
      + "document.addEventListener('touchmove',move,{capture:true,passive:false});\n"
      + "document.addEventListener('touchend',end,{capture:true});\n"
      + "document.addEventListener('click',function(e){if(MODE==='browse')return;var t=e.target;if(!t||t===document.body)return;e.preventDefault();e.stopPropagation();if(MODE==='edit'){sel(t);} },true);\n"
      + "document.addEventListener('contextmenu',function(e){if(MODE!=='browse')e.preventDefault();},true);\n"
      + "})();</" + "script>";
    var tag = "<script>" + js + "</" + "script>";
    if (htmlDoc.indexOf("</body>") !== -1) htmlDoc = htmlDoc.replace("</body>", tag + pick + "</body>");
    else htmlDoc += tag + pick;
    return htmlDoc;
  }

  window.__previewZoom = 1;
  window.__wviPreviewMode = "browse"; // browse | edit | move

  function applyPreviewZoom() {
    scaleMobileFrame();
    scaleDesktopFrame();
  }
  function scaleDesktopFrame() {
    var body = $("desktopPaneBody");
    var frame = $("deviceFrame");
    if (!body || !frame) return;
    var iw = 1920, ih = 1080;
    frame.style.width = iw + "px";
    frame.style.height = ih + "px";
    frame.style.transformOrigin = "top left";
    frame.style.position = "relative";
    var iframe = frame.querySelector("iframe") || $("previewFrame");
    if (iframe) {
      iframe.style.width = iw + "px";
      iframe.style.height = ih + "px";
      iframe.style.border = "none";
      iframe.style.display = "block";
    }
    var aw = body.clientWidth - 4;
    var base = aw > 0 ? Math.min(1, aw / iw) : 0.15;
    var z = window.__previewZoom || 1;
    var s = base * z;
    frame.style.transform = "scale(" + s + ")";
    frame.style.marginBottom = (ih * s - ih) + "px";
    frame.style.marginRight = (iw * s - iw) + "px";
  }
  function scaleMobileFrame() {
    var body = $("mobilePaneBody");
    var frame = $("deviceFrameMobile");
    if (!body || !frame) return;
    var iw = 402, ih = 874;
    frame.style.width = iw + "px";
    frame.style.height = ih + "px";
    frame.style.transformOrigin = "top left";
    var iframe = frame.querySelector("iframe");
    if (iframe) {
      iframe.style.width = iw + "px";
      iframe.style.height = ih + "px";
      iframe.style.border = "none";
      iframe.style.display = "block";
    }
    var aw = body.clientWidth - 4;
    var base = aw > 0 ? Math.min(1, aw / iw) : 0.2;
    var z = window.__previewZoom || 1;
    var s = base * z;
    frame.style.transform = "scale(" + s + ")";
    frame.style.marginBottom = (ih * s - ih) + "px";
    frame.style.marginRight = (iw * s - iw) + "px";
  }

  function renderPreview() {
    var iframe = $("previewFrame");
    var iframeM = $("previewFrameMobile");
    var canvas = $("langCanvas");
    if (mode === "htmlJs") {
      if (canvas) canvas.style.display = "none";
      var doc = buildHtmlDoc();
      if (iframe) { iframe.style.display = "block"; iframe.srcdoc = doc; }
      if (iframeM) iframeM.srcdoc = doc;
      setTimeout(function(){ scaleMobileFrame(); scaleDesktopFrame(); }, 60);
    } else {
      if (iframe) iframe.style.display = "none";
      var tip = "<html><body style='margin:0;background:#0f172a;color:#e2e8f0;font:14px system-ui;display:flex;align-items:center;justify-content:center;height:100vh;text-align:center;padding:16px'>請用下方 <b>Console</b> 按「執行」運行<br/><span style=color:#94a3b8>Python 使用 Pyodide 真實執行</span></body></html>";
      if (iframeM) iframeM.srcdoc = tip;
      if ($("desktopPaneBody")) {
        var host = $("desktopPaneBody");
        host.innerHTML = "";
        var fr = document.createElement("iframe");
        fr.id = "previewFrame";
        fr.style.cssText = "width:100%;height:100%;border:none;background:#0f172a";
        fr.srcdoc = tip;
        host.appendChild(fr);
      }
      // no canvas screenshot
      var canvas = $("langCanvas");
      if (canvas) canvas.style.display = "none";
      showConsoleForMode();
    }
  }

  window.addEventListener("message", function (ev) {
    var d = ev.data;
    if (!d) return;
    if (d.type === "wvi-pick") {
      if ((window.__wviPreviewMode || "browse") !== "edit") return;
      var bar = $("propsBar");
      if (bar) { bar.classList.add("active"); bar.style.display = "flex"; }
      if ($("propsTag")) $("propsTag").textContent = "<" + String(d.tag || "el").toLowerCase() + ">";
      if ($("propId")) $("propId").value = d.id || "";
      if ($("propText")) $("propText").value = d.text || "";
      if ($("propHref")) $("propHref").value = d.href || "";
      if ($("propOnclick")) $("propOnclick").value = d.onclick || "";
      if ($("propLeft")) $("propLeft").value = d.left || "";
      if ($("propTop")) $("propTop").value = d.top || "";
      if ($("propWidth")) $("propWidth").value = d.width || "";
      if ($("propPos")) $("propPos").value = d.position || "";
      window.__picked = d;
      return;
    }
    if (d.type === "wvi-drag") {
      applyStyleToHtml(d);
    }
  });

  function applyStyleToHtml(d) {
    if (!d) return;
    var htmlSrc = content.html || "";
    function setStyle(open, key, val) {
      if (!val) return open;
      var re = new RegExp("style=(\"|\')([^\"\']*)(\"|\')", "i");
      if (re.test(open)) {
        return open.replace(re, function (m, q1, st, q2) {
          var parts = st.split(";").map(function (s) { return s.trim(); }).filter(Boolean);
          var found = false;
          parts = parts.map(function (p) {
            if (p.toLowerCase().indexOf(key + ":") === 0) { found = true; return key + ":" + val; }
            return p;
          });
          if (!found) parts.push(key + ":" + val);
          return "style=" + q1 + parts.join(";") + q2;
        });
      }
      return open + ' style="' + key + ":" + val + '"';
    }
    var tag = d.tag || "div";
    if (d.id) {
      var re = new RegExp("(<(?:" + tag + ")\\b[^>]*\\bid=[\"']" + d.id.replace(/[.*+?^${}()|[\\]\\]/g, "\\$&") + "[\"'][^>]*)(/?>)", "i");
      htmlSrc = htmlSrc.replace(re, function (m, open, end) {
        var o = open;
        o = setStyle(o, "position", d.position || "absolute");
        o = setStyle(o, "left", d.left);
        o = setStyle(o, "top", d.top);
        return o + end;
      });
    }
    content.html = htmlSrc;
    save();
    if (activeFile === "html" && ta) { ta.value = htmlSrc; setCurrentText(htmlSrc); }
  }


  function showConsoleForMode() {
    var card = $("consoleCard");
    if (!card) return;
    if (mode === "htmlJs" || mode === "translate" || mode === "spreadsheet" || mode === "zip" || mode === "dll") {
      card.classList.remove("active");
      return;
    }
    card.classList.add("active");
    var canvas = $("langCanvas");
    if (canvas) canvas.style.display = "none";
    // Python: hide dual preview panes, only console
    var prev = document.querySelector(".preview-card");
    if (prev) {
      if (mode === "python") prev.style.display = "none";
      else prev.style.display = "";
    }
    if ($("consoleLang")) $("consoleLang").textContent = langLabel() + " Console";
  }

  function runCurrentCode() {
    var out = $("consoleOut");
    if (!out) return;
    var text = currentText();
    var key = currentKey();
    out.textContent = "";
    function log(s) { out.textContent += s + "\n"; }
    if (key === "python" || (mode === "python")) {
      log("$ python (Pyodide) · 多檔專案");
      log("載入中…");
      var fileOut = $("fileOutPanel");
      if (fileOut) fileOut.value = "";
      (async function () {
        try {
          if (!window.__pyodide) {
            if (!window.loadPyodide) {
              await new Promise(function (resolve, reject) {
                var s = document.createElement("script");
                s.src = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js";
                s.onload = resolve; s.onerror = reject;
                document.head.appendChild(s);
              });
            }
            window.__pyodide = await loadPyodide({ indexURL: "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/" });
          }
          var py = window.__pyodide;
          py.setStdout({ batched: function (s) { log(s); } });
          py.setStderr({ batched: function (s) { log("[err] " + s); } });

          // Write all 5 py files into virtual FS
          var files = {
            "main.py": content.python || "",
            "fetch_apple.py": content.python2 || "",
            "spec_utils.py": content.python3 || "",
            "script4.py": content.python4 || "",
            "script5.py": content.python5 || ""
          };
          // also map active name
          PY_FILES.forEach(function (f) {
            files[f.name] = content[f.id] || "";
          });
          for (var fn in files) {
            if (files.hasOwnProperty(fn)) {
              py.FS.writeFile(fn, files[fn]);
              log("[fs] 寫入 " + fn + " (" + files[fn].length + " bytes)");
            }
          }

          // Patch open() to mirror writes into fileOutPanel
          await py.runPythonAsync(
            "import builtins, io\n" +
            "_real_open = builtins.open\n" +
            "_wvi_writes = {}\n" +
            "class _WviFile:\n" +
            "    def __init__(self, path, mode, backing):\n" +
            "        self.path = path; self.mode = mode; self.buf = backing\n" +
            "    def write(self, data):\n" +
            "        self.buf.write(data)\n" +
            "        _wvi_writes[self.path] = _wvi_writes.get(self.path, '') + str(data)\n" +
            "        return len(data)\n" +
            "    def read(self, n=-1):\n" +
            "        return self.buf.read(n)\n" +
            "    def close(self):\n" +
            "        try: self.buf.close()\n" +
            "        except Exception: pass\n" +
            "    def __enter__(self): return self\n" +
            "    def __exit__(self, *a): self.close()\n" +
            "def open(path, mode='r', *a, **k):\n" +
            "    p = str(path)\n" +
            "    if 'w' in mode or 'a' in mode:\n" +
            "        b = io.StringIO()\n" +
            "        if 'a' in mode and p in _wvi_writes: b.write(_wvi_writes[p])\n" +
            "        f = _WviFile(p, mode, b)\n" +
            "        return f\n" +
            "    return _real_open(path, mode, *a, **k)\n" +
            "builtins.open = open\n"
          );

          // Determine entry file
          var entry = "main.py";
          var act = PY_FILES.find(function (f) { return f.id === activeFile; });
          if (act) entry = act.name;
          log("▶ 執行 " + entry);
          await py.runPythonAsync(
            "import runpy, sys\n" +
            "sys.path.insert(0, '.')\n" +
            "runpy.run_path('" + entry.replace(/'/g, "\\'") + "', run_name='__main__')\n"
          );
          // Collect virtual writes
          var writes = py.runPython("_wvi_writes");
          try {
            var jsWrites = writes.toJs ? writes.toJs() : writes;
            var text = "";
            if (jsWrites && typeof jsWrites === "object") {
              var keys = jsWrites.keys ? Array.from(jsWrites.keys()) : Object.keys(jsWrites);
              keys.forEach(function (k) {
                var val = jsWrites.get ? jsWrites.get(k) : jsWrites[k];
                text += "===== " + k + " =====\\n" + val + "\\n\\n";
              });
            }
            if (fileOut) fileOut.value = text || "(今次冇用 open(..., 'w') 寫檔)";
          } catch (e2) {
            if (fileOut) fileOut.value = "(無法讀取虛擬寫入: " + e2 + ")";
          }
          await new Promise(function (r) { setTimeout(r, 30); });
          log("--- done ---");
        } catch (e) {
          log("Error: " + (e.message || e));
          log("--- failed ---");
        }
      })();
      return;
    
    } else if (key === "js1" || key === "js2" || key === "js3") {
      log("$ node");
      try {
        var logs = [];
        Function("console", text)({ log: function () { logs.push([].slice.call(arguments).join(" ")); } });
        logs.forEach(log);
        if (!logs.length) log("(無 console.log)");
      } catch (e) { log("Error: " + e.message); }
      log("--- done ---");
    } else {
      log("$ run " + key);
      extractPrints(text, key).forEach(log);
      log("--- done (靜態模擬) ---");
    }
  }

  function buildEditorShell() {
    var host = $("editorContainer");
    if (!host) return;
    host.innerHTML = "";
    host.style.cssText = "display:flex;flex-direction:row;padding:0;overflow:hidden;position:relative;width:100%;height:100%;";

    var LINE_H = 22;
    var PAD_Y = 12;
    var FONT = "14px ui-monospace, SF Mono, Consolas, monospace";

    lineBox = document.createElement("div");
    lineBox.id = "lineNumbers";
    lineBox.style.cssText = "margin:0;padding:" + PAD_Y + "px 8px;min-width:48px;text-align:right;background:#1e1e2e;color:#6c7086;font:" + FONT + ";line-height:" + LINE_H + "px;overflow:hidden;user-select:none;box-sizing:border-box;";

    var editWrap = document.createElement("div");
    editWrap.style.cssText = "flex:1;position:relative;overflow:hidden;background:#1e1e2e;";

    var hl = document.createElement("pre");
    hl.id = "codeHighlight";
    hl.style.cssText = "margin:0;padding:" + PAD_Y + "px 12px;position:absolute;inset:0;overflow:hidden;font:" + FONT + ";line-height:" + LINE_H + "px;white-space:pre;word-wrap:normal;color:#cdd6f4;pointer-events:none;box-sizing:border-box;";

    ta = document.createElement("textarea");
    ta.id = "codeEditor";
    ta.spellcheck = false;
    ta.wrap = "off";
    ta.style.cssText = "position:absolute;inset:0;width:100%;height:100%;padding:" + PAD_Y + "px 12px;border:none;resize:none;background:transparent;color:transparent;caret-color:#cdd6f4;font:" + FONT + ";line-height:" + LINE_H + "px;outline:none;box-sizing:border-box;white-space:pre;overflow:auto;tab-size:2;z-index:1;";
    ta.value = currentText();

    function syncGutter() {
      if (!lineBox || !ta) return;
      var n = Math.max((ta.value || "").split("\n").length, 1);
      var html = "";
      for (var i = 1; i <= n; i++) {
        var bad = lastIssues.some(function (x) { return x.line === i; });
        html += '<div style="height:' + LINE_H + "px;color:" + (bad ? "#f38ba8" : "#6c7086") + '">' + (bad ? "●" : "") + i + "</div>";
      }
      html += '<div style="height:' + PAD_Y + 'px"></div>';
      lineBox.innerHTML = html;
      lineBox.scrollTop = ta.scrollTop;
    }
    function syncHighlight() {
      if (!hl || !ta) return;
      var key = currentKey();
      var painted = (window.WVI_HL && window.WVI_HL.paint)
        ? window.WVI_HL.paint(ta.value, key)
        : ta.value.replace(/&/g,"&amp;").replace(/</g,"&lt;");
      hl.innerHTML = painted + "\n";
      hl.scrollTop = ta.scrollTop;
      hl.scrollLeft = ta.scrollLeft;
    }
    function syncAll() {
      syncGutter();
      syncHighlight();
    }
    window.__syncGutter = syncAll;

    // Auto-indent like VS Code
    ta.addEventListener("keydown", function (e) {
      if (e.key === "Tab") {
        e.preventDefault();
        var s = ta.selectionStart, en = ta.selectionEnd, v = ta.value;
        if (e.shiftKey) {
          var ls = v.lastIndexOf("\n", s - 1) + 1;
          if (v.slice(ls, ls + 2) === "  ") {
            ta.value = v.slice(0, ls) + v.slice(ls + 2);
            ta.selectionStart = ta.selectionEnd = s - 2;
          }
        } else {
          ta.value = v.slice(0, s) + "  " + v.slice(en);
          ta.selectionStart = ta.selectionEnd = s + 2;
        }
        setCurrentText(ta.value);
        syncAll();
        scheduleDiagnose();
        return;
      }
      if (e.key === "Enter") {
        var s = ta.selectionStart, v = ta.value;
        var ls = v.lastIndexOf("\n", s - 1) + 1;
        var line = v.slice(ls, s);
        var indent = (line.match(/^[ \t]*/) || [""])[0];
        var trimmedEnd = line.replace(/\s+$/, "");
        var extra = "";
        if (/[{(\[:]$/.test(trimmedEnd) || /:\s*$/.test(trimmedEnd)) {
          extra = "  ";
        }
        // closing bracket on next line auto-outdent handled simply
        e.preventDefault();
        var insert = "\n" + indent + extra;
        ta.value = v.slice(0, s) + insert + v.slice(ta.selectionEnd);
        ta.selectionStart = ta.selectionEnd = s + insert.length;
        setCurrentText(ta.value);
        syncAll();
        scheduleDiagnose();
        return;
      }
      // auto-close pairs
      var pairs = { "(": ")", "[": "]", "{": "}", '"': '"', "'": "'" };
      if (pairs[e.key] && !e.metaKey && !e.ctrlKey) {
        var s = ta.selectionStart, en = ta.selectionEnd, v = ta.value;
        if (s !== en) {
          e.preventDefault();
          var mid = v.slice(s, en);
          ta.value = v.slice(0, s) + e.key + mid + pairs[e.key] + v.slice(en);
          ta.selectionStart = s + 1;
          ta.selectionEnd = en + 1;
          setCurrentText(ta.value);
          syncAll();
        } else if (e.key === "(" || e.key === "[" || e.key === "{") {
          e.preventDefault();
          ta.value = v.slice(0, s) + e.key + pairs[e.key] + v.slice(en);
          ta.selectionStart = ta.selectionEnd = s + 1;
          setCurrentText(ta.value);
          syncAll();
        }
      }
    });

    ta.addEventListener("input", function () {
      setCurrentText(ta.value);
      updateStatus();
      syncAll();
      scheduleDiagnose();
      clearTimeout(window.__pv);
      window.__pv = setTimeout(renderPreview, 300);
    });
    ta.addEventListener("scroll", function () {
      lineBox.scrollTop = ta.scrollTop;
      hl.scrollTop = ta.scrollTop;
      hl.scrollLeft = ta.scrollLeft;
    });
    ta.addEventListener("touchmove", function () {
      lineBox.scrollTop = ta.scrollTop;
      hl.scrollTop = ta.scrollTop;
    }, { passive: true });
    ta.addEventListener("keyup", updateStatus);
    ta.addEventListener("click", updateStatus);

    editWrap.appendChild(hl);
    editWrap.appendChild(ta);
    host.appendChild(lineBox);
    host.appendChild(editWrap);
    updateStatus();
    syncAll();
  }

  function renderFileTabs() {
    var bar = $("fileTabs");
    if (!bar) return;
    bar.innerHTML = "";
    var files = null;
    if (mode === "htmlJs") files = HTML_FILES;
    else if (mode === "python") files = PY_FILES;
    else { bar.style.display = "none"; updateEditorTitle(); return; }
    bar.style.display = "flex";
    if (mode === "python" && activeFile.indexOf("python") !== 0) activeFile = "python";
    if (mode === "htmlJs" && ["html","css","js1","js2","js3"].indexOf(activeFile) === -1) activeFile = "html";
    files.forEach(function (f) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "file-tab" + (f.id === activeFile ? " active" : "");
      btn.dataset.fileId = f.id;
      btn.textContent = f.name;
      btn.addEventListener("click", function () {
        if (ta) setCurrentText(ta.value);
        activeFile = f.id;
        bar.querySelectorAll(".file-tab").forEach(function (t) {
          t.classList.toggle("active", t.dataset.fileId === activeFile);
        });
        if (ta) { ta.value = currentText(); updateStatus(); if (window.__syncGutter) window.__syncGutter(); }
        diagnose();
        renderPreview();
        updateEditorTitle();
      });
      bar.appendChild(btn);
    });
    updateEditorTitle();
  }

  function updateEditorTitle() {
    var title = $("editorFileTitle");
    if (!title) {
      var card = document.querySelector(".editor-card");
      if (card) {
        title = document.createElement("div");
        title.id = "editorFileTitle";
        title.className = "editor-file-title";
        var host = $("editorContainer");
        if (host && host.parentElement) host.parentElement.insertBefore(title, host);
      }
    }
    if (!title) return;
    var name = "editor";
    if (mode === "htmlJs") {
      var hf = HTML_FILES.find(function (x) { return x.id === activeFile; });
      name = hf ? hf.name : activeFile;
    } else if (mode === "python") {
      var pf = PY_FILES.find(function (x) { return x.id === activeFile; });
      name = pf ? pf.name : "main.py";
    } else {
      name = langLabel() + " — 原始碼";
    }
    title.textContent = "📄 " + name;
  }

  function setMode(newMode) {
    if (ta) setCurrentText(ta.value);
    mode = newMode;
    var translatePanel = $("translatePanel");
    var editorCard = document.querySelector(".editor-card");
    var previewCard = document.querySelector(".preview-card");

    if (newMode === "translate") {
      if (editorCard) editorCard.style.display = "none";
      if (previewCard) previewCard.style.display = "none";
      if (translatePanel) {
        translatePanel.classList.add("active");
        translatePanel.style.position = "relative";
        translatePanel.style.width = "100%";
        translatePanel.style.flex = "1";
        var ws = $("mainWorkspace");
        if (ws) ws.appendChild(translatePanel);
      }
      return;
    }
    if (editorCard) editorCard.style.display = "";
    if (previewCard) previewCard.style.display = "";
    if (translatePanel) {
      translatePanel.classList.remove("active");
      translatePanel.style.cssText = "";
    }
    if (newMode === "spreadsheet" || newMode === "zip") return;

    renderFileTabs();
    if (ta) { ta.value = currentText(); updateStatus(); }
    diagnose();
    renderPreview();
  }


  function smartInsertSnippet(code) {
    if (!ta) return;
    var key = currentKey();
    var v = ta.value;
    var isHtmlTag = /^\s*</.test(code) && !/^\s*<\//.test(code);
    var isCss = /{\s*$/.test(code.trim()) || /^[a-z-]+\s*:/.test(code.trim()) || code.indexOf("display:") !== -1 || code.indexOf("border-radius:") !== -1;
    var isJs = /addEventListener|console\.|function\s|=>|location\.|document\./.test(code);

    // Force file target in htmlJs mode
    if (mode === "htmlJs") {
      if (isCss && !isHtmlTag) {
        // switch to css file content
        if (ta) setCurrentText(ta.value);
        activeFile = "css";
        renderFileTabs();
        ta.value = content.css || "";
        key = "css";
        v = ta.value;
      } else if (isJs && !isHtmlTag) {
        if (ta) setCurrentText(ta.value);
        activeFile = "js1";
        renderFileTabs();
        ta.value = content.js1 || "";
        key = "js1";
        v = ta.value;
      } else if (isHtmlTag) {
        if (ta) setCurrentText(ta.value);
        activeFile = "html";
        renderFileTabs();
        ta.value = content.html || "";
        key = "html";
        v = ta.value;
      }
    }

    // unique ids for html tags
    if (key === "html" && isHtmlTag) {
      code = code.replace(/\bid="([a-zA-Z_][\w]*)"/, function (m, id) {
        return 'id="' + id + "_" + Date.now().toString(36).slice(-4) + '"';
      });
    }

    var insertAt = ta.selectionStart;
    var newV;

    if (key === "html" && isHtmlTag) {
      // Prefer inside <body>...</body>
      var bodyOpen = v.search(/<body[^>]*>/i);
      var bodyClose = v.search(/<\/body>/i);
      if (bodyOpen !== -1 && bodyClose !== -1 && bodyClose > bodyOpen) {
        var afterOpen = v.indexOf(">", bodyOpen) + 1;
        // insert before </body>
        insertAt = bodyClose;
        newV = v.slice(0, bodyClose) + "\n  " + code + "\n" + v.slice(bodyClose);
        ta.value = newV;
        ta.selectionStart = ta.selectionEnd = bodyClose + code.length + 3;
      } else if (/<\/html>/i.test(v)) {
        // before </html>
        var hi = v.search(/<\/html>/i);
        newV = v.slice(0, hi) + code + "\n" + v.slice(hi);
        ta.value = newV;
        ta.selectionStart = ta.selectionEnd = hi + code.length + 1;
      } else {
        newV = v.slice(0, insertAt) + code + v.slice(ta.selectionEnd);
        ta.value = newV;
        ta.selectionStart = ta.selectionEnd = insertAt + code.length;
      }
    } else if (key === "css") {
      // append at end of stylesheet
      var end = v.length;
      var pad = v && !/\n$/.test(v) ? "\n" : "";
      // if code is properties without selector, wrap in a comment block or append as-is
      if (/^[a-z-]+\s*:/.test(code.trim()) || code.indexOf("display:") === 0) {
        code = "/* snippet */\n.snippet-" + Date.now().toString(36).slice(-4) + " {\n  " + code.replace(/\n/g, "\n  ") + "\n}\n";
      }
      newV = v + pad + code + (/\n$/.test(code) ? "" : "\n");
      ta.value = newV;
      ta.selectionStart = ta.selectionEnd = newV.length;
    } else {
      newV = v.slice(0, insertAt) + code + v.slice(ta.selectionEnd);
      ta.value = newV;
      ta.selectionStart = ta.selectionEnd = insertAt + code.length;
    }
    setCurrentText(ta.value);
    updateStatus();
    scheduleDiagnose();
    renderPreview();
    if (window.__syncGutter) window.__syncGutter();
    ta.focus();
  }


  function renderSnippets() {
    var box = $("snippetContainer");
    if (!box) return;
    box.innerHTML = "";
    var list = SNIPPETS[mode] || SNIPPETS.htmlJs || [];
    var cats = {};
    list.forEach(function (s) {
      var c = s.cat || "其他";
      if (!cats[c]) cats[c] = [];
      cats[c].push(s);
    });
    Object.keys(cats).forEach(function (cat) {
      var h = document.createElement("div");
      h.style.cssText = "font-weight:700;font-size:13px;margin:12px 4px 6px;color:#334155;";
      h.textContent = cat;
      box.appendChild(h);
      var wrap = document.createElement("div");
      wrap.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;padding:4px;";
      cats[cat].forEach(function (s) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "snippet-item bubble-btn";
        btn.textContent = s.label;
        btn.title = s.desc || s.label;
        var tip = document.createElement("div");
        tip.style.cssText = "font-size:11px;color:#64748b;width:100%;margin:-4px 0 6px 4px;";
        // show desc under group as chip tooltip via title; also small label on long press no
        btn.addEventListener("click", function () {
          if (!ta) return;
          smartInsertSnippet(s.code);
          $("snippetDrawer") && $("snippetDrawer").classList.remove("open");
        });
        wrap.appendChild(btn);
        var d = document.createElement("span");
        d.style.cssText = "font-size:10px;color:#94a3b8;max-width:100px;line-height:1.2;";
        // put desc as data - show under button in column chip
        var cell = document.createElement("div");
        cell.style.cssText = "display:flex;flex-direction:column;align-items:flex-start;gap:2px;max-width:110px;";
        cell.appendChild(btn);
        var desc = document.createElement("span");
        desc.style.cssText = "font-size:10px;color:#64748b;line-height:1.25;padding:0 4px;";
        desc.textContent = s.desc || "";
        cell.appendChild(desc);
        wrap.appendChild(cell);
      });
      box.appendChild(wrap);
    });
  }

  function bindTools() {
    document.querySelectorAll(".tool-tab").forEach(function (btn) {
      if (btn.dataset.bound) return;
      btn.dataset.bound = "1";
      btn.addEventListener("click", function () {
        document.querySelectorAll(".tool-tab").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        var tool = btn.dataset.tool;
        if (tool === "spreadsheet") { $("spreadsheetPanel") && $("spreadsheetPanel").classList.add("active"); return; }
        if (tool === "zip") { $("zipPanel") && $("zipPanel").classList.add("active"); return; }
        setMode(tool);
        renderSnippets();
      });
    });
    bind("btnPreviewRun", function () { diagnose(); renderPreview(); });
    bind("btnFormat", function () {
      if (!ta) return;
      // simple indent: normalize tabs to 2 spaces, trim trailing, ensure newline
      var lines = ta.value.replace(/\t/g, "  ").split("\n");
      var depth = 0;
      var out = [];
      var key = currentKey();
      for (var i = 0; i < lines.length; i++) {
        var raw = lines[i].replace(/\s+$/,"");
        var open = (raw.match(/[{\[\(]/g) || []).length;
        var close = (raw.match(/[}\]\)]/g) || []).length;
        if (key === "css" || key.indexOf("js") === 0 || key === "cpp" || key === "csharp" || key === "rust" || key === "swift") {
          if (/^[}\]\)]/.test(raw.trim())) depth = Math.max(0, depth - 1);
          out.push((raw.trim() ? ("  ".repeat(depth) + raw.trim()) : ""));
          if (open > close) depth += open - close;
          else if (close > open && !/^[}\]\)]/.test(raw.trim())) depth = Math.max(0, depth - (close - open));
        } else if (key.indexOf("python") === 0) {
          out.push(raw); // keep python indent mostly
        } else {
          out.push(raw);
        }
      }
      ta.value = out.join("\n").replace(/\s+$/, "") + "\n";
      setCurrentText(ta.value);
      updateStatus();
      if (window.__syncGutter) window.__syncGutter();
      scheduleDiagnose();
    });
    bind("btnLoadTemplate", function () {
      var key = currentKey();
      var name = key;
      if (mode === "htmlJs") {
        var hf = HTML_FILES.find(function (x) { return x.id === key; });
        name = hf ? hf.name : key;
      } else if (mode === "python") {
        var pf = PY_FILES.find(function (x) { return x.id === key; });
        name = pf ? pf.name : key;
      }
      if (!confirm("載入「" + name + "」範本會清除呢個分頁而家嘅程式碼，確定？")) return;
      var tpl = "";
      if (TEMPLATES[key]) tpl = TEMPLATES[key];
      else if (key === "python2") tpl = "# fetch_apple.py\nprint(\"fetch_apple ready\")\n";
      else if (key === "python3") tpl = "# spec_utils.py\ndef hello():\n    return \"ok\"\n";
      else if (key === "python4") tpl = "# script4.py\nprint(\"script4\")\n";
      else if (key === "python5") tpl = "# script5.py\nprint(\"script5\")\n";
      else if (mode === "python") tpl = TEMPLATES.python || "";
      else if (mode !== "htmlJs" && TEMPLATES[mode]) tpl = TEMPLATES[mode];
      else tpl = "";
      setCurrentText(tpl);
      if (ta) { ta.value = tpl; updateStatus(); if (window.__syncGutter) window.__syncGutter(); }
      scheduleDiagnose();
      renderPreview();
    });
    bind("btnFormat_unused", function () {
      if (!ta) return;
      ta.value = ta.value.replace(/[ \t]+$/gm, "").replace(/\s+$/, "") + "\n";
      setCurrentText(ta.value); updateStatus(); scheduleDiagnose();
    });
    bind("btnDiagnose", function () {
      var panel = $("diagnosePanel");
      if (panel) {
        var open = panel.classList.toggle("active");
        var dBtn = $("btnDiagnose");
        if (dBtn) dBtn.textContent = open ? "收起診斷" : "診斷";
      }
      diagnose();
    });
    bind("btnCloseDiagnose", function () {
      $("diagnosePanel") && $("diagnosePanel").classList.remove("active");
      var dBtn = $("btnDiagnose");
      if (dBtn) dBtn.textContent = "診斷";
    });
    bind("btnSnippet", function () {
      renderSnippets();
      $("snippetDrawer") && $("snippetDrawer").classList.toggle("open");
    });
    bind("btnCloseSnippet", function () {
      $("snippetDrawer") && $("snippetDrawer").classList.remove("open");
    });
    bind("btnSimulate", function () { diagnose(); renderPreview(); showConsoleForMode(); runCurrentCode(); });
    bind("btnRunCode", function () { showConsoleForMode(); runCurrentCode(); });
    bind("btnClearConsole", function () { if ($("consoleOut")) $("consoleOut").textContent = ""; });
    bind("btnZoomIn", function () {
      window.__previewZoom = Math.min(2.5, (window.__previewZoom || 1) + 0.15);
      applyPreviewZoom();
    });
    bind("btnZoomOut", function () {
      window.__previewZoom = Math.max(0.3, (window.__previewZoom || 1) - 0.15);
      applyPreviewZoom();
    });
    bind("btnCloseProps", function () {
      var bar = $("propsBar");
      if (bar) { bar.classList.remove("active"); bar.style.display = "none"; }
      window.__picked = null;
    });
    bind("btnApplyProps", function () {
      var d = window.__picked;
      if (!d) return;
      var id = ($("propId") && $("propId").value) || "";
      var text = ($("propText") && $("propText").value) || "";
      var href = ($("propHref") && $("propHref").value) || "";
      var onclick = ($("propOnclick") && $("propOnclick").value) || "";
      var left = ($("propLeft") && $("propLeft").value) || "";
      var topv = ($("propTop") && $("propTop").value) || "";
      var width = ($("propWidth") && $("propWidth").value) || "";
      var pos = ($("propPos") && $("propPos").value) || "";
      var bg = ($("propBg") && $("propBg").value) || "";
      var color = ($("propColor") && $("propColor").value) || "";
      var htmlSrc = content.html || "";
      function mergeStyle(open, styles) {
        var re = /style=("|')([^"']*)("|')/i;
        var map = {};
        if (re.test(open)) {
          open.replace(re, function (m, q1, st) {
            st.split(";").forEach(function (p) {
              p = p.trim();
              if (!p) return;
              var k = p.split(":")[0].trim().toLowerCase();
              map[k] = p.substring(p.indexOf(":") + 1).trim();
            });
          });
        }
        Object.keys(styles).forEach(function (k) {
          if (styles[k]) map[k] = styles[k];
        });
        var st = Object.keys(map).map(function (k) { return k + ":" + map[k]; }).join(";");
        if (re.test(open)) return open.replace(re, 'style="' + st + '"');
        return open + ' style="' + st + '"';
      }
      var tag = d.tag || "div";
      var styles = {};
      if (pos) styles.position = pos;
      if (left) styles.left = left;
      if (topv) styles.top = topv;
      if (width) styles.width = width;
      if (bg) styles["background-color"] = bg;
      if (color) styles.color = color;
      if (d.id) {
        var re2 = new RegExp("(<" + tag + "\\b[^>]*\\bid=[\"']" + d.id.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\\\$&") + "[\"'][^>]*)(>)([\\s\\S]*?)(</" + tag + ">)", "i");
        if (re2.test(htmlSrc)) {
          htmlSrc = htmlSrc.replace(re2, function (m, open, gt, inner, close) {
            var o = open;
            if (id) o = o.replace(/id=["'][^"']*["']/, 'id="' + id + '"');
            if (href) {
              if (/href=/.test(o)) o = o.replace(/href=["'][^"']*["']/, 'href="' + href + '"');
              else o += ' href="' + href + '"';
            }
            if (onclick) {
              if (/onclick=/.test(o)) o = o.replace(/onclick=["'][^"']*["']/, 'onclick="' + onclick.replace(/"/g, "&quot;") + '"');
              else o += ' onclick="' + onclick.replace(/"/g, "&quot;") + '"';
            }
            o = mergeStyle(o, styles);
            return o + gt + (text !== "" ? text : inner) + close;
          });
        } else {
          var re3 = new RegExp("(<" + tag + "\\b[^>]*\\bid=[\"']" + d.id.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\\\$&") + "[\"'][^>]*)(/?>)", "i");
          htmlSrc = htmlSrc.replace(re3, function (m, open, end) {
            var o = open;
            if (id) o = o.replace(/id=["'][^"']*["']/, 'id="' + id + '"');
            o = mergeStyle(o, styles);
            return o + end;
          });
        }
      }
      content.html = htmlSrc;
      save();
      if (activeFile === "html" && ta) { ta.value = htmlSrc; setCurrentText(htmlSrc); }
      renderPreview();
    });
    bind("btnTheme", function () {
      var cur = document.documentElement.getAttribute("data-theme") || "light";
      var next = cur === "light" ? "dark" : "light";
      document.documentElement.setAttribute("data-theme", next);
      try { localStorage.setItem("wvi_theme", next); } catch (e) {}
    });
    bind("btnOpen", function () {
      var input = document.createElement("input");
      input.type = "file";
      input.accept = ".html,.css,.js,.py,.txt,.bat,.cmd,.ps1,.swift,.cs,.cpp,.rs,.def";
      input.onchange = function () {
        var f = input.files && input.files[0];
        if (!f) return;
        var reader = new FileReader();
        reader.onload = function () {
          setCurrentText(String(reader.result || ""));
          if (ta) ta.value = currentText();
          updateStatus(); diagnose(); renderPreview();
        };
        reader.readAsText(f);
      };
      input.click();
    });
    bind("btnExport", function () { openExportSheet(); });
    bind("btnLang", function () {
      uiLang = uiLang === "zh-TW" ? "en" : "zh-TW";
      try { localStorage.setItem("wvi_ui_lang", uiLang); } catch (e) {}
      applyI18n();
    });
    var sheet = $("exportSheet");
    if (sheet && !sheet.dataset.bound) {
      sheet.dataset.bound = "1";
      sheet.addEventListener("click", function (e) {
        if (e.target === sheet) closeExportSheet();
      });
      sheet.querySelectorAll("[data-export]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          doExport(btn.getAttribute("data-export"));
        });
      });
    }
    applyI18n();
    bind("btnDeviceDesktop", function () {
      var frame = $("deviceFrame");
      if (!frame) return;
      var m = frame.classList.toggle("mobile");
      frame.classList.toggle("desktop", !m);
      setTimeout(function(){ renderPreview(); scaleDeviceFrame(); }, 50);
    });
    document.querySelectorAll("[data-close-panel]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var el = $(btn.getAttribute("data-close-panel"));
        if (el) el.classList.remove("active");
      });
    });
  }


  function scaleDeviceFrame() {
    var wrap = $("previewFrameWrap");
    var frame = $("deviceFrame");
    if (!wrap || !frame) return;
    if (!frame.classList.contains("mobile")) {
      frame.style.transform = "";
      frame.style.marginBottom = "";
      return;
    }
    // iPhone 17 logical: 402 × 874
    var iw = 402, ih = 874;
    var aw = wrap.clientWidth - 16;
    var ah = wrap.clientHeight - 20;
    if (aw <= 0 || ah <= 0) return;
    var s = Math.min(aw / iw, ah / ih, 1);
    var z = window.__previewZoom || 1;
    frame.style.transform = "scale(" + (s * z) + ")";
    // reclaim layout space after scale
    frame.style.marginBottom = ((ih * s) - ih) + "px";
  }
  window.addEventListener("resize", function () { scaleDeviceFrame(); });


  function wviPreviewGestures() { /* native scroll only */ }

  function start() {
    applyI18n();

    // force bind preview controls (in case earlier bind missed)
    function setPreviewMode(m) {
      window.__wviPreviewMode = m;
      ["btnBrowseMode","btnEditMode","btnMoveMode"].forEach(function (id) {
        var el = $(id);
        if (el) el.classList.toggle("active", el.dataset.mode === m);
      });
      // notify iframes
      ["previewFrame","previewFrameMobile"].forEach(function (id) {
        var f = $(id);
        try { if (f && f.contentWindow) f.contentWindow.postMessage({ type: "wvi-set-mode", mode: m }, "*"); } catch (e) {}
      });
      // hide props when not edit
      if (m !== "edit") {
        var pb = $("propsBar");
        if (pb) pb.style.display = "none";
      }
      // re-render so injected mode is correct
      if (ta) setCurrentText(ta.value);
      renderPreview();
    }
    bind("btnBrowseMode", function () { setPreviewMode("browse"); });
    bind("btnEditMode", function () { setPreviewMode("edit"); });
    bind("btnMoveMode", function () { setPreviewMode("move"); });
    ["btnPreviewRun","btnZoomIn","btnZoomOut","btnGrid"].forEach(function(id){ // zoom+preview
      var el = $(id);
      if (!el || el.dataset.forceBound) return;
      el.dataset.forceBound = "1";
      el.addEventListener("click", function (e) {
        e.preventDefault();
        if (id === "btnPreviewRun") {
          if (ta) setCurrentText(ta.value);
          diagnose();
          renderPreview();
          scaleMobileFrame();
        } else if (id === "btnZoomIn") {
          window.__previewZoom = Math.min(2.5, (window.__previewZoom || 1) + 0.15);
          applyPreviewZoom();
        } else if (id === "btnZoomOut") {
          window.__previewZoom = Math.max(0.3, (window.__previewZoom || 1) - 0.15);
          applyPreviewZoom();
        } else if (id === "btnGrid") {
          var w = $("previewFrameWrap");
          if (w) w.classList.toggle("show-grid");
        }
      });
    });

    buildEditorShell();
    renderFileTabs();
    renderSnippets();
    bindTools();
    ensureConsole();
    diagnose();
    renderPreview();
    // preload pyodide in background for real python diagnose
    // offline-only: skip Pyodide CDN preload
    if (navigator.serviceWorker) {
      navigator.serviceWorker.getRegistrations().then(function (regs) {
        regs.forEach(function (r) { r.unregister(); });
      });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();

  window.__wviEmergency = {
    getContent: function (id) { return content[id] || ""; },
    setContent: function (id, val) { content[id] = val; save(); },
    diagnose: diagnose,
    setMode: setMode
  };
})();

  