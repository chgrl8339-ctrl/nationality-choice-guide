// 국적선택신고 10개국어 웹 가이드 (mn, vi, en, ru, ko, my, bn, th, km, tl)
// 데이터: data-a.js, data-b.js

var DATA = window.__DATA || {};
var LANG_ORDER = ["mn", "vi", "en", "ru", "ko", "my", "bn", "th", "km", "tl"];

function detectInitialLang() {
  var seg = window.location.pathname.split("/").pop().replace(".html", "");
  if (DATA[seg]) return seg;
  var params = new URLSearchParams(window.location.search);
  var q = params.get("lang");
  if (q && DATA[q]) return q;
  if (window.DEFAULT_LANG && DATA[window.DEFAULT_LANG]) return window.DEFAULT_LANG;
  return "mn";
}

var state = {
  lang: detectInitialLang(),
  tab: "overview",
  answers: {},
  docs: {},
  tips: {}
};

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function diagQuestions(t) {
  var male = state.answers.gender === "male";
  var list = [
    { id: "gender", type: "choice", text: t.qGender.text, options: [
      { value: "male", label: t.qGender.male },
      { value: "female", label: t.qGender.female }
    ] },
    { id: "under22", type: "yesno", text: t.qUnder22 }
  ];
  if (male) {
    list.push({ id: "mil", type: "choice", text: t.qMil.text, options: t.qMil.options });
  }
  list.push({ id: "motherAfter", type: "yesno", text: t.qMotherAfter });
  if (state.answers.motherAfter === true) {
    list.push({ id: "exclusion", type: "yesno", text: t.qExclusion });
  }
  list.push({ id: "reserved", type: "yesno", text: t.qReserved });
  return list;
}

function diagReady(qs) {
  return qs.every(function (q) { return state.answers[q.id] !== undefined; });
}

function computeResult(t) {
  var a = state.answers;
  var male = a.gender === "male";
  var under22 = a.under22 === true;
  var mil = a.mil;
  var within2 = mil === "done_in" || mil === "exempt_in";
  var completedIn2 = mil === "done_in";
  var inPeriod = under22 || (male && within2);
  var purpose = a.motherAfter === true && a.exclusion !== true;
  var canSign = !purpose && (under22 || (male && completedIn2));

  var r;
  if (male && !under22 && mil === "none") r = "serve";
  else if (!inPeriod) r = "overdue";
  else if (purpose) r = "abandon";
  else if (!canSign) r = "serve";
  else if (a.motherAfter === true && a.exclusion === true) r = "signProof";
  else r = "sign";

  var notes = [];
  if (a.reserved === false) notes.push(t.notes.reserve);
  if (a.motherAfter === true && a.exclusion === true) notes.push(t.notes.proof);
  if (a.motherAfter === false) notes.push(t.notes.notOverseas);
  return { key: r, notes: notes };
}

