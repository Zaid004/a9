// بنك إيسيات الكسور: الأسئلة والأجوبة من ملفات الإيسيات، مرتبة حسب المواضيع.
// البيانات بملف assets/essays-ortho.js وتنحمل بس لما الطالب يفتح الصفحة.
// "قريتها" تنحفظ على الجهاز (localStorage) لكل طالب.
(function () {
  "use strict";

  function A() { return window.A9; }
  function $(id) { return document.getElementById(id); }
  function esc(s) { return A().esc(s == null ? "" : s); }

  var data = null, loading = null;
  var st = { f: "all", g: "all", s: "", read: {} };

  function ver() {
    var sc = document.querySelector('script[src*="essays.js"]');
    var m = sc && sc.src.match(/v=([^&]+)/);
    return m ? m[1] : "1";
  }
  function load() {
    if (data) return Promise.resolve(data);
    if (loading) return loading;
    loading = new Promise(function (ok, bad) {
      var sc = document.createElement("script");
      sc.src = "assets/essays-ortho.js?v=" + ver();
      sc.onload = function () { data = window.A9_ESSAYS; ok(data); };
      sc.onerror = function () { loading = null; bad(new Error("load")); };
      document.head.appendChild(sc);
    });
    return loading;
  }

  function key() { var me = A().state.me; return "a9:essays:" + (me ? me.id : 0); }
  function readLoad() { try { st.read = JSON.parse(localStorage.getItem(key()) || "{}"); } catch (e) { st.read = {}; } }
  function readSave() { try { localStorage.setItem(key(), JSON.stringify(st.read)); } catch (e) {} }

  function groupName(id) { for (var i = 0; i < data.groups.length; i++) if (data.groups[i].id === id) return data.groups[i].name; return id; }

  function match(x) {
    if (st.g !== "all" && x.g !== st.g) return false;
    if (st.f === "imp" && !x.imp) return false;
    if (st.f === "past" && !x.past) return false;
    if (st.f === "unread" && st.read[x.id]) return false;
    if (st.s) {
      var hay = (x.q + " " + x.t).toLowerCase();
      if (hay.indexOf(st.s) < 0) return false;
    }
    return true;
  }

  function countRead() { var n = 0; data.items.forEach(function (x) { if (st.read[x.id]) n++; }); return n; }

  function head() {
    var n = data.items.length, r = countRead();
    $("es-sub").textContent = n + " سؤال من 4 ملفات · قريت " + r;
    $("es-bar").style.width = (r / n * 100) + "%";
    var c = { all: n, imp: 0, past: 0, unread: n - r };
    data.items.forEach(function (x) { if (x.imp) c.imp++; if (x.past) c.past++; });
    document.querySelectorAll("#es-filters [data-f]").forEach(function (b) {
      b.classList.toggle("on", b.dataset.f === st.f);
      b.setAttribute("aria-pressed", b.dataset.f === st.f);
      b.querySelector("span").textContent = c[b.dataset.f];
    });
    document.querySelectorAll("#es-groups [data-g]").forEach(function (b) {
      b.classList.toggle("on", b.dataset.g === st.g);
      b.setAttribute("aria-pressed", b.dataset.g === st.g);
    });
  }

  function renderList() {
    head();
    var list = data.items.filter(match), html = "", lastG = null, lastT = null, num = 0;
    list.forEach(function (x) {
      if (x.g !== lastG) { html += '<h2 class="es-g">' + esc(groupName(x.g)) + "</h2>"; lastG = x.g; lastT = null; }
      if (x.t !== lastT) { html += '<h3 class="es-t" dir="ltr">' + esc(x.t) + "</h3>"; lastT = x.t; }
      num++;
      var tags = (x.imp ? '<span class="es-tag imp">مهم</span>' : "") +
        (x.past ? '<span class="es-tag past">سنين' + (x.yr ? " " + esc(x.yr) : "") + "</span>" : "");
      html += '<details class="es-q' + (st.read[x.id] ? " read" : "") + '" data-id="' + x.id + '">' +
        '<summary><span class="es-n">' + num + '</span><span class="es-qt" dir="ltr">' + esc(x.q) + "</span>" +
        (tags ? '<span class="es-tags">' + tags + "</span>" : "") +
        '<span class="es-ok" aria-hidden="true"></span></summary><div class="es-body"></div></details>';
    });
    $("es-list").innerHTML = html || '<p class="es-empty">ماكو أسئلة بهذا الفلتر.</p>';
    $("es-count").textContent = list.length === data.items.length ? "" : list.length + " سؤال";
  }

  function block(b) {
    if (b.h) return '<h4 dir="ltr">' + esc(b.h) + "</h4>";
    if (b.li) return '<li dir="ltr">' + esc(b.li) + "</li>";
    if (b.p) return '<p dir="ltr">' + esc(b.p) + "</p>";
    if (b.t) {
      return '<div class="es-tw"><table dir="ltr">' + b.t.map(function (r, i) {
        return "<tr>" + r.map(function (c) { return i ? "<td>" + esc(c) + "</td>" : "<th>" + esc(c) + "</th>"; }).join("") + "</tr>";
      }).join("") + "</table></div>";
    }
    return "";
  }
  function answer(x) {
    var out = "", ul = false;
    x.a.forEach(function (b) {
      if (b.li && !ul) { out += "<ul>"; ul = true; }
      if (!b.li && ul) { out += "</ul>"; ul = false; }
      out += block(b);
    });
    if (ul) out += "</ul>";
    return (x.imp ? '<p class="es-imp">' + esc(x.imp) + "</p>" : "") +
      '<div class="es-a">' + out + "</div>" +
      '<p class="es-src" dir="ltr">' + esc(x.src.join(" · ")) + (x.ref.length ? "<br>" + x.ref.map(esc).join("<br>") : "") + "</p>" +
      '<button type="button" class="btn es-mark">' + (st.read[x.id] ? "شيل علامة قريتها" : "قريتها") + "</button>";
  }
  function byId(id) { for (var i = 0; i < data.items.length; i++) if (data.items[i].id === id) return data.items[i]; return null; }

  function open() {
    readLoad();
    $("es-list").innerHTML = '<p class="es-empty">دا تنحمل الإيسيات...</p>';
    load().then(function () {
      if (!$("es-groups").children.length) {
        $("es-groups").innerHTML = '<button type="button" data-g="all">كل المواضيع</button>' +
          data.groups.map(function (g) { return '<button type="button" data-g="' + g.id + '">' + esc(g.name) + "</button>"; }).join("");
      }
      renderList();
    }).catch(function () {
      $("es-list").innerHTML = '<p class="es-empty">ما گدرنا نحمل الإيسيات، تأكد من النت وارجع افتح الصفحة.</p>';
    });
  }

  function mini() {
    var el = $("es-mini"); if (!el) return;
    readLoad();
    var n = Object.keys(st.read).length;
    el.textContent = n ? "قريت " + n + " إيسي" : "أسئلة وأجوبة مرتبة حسب المواضيع، ويا مهمات الدكاترة";
  }

  $("es-filters").addEventListener("click", function (e) {
    var b = e.target.closest("[data-f]"); if (!b || !data) return;
    st.f = b.dataset.f; renderList();
  });
  $("es-groups").addEventListener("click", function (e) {
    var b = e.target.closest("[data-g]"); if (!b || !data) return;
    st.g = b.dataset.g; renderList();
  });
  var timer = null;
  $("es-search").addEventListener("input", function () {
    var v = this.value;
    clearTimeout(timer);
    timer = setTimeout(function () { st.s = v.trim().toLowerCase(); if (data) renderList(); }, 150);
  });
  // الجواب يترسم بس لما الطالب يفتح السؤال
  $("es-list").addEventListener("toggle", function (e) {
    var d = e.target; if (!d.classList || !d.classList.contains("es-q") || !d.open) return;
    var body = d.querySelector(".es-body");
    if (!body.innerHTML) body.innerHTML = answer(byId(d.dataset.id));
  }, true);
  $("es-list").addEventListener("click", function (e) {
    var b = e.target.closest(".es-mark"); if (!b) return;
    var d = b.closest(".es-q"), id = d.dataset.id;
    if (st.read[id]) delete st.read[id]; else st.read[id] = 1;
    readSave();
    d.classList.toggle("read", !!st.read[id]);
    b.textContent = st.read[id] ? "شيل علامة قريتها" : "قريتها";
    head();
    if (st.f === "unread" && st.read[id]) { d.open = false; }
  });

  window.A9E = { open: open, mini: mini };
})();
