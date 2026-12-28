/* Offline multi-language linter using WVI_DICT — per-language complete rules */
window.WVI_LINT = (function () {
  function add(issues, sev, code, msg, line, sug) {
    issues.push({ severity: sev, code: code, message: msg, line: Math.max(1, line || 1), suggestion: sug || "" });
  }
  function lineOf(text, index) {
    return text.slice(0, Math.max(0, index)).split("\n").length;
  }
  function checkBraces(text, issues, openCh, closeCh, code) {
    var stack = [];
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (ch === '"' || ch === "'" || ch === "`") {
        var q = ch; i++;
        while (i < text.length && text[i] !== q) {
          if (text[i] === "\\") i++;
          i++;
        }
        continue;
      }
      if (ch === "/" && text[i + 1] === "/") {
        while (i < text.length && text[i] !== "\n") i++;
        continue;
      }
      if (ch === "/" && text[i + 1] === "*") {
        i += 2;
        while (i < text.length - 1 && !(text[i] === "*" && text[i + 1] === "/")) i++;
        i++;
        continue;
      }
      if (ch === openCh) stack.push(i);
      else if (ch === closeCh) {
        if (!stack.length) {
          add(issues, "error", code, "多餘的關閉符號 " + closeCh, lineOf(text, i));
          return;
        }
        stack.pop();
      }
    }
    if (stack.length) {
      var ln = lineOf(text, stack[stack.length - 1]);
      var lines = text.split("\n");
      var suggestLine = lines.length; // end of file often
      add(issues, "error", code, "未閉合的 " + openCh + "（第 " + ln + " 行打開）", ln,
        "建議在第 " + suggestLine + " 行附近補上 " + closeCh + "，或檢查該區塊是否缺了結束符號");
    }
  }

  function lintHtml(text) {
    var issues = [];
    var D = window.WVI_DICT || {};
    var tags = D.htmlTags || [];
    var lines = text.split("\n");

    // Skip DOCTYPE / comments for tag scan
    var tagRe = /<\/?([^\s>/]+)\s*([^>]*)>/g;
    var m;
    while ((m = tagRe.exec(text)) !== null) {
      var rawName = m[1];
      var ln = lineOf(text, m.index);
      // DOCTYPE is not an element tag
      if (/^!DOCTYPE$/i.test(rawName) || /^!doctype$/i.test(rawName) || rawName.charAt(0) === "!") continue;
      if (rawName.charAt(0) === "?") continue; // <?xml

      var isClose = rawName.charAt(0) === "/";
      var pure = (isClose ? rawName.slice(1) : rawName).toLowerCase();
      var nameBody = isClose ? rawName.slice(1) : rawName;

      if (!/^[a-zA-Z][\w:-]*$/.test(nameBody)) {
        add(issues, "error", "E_HTML_BAD_TAG", "非法標籤名「" + rawName + "」", ln, "標籤名須以字母開頭，不可用數字開頭");
        continue;
      }
      if (tags.length && tags.indexOf(pure) === -1 && pure.indexOf("-") === -1) {
        add(issues, "warning", "W_HTML_UNKNOWN_TAG", "非標準／未知標籤「" + pure + "」", ln);
      }
    }

    // external scripts/styles not in same virtual folder
    var srcRe = /<script[^>]+src=["']([^"']+)["']/gi;
    var sm;
    while ((sm = srcRe.exec(text)) !== null) {
      var src = sm[1].replace(/^\.\//, "").split("?")[0];
      if (src !== "script1.js" && src !== "script2.js" && src !== "script3.js") {
        add(issues, "error", "E_HTML_EXT_SCRIPT", "腳本「" + sm[1] + "」唔喺同一個專案目錄", lineOf(text, sm.index),
          "請將檔案放喺同目錄，並命名為 script1.js / script2.js / script3.js（對應編輯器分頁）");
      }
    }
    var hrefRe = /<link[^>]+href=["']([^"']+)["']/gi;
    while ((sm = hrefRe.exec(text)) !== null) {
      var href = sm[1].replace(/^\.\//, "").split("?")[0];
      if (href !== "style.css") {
        add(issues, "error", "E_HTML_EXT_CSS", "樣式「" + sm[1] + "」唔喺同一個專案目錄", lineOf(text, sm.index),
          "請使用同目錄 style.css（對應 style.css 分頁）");
      }
    }

    lines.forEach(function (line, idx) {
      var ln = idx + 1;
      var t = line.trim();
      if (/^<!DOCTYPE/i.test(t) || /^<\?/.test(t) || /^<!--/.test(t)) return;

      var badClose = line.match(/<\/[^>]*\d[^>]*>/g);
      if (badClose) {
        badClose.forEach(function (b) {
          if (!/<\/h[1-6]>/i.test(b)) {
            add(issues, "error", "E_HTML_BAD_CLOSE", "非法結束標籤 " + b, ln, "例如 </button> 而非 </1button>");
          }
        });
      }
      // opening tag with digit in name e.g. <1button or <button1 as whole name if digit after letter mid - catch <digit
      if (/<\/?\d[\w:-]*/.test(line)) {
        add(issues, "error", "E_HTML_TAG_DIGIT", "標籤名以數字開頭", ln);
      }
      // unclosed < on line
      if (line.indexOf("<") !== -1) {
        var opens = (line.match(/</g) || []).length;
        var closes = (line.match(/>/g) || []).length;
        if (opens > closes) {
          add(issues, "error", "E_HTML_GT", "本行可能缺少 >", ln);
        }
      }
      // tag content missing proper close for button-like: text then > without </
      if (/<(button|div|span|p|a|h[1-6])\b[^>]*>[^<]*$/i.test(line) && !/<\/\1>/i.test(line) && line.indexOf("</") === -1) {
        // only warn if looks like open tag without close on same line and no further structure - soft
      }
      if (((line.match(/"/g) || []).length % 2) === 1) {
        add(issues, "warning", "W_HTML_QUOTE", "引號可能未成對", ln);
      }
    });
    return issues;
  }

  function lintCss(text) {
    var issues = [];
    var D = window.WVI_DICT || {};
    checkBraces(text, issues, "{", "}", "E_CSS_BRACE");
    text.split("\n").forEach(function (line, idx) {
      var t = line.trim();
      if (!t || t.indexOf("/*") === 0 || t[0] === "*" || t.indexOf("@") === 0 || t === "}" || t.indexOf("{") !== -1) return;
      if (t.indexOf(":") !== -1) {
        var prop = t.split(":")[0].trim().toLowerCase();
        if (prop && (D.cssProps || []).indexOf(prop) === -1 && prop.charAt(0) !== "-") {
          add(issues, "warning", "W_CSS_UNKNOWN_PROP", "未知或不標準屬性「" + prop + "」", idx + 1);
        }
        if (t.indexOf(";") === -1 && t.indexOf("}") === -1) {
          add(issues, "warning", "W_CSS_SEMI", "可能缺少分號 ;", idx + 1);
        }
      }
    });
    return issues;
  }

  function lintJs(text) {
    var issues = [];
    try {
      new Function(text);
    } catch (err) {
      var line = 1;
      var lm = String(err.stack || "").match(/<anonymous>:(\d+)/) || String(err.message).match(/line\s+(\d+)/i);
      if (lm) line = parseInt(lm[1], 10) || 1;
      add(issues, "error", "E_JS_SYNTAX", err.message, line, "JavaScript 引擎語法檢查");
    }
    checkBraces(text, issues, "{", "}", "E_JS_BRACE");
    checkBraces(text, issues, "(", ")", "E_JS_PAREN");
    checkBraces(text, issues, "[", "]", "E_JS_BRACKET");
    return issues;
  }

  function lintPython(text) {
    var issues = [];
    var lines = text.split("\n");
    lines.forEach(function (line, idx) {
      var ln = idx + 1;
      var t = line.trim();
      if (!t || t.charAt(0) === "#") return;
      if (/\b(def|if|for|while|class|return|import|from|else|elif)(\d+)/.test(t)) {
        var km = t.match(/\b(def|if|for|while|class|return|import|from|else|elif)\d+/);
        add(issues, "error", "E_PY_KEYWORD_GLUE", "關鍵字與數字黏在一起：「" + (km && km[0]) + "」", ln);
      }
      if (/^def\s+\d/.test(t)) add(issues, "error", "E_PY_DEF_NAME", "函數名不能以數字開頭", ln);
      if (/^def\d/.test(t) || /^def[^ \t(#]/.test(t)) add(issues, "error", "E_PY_DEF", "無效 def 語法", ln, "應為 def name():");
      if (/^def\s+\w+\s*\([^)]*\)\s*:\s*\S/.test(t) && /:\s*\d/.test(t)) {
        add(issues, "error", "E_PY_DEF_TRAIL", "def 冒號後有多餘內容", ln);
      }
      if (/:\s*\d+/.test(t) && t.indexOf("#") === -1) {
        add(issues, "error", "E_PY_COLON_JUNK", "冒號後不應直接跟數字", ln);
      }
      if (/^(def|class|if|elif|else|for|while|try|except|finally|with|match|case)\b/.test(t) && t.indexOf(":") === -1) {
        add(issues, "error", "E_PY_COLON", "複合語句缺少結尾冒號 :", ln);
      }
      if (/\bif\b/.test(t) && /name/.test(t) && /main/.test(t) && !/if\s+__name__\s*==\s*["']__main__["']\s*:/.test(t)) {
        add(issues, "error", "E_PY_MAIN", "if __name__ == \"__main__\": 寫法不正確", ln);
      }
      if (/^print\s+[^\s(]/.test(t)) add(issues, "error", "E_PY3_PRINT", "Python 3 需 print(...)", ln);
      if (/\t/.test(line)) add(issues, "warning", "W_PY_TAB", "使用了 Tab（建議空白）", ln);
    });
    checkBraces(text, issues, "(", ")", "E_PY_PAREN");
    checkBraces(text, issues, "[", "]", "E_PY_BRACKET");
    checkBraces(text, issues, "{", "}", "E_PY_BRACE");
    return issues;
  }

  function lintBat(text) {
    var issues = [];
    var op = (text.match(/\(/g) || []).length, cp = (text.match(/\)/g) || []).length;
    if (op !== cp) add(issues, "error", "E_BAT_PAREN", "括號 ( ) 數量不匹配（" + op + "/" + cp + "）", 1);
    text.split("\n").forEach(function (line, idx) {
      var t = line.trim();
      if (!t || /^rem\b/i.test(t) || t.indexOf("::") === 0) return;
      if (((t.match(/"/g) || []).length % 2) === 1) add(issues, "warning", "W_BAT_QUOTE", "引號未成對", idx + 1);
      if (/^goto\s+/i.test(t)) {
        var label = t.replace(/^goto\s+/i, "").split(/\s+/)[0];
        if (label && text.toLowerCase().indexOf(":" + label.toLowerCase()) === -1) {
          add(issues, "warning", "W_BAT_GOTO", "找不到標籤 :" + label, idx + 1);
        }
      }
    });
    return issues;
  }

  function lintPs(text) {
    var issues = [];
    checkBraces(text, issues, "{", "}", "E_PS_BRACE");
    checkBraces(text, issues, "(", ")", "E_PS_PAREN");
    text.split("\n").forEach(function (line, idx) {
      var t = line.trim();
      if (!t || t.charAt(0) === "#") return;
      if (((t.match(/"/g) || []).length % 2) === 1) add(issues, "warning", "W_PS_QUOTE", "引號未成對", idx + 1);
      var cmd = t.match(/^([A-Z][A-Za-z]+-[A-Z][A-Za-z]+)/);
      if (cmd && (window.WVI_DICT.psCmdlets || []).indexOf(cmd[1]) === -1) {
        add(issues, "warning", "W_PS_CMDLET", "未收錄於字典的 Cmdlet「" + cmd[1] + "」", idx + 1);
      }
    });
    return issues;
  }

  function lintSwift(text) {
    var issues = [];
    checkBraces(text, issues, "{", "}", "E_SWIFT_BRACE");
    checkBraces(text, issues, "(", ")", "E_SWIFT_PAREN");
    var kw = window.WVI_DICT.swiftKeywords || [];
    text.split("\n").forEach(function (line, idx) {
      var ln = idx + 1;
      var t = line.trim();
      if (!t || t.indexOf("//") === 0) return;

      // func 1name or func1name
      if (/^func\s+\d/.test(t)) {
        add(issues, "error", "E_SWIFT_FUNC_NAME", "函數名不能以數字開頭", ln, "func name(...) {");
      }
      if (/^func\d/.test(t) || (/^func[^ \t(]/.test(t) && !/^func\s/.test(t))) {
        add(issues, "error", "E_SWIFT_FUNC", "無效 func 語法", ln, "func name() {");
      }
      if (/^func\b/.test(t) && t.indexOf("(") === -1) {
        add(issues, "error", "E_SWIFT_PAREN", "func 缺少參數括號 ()", ln);
      }
      // Capitalized control-flow lookalikes that aren't keywords (For, If, While)
      if (/^(For|If|While|Switch|Return|Var|Let)\b/.test(t)) {
        add(issues, "error", "E_SWIFT_CASE", "「" + t.split(/\s+/)[0] + "」大小寫錯誤（Swift 區分大小寫）", ln, "應為小寫關鍵字");
      }
      // trailing garbage after call: ) ) vinfor
      if (/\)\s*\)\s*[a-zA-Z]/.test(t)) {
        add(issues, "error", "E_SWIFT_TRAIL", "呼叫後有多餘括號或文字", ln);
      }
      if (/\)\s+[a-zA-Z_]\w*/.test(t) && !/\/\/|print|return|if|else|guard/.test(t)) {
        add(issues, "error", "E_SWIFT_TRAIL_ID", "語句後有多餘識別字", ln);
      }
    });
    return issues;
  }

  function lintCs(text) {
    var issues = [];
    checkBraces(text, issues, "{", "}", "E_CS_BRACE");
    checkBraces(text, issues, "(", ")", "E_CS_PAREN");
    if (/Console\./.test(text) && !/using\s+System\s*;/.test(text)) {
      add(issues, "warning", "W_CS_USING", "使用 Console 但未 using System;", 1);
    }
    if (text.trim() && !/class\s+\w+/.test(text)) add(issues, "warning", "W_CS_CLASS", "未找到 class 宣告", 1);
    text.split("\n").forEach(function (line, idx) {
      var t = line.trim();
      if (/^class\s+\d/.test(t) || /^class\d/.test(t)) add(issues, "error", "E_CS_CLASS", "無效 class 名稱", idx + 1);
      if (/^(void|int|string|bool)\s+\d/.test(t)) add(issues, "error", "E_CS_NAME", "識別字不能以數字開頭", idx + 1);
    });
    return issues;
  }

  function lintCpp(text) {
    var issues = [];
    checkBraces(text, issues, "{", "}", "E_CPP_BRACE");
    checkBraces(text, issues, "(", ")", "E_CPP_PAREN");
    if (/(cout|cin)\b/.test(text) && !/#include\s*<iostream>/.test(text)) {
      add(issues, "warning", "W_CPP_IOSTREAM", "缺少 #include <iostream>", 1);
    }
    if (text.trim() && !/\bmain\s*\(/.test(text)) add(issues, "warning", "W_CPP_MAIN", "未找到 main", 1);
    text.split("\n").forEach(function (line, idx) {
      var t = line.trim();
      if (!t || t.indexOf("//") === 0 || t.indexOf("#") === 0) return;
      if (/^(return|cout|cin|int|double|float|char)\b/.test(t) && !/;\s*$/.test(t) && t.indexOf("{") === -1 && t.indexOf("}") === -1) {
        add(issues, "warning", "W_CPP_SEMI", "可能缺少分號 ;", idx + 1);
      }
      if (/^(int|void|double)\s+\d/.test(t)) add(issues, "error", "E_CPP_NAME", "識別字不能以數字開頭", idx + 1);
    });
    return issues;
  }

  function lintRust(text) {
    var issues = [];
    checkBraces(text, issues, "{", "}", "E_RS_BRACE");
    checkBraces(text, issues, "(", ")", "E_RS_PAREN");
    if (text.trim() && !/\bfn\s+main\s*\(/.test(text)) add(issues, "warning", "W_RS_MAIN", "未找到 fn main()", 1);
    text.split("\n").forEach(function (line, idx) {
      var t = line.trim();
      if (/^fn\s+\d/.test(t) || /^fn\d/.test(t) || (/^fn[^ \t(]/.test(t) && !/^fn\s/.test(t))) {
        add(issues, "error", "E_RS_FN", "無效 fn 語法／名稱", idx + 1);
      }
      if (/println!\s*[^(]/.test(t) && t.indexOf("println!") !== -1) {
        add(issues, "error", "E_RS_PRINTLN", "println! 需要括號", idx + 1);
      }
    });
    return issues;
  }

  function lintDll(text) {
    var issues = [];
    if (!/EXPORTS/i.test(text)) add(issues, "warning", "W_DLL_EXPORTS", "缺少 EXPORTS 區段", 1);
    if (!/LIBRARY/i.test(text)) add(issues, "warning", "W_DLL_LIBRARY", "建議加入 LIBRARY 名稱", 1);
    return issues;
  }

  var map = {
    html: lintHtml, css: lintCss, js1: lintJs, js2: lintJs, js3: lintJs,
    python: lintPython, python2: lintPython, python3: lintPython, python4: lintPython, python5: lintPython, cmdBat: lintBat, powershell: lintPs,
    swift: lintSwift, csharp: lintCs, cpp: lintCpp, rust: lintRust, dll: lintDll
  };

  return {
    lint: function (key, text) {
      var fn = map[key];
      try {
        return fn ? fn(text || "") : [];
      } catch (e) {
        return [{ severity: "error", code: "E_LINT_INTERNAL", message: String(e.message || e), line: 1, suggestion: "" }];
      }
    }
  };
})();