function render() {
  var t = DATA[state.lang] || DATA.mn;
  var app = document.getElementById("app");
  if (!app) return;

  var langButtons = LANG_ORDER.map(function (code) {
    var item = DATA[code];
    if (!item) return "";
    var active = state.lang === code ? "active" : "";
    return '<button class="lang-btn ' + active + '" data-lang="' + code + '">' + item.flag + " " + item.langName + "</button>";
  }).join("");

  var tabButtons = t.tabs.map(function (tab) {
    var active = state.tab === tab.id ? "active" : "";
    return '<button class="tab-btn ' + active + '" data-tab="' + tab.id + '">' + tab.label + "</button>";
  }).join("");

  var bodyHtml = "";

  if (state.tab === "overview") {
    var cards = t.cards.map(function (c) {
      return '<div class="info-card"><div class="info-head"><span>' + c.icon + "</span><strong>" + c.label + '</strong></div><div class="info-val">' + c.value + "</div></div>";
    }).join("");

    var periodItems = t.periodItems.map(function (p) {
      return "<li>" + p + "</li>";
    }).join("");

    var methods = t.methodCards.map(function (m) {
      var items = m.items.map(function (i) { return "<li>" + i + "</li>"; }).join("");
      return '<div class="restrict-group ' + m.tone + '"><div class="restrict-head">' + m.title + '</div><ul class="restrict-list">' + items + "</ul></div>";
    }).join("");

    var overseasItems = t.overseasItems.map(function (it, i) {
      return '<div class="num-item"><div class="num">' + (i + 1) + '</div><div class="num-text">' + it + "</div></div>";
    }).join("");

    var guideItems = t.guideItems.map(function (g) {
      return "<li>" + g + "</li>";
    }).join("");

    bodyHtml =
      '<div class="grid-cards">' + cards + "</div>" +
      '<div class="panel">' +
        "<h2>" + t.periodTitle + "</h2>" +
        '<p class="muted">' + t.periodIntro + "</p>" +
        '<ul class="plain-list">' + periodItems + "</ul>" +
        '<div class="warn-box">' + t.periodNote + "</div>" +
      "</div>" +
      '<h2 class="sec-title">' + t.methodTitle + "</h2>" +
      methods +
      '<div class="panel overseas">' +
        "<h2>" + t.overseasTitle + "</h2>" +
        '<div class="def-box">' + t.overseasDef + "</div>" +
        '<p class="muted small">' + t.overseasNote + "</p>" +
        "<h3>" + t.overseasListTitle + "</h3>" +
        '<div class="num-list">' + overseasItems + "</div>" +
        '<div class="tip-box">' + t.overseasFootnote + "</div>" +
      "</div>" +
      '<div class="panel">' +
        "<h2>" + t.guideTitle + "</h2>" +
        '<ul class="plain-list guide">' + guideItems + "</ul>" +
      "</div>";
  } else if (state.tab === "diag") {
    var qs = diagQuestions(t);
    var qHtml = qs.map(function (q, qi) {
      var inner = "";
      if (q.type === "choice") {
        inner = q.options.map(function (o) {
          var sel = state.answers[q.id] === o.value ? "selected" : "";
          return '<button class="opt-btn ' + sel + '" data-q="' + q.id + '" data-val="' + o.value + '">' + o.label + "</button>";
        }).join("");
      } else {
        var val = state.answers[q.id];
        inner = '<div class="q-actions">' +
          '<button class="ans-btn yes ' + (val === true ? "selected" : "") + '" data-q="' + q.id + '" data-val="true">' + t.yesLabel + "</button>" +
          '<button class="ans-btn no ' + (val === false ? "selected" : "") + '" data-q="' + q.id + '" data-val="false">' + t.noLabel + "</button>" +
          "</div>";
      }
      return '<div class="q-card"><div class="q-text"><span class="q-num">' + (qi + 1) + '</span> ' + q.text + '</div><div class="q-opts">' + inner + "</div></div>";
    }).join("");

    var answered = qs.filter(function (q) { return state.answers[q.id] !== undefined; }).length;
    var resultHtml = '<p class="muted progress-line">' + t.progressLabel + " " + answered + " / " + qs.length + "</p>";

    if (diagReady(qs)) {
      var res = computeResult(t);
      var r = t.results[res.key];
      var tone = (res.key === "sign" || res.key === "signProof") ? "pass" : "warn";
      var noteHtml = res.notes.map(function (n) { return '<p class="result-note">' + n + "</p>"; }).join("");
      resultHtml =
        '<div class="result-box ' + tone + '">' +
          "<h3>" + r.t + "</h3>" +
          "<p>" + r.d + "</p>" +
          noteHtml +
        "</div>";
    }

    bodyHtml =
      '<div class="panel">' +
        "<h2>" + t.diagTitle + "</h2>" +
        '<p class="muted">' + t.diagIntro + "</p>" +
        '<div class="q-list">' + qHtml + "</div>" +
        resultHtml +
      "</div>";
  } else if (state.tab === "docs") {
    var done = t.documents.filter(function (d) { return !!state.docs[d.id]; }).length;
    var docs = t.documents.map(function (d) {
      var checked = !!state.docs[d.id];
      var tipOpen = !!state.tips[d.id];
      return '<div class="doc-card ' + (checked ? "done" : "") + '">' +
        '<div class="doc-row">' +
          '<input type="checkbox" id="' + d.id + '" data-doc="' + d.id + '" ' + (checked ? "checked" : "") + " />" +
          '<label class="doc-title" for="' + d.id + '">' + d.title + "</label>" +
          '<button class="tip-toggle" data-tip="' + d.id + '">' + (tipOpen ? "▲" : "▼") + "</button>" +
        "</div>" +
        (tipOpen ? '<div class="doc-tip">' + d.tip + "</div>" : "") +
      "</div>";
    }).join("");

    bodyHtml =
      '<div class="panel">' +
        "<h2>" + t.docsTitle + "</h2>" +
        '<p class="muted">' + t.docsIntro + "</p>" +
        '<div class="doc-progress"><span>' + done + " / " + t.documents.length + " " + t.docsCounter + "</span>" +
          '<button class="reset-btn" id="doc-reset">' + t.docsReset + "</button></div>" +
        '<div class="doc-list">' + docs + "</div>" +
      "</div>";
  }

  app.innerHTML =
    '<div class="topbar">' +
      '<a class="fb-badge" href="https://www.facebook.com/MonKoreaLaw" target="_blank" rel="noopener">' + t.badge + "</a>" +
      '<div class="lang-switch">' + langButtons + "</div>" +
    "</div>" +
    '<div class="hero"><h1>' + t.title + "</h1><p>" + t.subtitle + "</p></div>" +
    '<div class="tabs">' + tabButtons + "</div>" +
    bodyHtml +
    '<div class="footer-cta">' +
      '<div class="footer-title">' + t.footerTitle + "</div>" +
      '<div class="footer-desc">' + t.footerDesc + "</div>" +
      '<div class="footer-lines"><div>' + t.callKr + "</div><div>" + t.callMn + "</div></div>" +
      '<a class="cta-btn" href="https://m.me/112705039476845" target="_blank" rel="noopener">' + t.fbBtn + "</a>" +
    "</div>";

  app.querySelectorAll("[data-lang]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var next = btn.getAttribute("data-lang");
      if (DATA[next]) {
        state.lang = next;
        try { history.replaceState(null, "", next + ".html"); } catch (e) {}
        if (state.answers.mil && state.answers.gender !== "male") delete state.answers.mil;
        render();
        window.scrollTo(0, 0);
      }
    });
  });

  app.querySelectorAll("[data-tab]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      state.tab = btn.getAttribute("data-tab");
      render();
    });
  });

  app.querySelectorAll("[data-q]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var q = btn.getAttribute("data-q");
      var raw = btn.getAttribute("data-val");
      if (raw === "true") state.answers[q] = true;
      else if (raw === "false") state.answers[q] = false;
      else state.answers[q] = raw;
      if (q === "gender" && raw !== "male") delete state.answers.mil;
      if (q === "motherAfter" && raw === "false") delete state.answers.exclusion;
      render();
    });
  });

  app.querySelectorAll("[data-doc]").forEach(function (chk) {
    chk.addEventListener("change", function () {
      var id = chk.getAttribute("data-doc");
      state.docs[id] = chk.checked;
      render();
    });
  });

  app.querySelectorAll("[data-tip]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var id = btn.getAttribute("data-tip");
      state.tips[id] = !state.tips[id];
      render();
    });
  });

  var reset = document.getElementById("doc-reset");
  if (reset) {
    reset.addEventListener("click", function () {
      state.docs = {};
      state.tips = {};
      render();
    });
  }
}

render();
