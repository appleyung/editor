/* Lightweight syntax highlighter for textarea overlay */
window.WVI_HL = (function () {
  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function paint(code, mode) {
    var D = window.WVI_DICT || {};
    var keywords = [];
    if (mode === "html") {
      return code.replace(/(<!--[\s\S]*?-->)|(<\/?[a-zA-Z][\w:-]*|\s[a-zA-Z_:][\w:.-]*\s*=|"[^"]*"|'[^']*'|>)/g, function (m) {
        if (m.indexOf("<!--") === 0) return '<span class="tok-cmt">' + esc(m) + "</span>";
        if (m.charAt(0) === "<" || m === ">") return '<span class="tok-tag">' + esc(m) + "</span>";
        if (m.indexOf("=") !== -1) return '<span class="tok-attr">' + esc(m) + "</span>";
        if (m.charAt(0) === '"' || m.charAt(0) === "'") return '<span class="tok-str">' + esc(m) + "</span>";
        return esc(m);
      });
    }
    if (mode === "css") keywords = [];
    if (mode === "js1" || mode === "js2" || mode === "js3") keywords = (D.jsKeywords || []).concat(D.jsBuiltins || []);
    if (mode === "python") keywords = (D.pyKeywords || []).concat(D.pyBuiltins || []);
    if (mode === "cmdBat") keywords = D.batKeywords || [];
    if (mode === "powershell") keywords = (D.psKeywords || []).concat(D.psCmdlets || []);
    if (mode === "swift") keywords = D.swiftKeywords || [];
    if (mode === "csharp") keywords = D.csharpKeywords || [];
    if (mode === "cpp") keywords = D.cppKeywords || [];
    if (mode === "rust") keywords = D.rustKeywords || [];

    // tokenize roughly
    var re = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*"|`(?:\\.|[^`\\])*`|\b[A-Za-z_]\w*\b|\d+\.?\d*|[(){}\[\];,]|!=|===|==|<=|>=|=>|[+\-*/%=<>&|!]+)/g;
    if (mode === "css") {
      re = /(\/\*[\s\S]*?\*\/|"[^"]*"|'[^']*'|#[0-9a-fA-F]{3,8}|\b[a-z-]+\b|\d+\.?\d*[a-z%]*|[{}:;]|@[\w-]+)/g;
    }
    if (mode === "html") return esc(code);

    var out = "";
    var last = 0;
    var m;
    while ((m = re.exec(code)) !== null) {
      out += esc(code.slice(last, m.index));
      var t = m[0];
      var cls = "";
      if (/^\/\//.test(t) || /^\/\*/.test(t) || /^#/.test(t) && mode !== "css") cls = "tok-cmt";
      else if (/^["'`]/.test(t)) cls = "tok-str";
      else if (/^\d/.test(t) || (mode === "css" && /^#/.test(t))) cls = "tok-num";
      else if (mode === "css" && t.charAt(0) === "@") cls = "tok-kw";
      else if (mode === "css" && (D.cssProps || []).indexOf(t) !== -1) cls = "tok-prop";
      else if (keywords.indexOf(t) !== -1) cls = "tok-kw";
      else if (/^[(){}\[\];,]+$/.test(t)) cls = "tok-punc";
      else if (/^[+\-*/%=<>&|!]+$/.test(t)) cls = "tok-op";
      if (cls) out += '<span class="' + cls + '">' + esc(t) + "</span>";
      else out += esc(t);
      last = m.index + t.length;
    }
    out += esc(code.slice(last));
    return out;
  }
  return { paint: paint };
})();
