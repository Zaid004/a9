// هدية بالمظلة: يوم 27/12/2026 بس (بتوقيت بغداد)، لأول 3 طلاب يفتحون المنصة، بعد 3 دقايق من الفتح.
// السيرفر يقرر منو ياخذها (a9_gift)، والمتصفح يتأكد من التاريخ هم.
(function () {
  "use strict";
  var DAY_START = Date.UTC(2026, 11, 26, 21), DAY_END = Date.UTC(2026, 11, 27, 21); // 27/12 ببغداد
  var DELAY = 3 * 60 * 1000, T0 = Date.now(), started = false, token = null;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function today() { var n = Date.now(); return n >= DAY_START && n < DAY_END; }
  function rpc(fn) {
    var C = window.A9_CONFIG;
    return fetch(C.url + "/rest/v1/rpc/" + fn, { method: "POST", headers: { "Content-Type": "application/json", apikey: C.key }, body: JSON.stringify({ p_token: token }) })
      .then(function (r) { return r.ok ? r.json() : null; });
  }
  // مفاجأة لطالب معين (فيديو) تنزل مثل الهدية، يقررها السيرفر (a9_surprise)
  var surTimer = null, surBusy = false;
  function checkSurprise() {
    if (surBusy || document.hidden || !token || document.getElementById("gift")) return;
    surBusy = true;
    rpc("a9_surprise").then(function (r) {
      surBusy = false;
      if (r && r.ok) { clearInterval(surTimer); drop({ surprise: r }); }
    }).catch(function () { surBusy = false; });
  }
  function start(t) {
    if (!t) return;
    token = t;
    if (!surTimer) { setTimeout(checkSurprise, 1500); surTimer = setInterval(checkSurprise, 20000); }
    if (started || !today()) return;
    started = true;
    rpc("a9_gift").then(function (r) {
      if (!r || !r.ok) return;
      var wait = Math.max(0, DELAY - (Date.now() - T0));
      if (location.search.indexOf("giftnow") !== -1) wait = 300;
      setTimeout(whenVisible, wait);
    }).catch(function () {});
  }
  function whenVisible() {
    if (!today()) return;
    if (!document.hidden) return drop();
    document.addEventListener("visibilitychange", function on() { if (!document.hidden) { document.removeEventListener("visibilitychange", on); drop(); } });
  }
  var CANOPY = '<svg class="gf-canopy" viewBox="0 0 200 110" aria-hidden="true">' +
    '<path d="M6 70 Q100 -40 194 70 Q170 58 147 70 Q123 58 100 70 Q77 58 53 70 Q30 58 6 70Z" fill="#d62828"/>' +
    '<path d="M53 70 Q62 10 100 4 Q80 20 77 64 Q65 60 53 70Z M147 70 Q138 10 100 4 Q120 20 123 64 Q135 60 147 70Z" fill="#fff"/>' +
    '<path d="M100 4 Q92 30 100 66 Q108 30 100 4Z" fill="#14532d" opacity=".9"/>' +
    '<g stroke="#5b4636" stroke-width="1.3" fill="none" opacity=".85"><path d="M8 70 L84 108"/><path d="M53 70 L90 108"/><path d="M147 70 L110 108"/><path d="M192 70 L116 108"/></g></svg>';
  function drop(opt) {
    opt = opt || {};
    if (document.getElementById("gift")) return;
    var sur = opt.surprise;
    var el = document.createElement("div");
    el.id = "gift"; el.className = "gf" + (reduce ? " still" : "");
    el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "هدية");
    el.innerHTML = '<button type="button" class="gf-x" aria-label="سكّر">&times;</button>' +
      '<div class="gf-fall"><div class="gf-sway">' + CANOPY +
      '<button type="button" class="gf-box" aria-label="وصلتك هدية، اضغط لفتحها">' +
      '<span class="gf-lid"><i></i></span><span class="gf-body"><i></i></span></button>' +
      '<p class="gf-txt">وصلتك هدية<br /><small>اضغط لفتحها</small></p></div></div>' +
      (sur ? '<div class="gf-open" hidden><div class="gf-burst"></div><p class="gf-cap"></p><video class="gf-video" playsinline controls preload="auto"></video></div>' :
      '<div class="gf-open" hidden><div class="gf-burst"></div><img class="gf-noah" src="icons/gift-noah.webp" alt="نوح" />' +
      '<form class="gf-wish"><label for="gf-wish-t">أطلب هديتك من بابا نوئيل</label><textarea id="gf-wish-t" maxlength="300" rows="2">أريد إمتياز بالنسائية</textarea>' +
      '<button type="submit" class="gf-go">تحقيق الأمنية</button><p class="gf-msg" hidden></p></form>' +
      '</div>');
    document.body.appendChild(el);
    if (sur) {
      el.dataset.sid = sur.id; el.querySelector(".gf-cap").textContent = sur.caption; el.querySelector(".gf-video").src = sur.video;
      if (sur.label) { el.querySelector(".gf-txt").innerHTML = ""; el.querySelector(".gf-txt").append(sur.label, document.createElement("br")); var sm = document.createElement("small"); sm.textContent = "اضغط لفتحها"; el.querySelector(".gf-txt").appendChild(sm); el.setAttribute("aria-label", sur.label); el.querySelector(".gf-box").setAttribute("aria-label", sur.label + "، اضغط لفتحها"); }
    }
    requestAnimationFrame(function () { el.classList.add("in"); });
    if (!sur) el.querySelector(".gf-wish").addEventListener("submit", function (e) { e.preventDefault(); wish(el); });
    el.addEventListener("click", function (e) {
      if (e.target.closest(".gf-x") || e.target.closest(".gf-done")) return close(el);
      if (e.target.closest(".gf-box") && !el.classList.contains("opened")) return open(el);
    });
  }
  function open(el) {
    el.classList.add("opened");
    var sid = el.dataset.sid, v = el.querySelector(".gf-video");
    if (sid) {
      var C = window.A9_CONFIG;
      fetch(C.url + "/rest/v1/rpc/a9_surprise_open", { method: "POST", headers: { "Content-Type": "application/json", apikey: C.key }, body: JSON.stringify({ p_token: token, p_id: Number(sid) }) }).catch(function () {});
      if (v) { var pl = v.play(); if (pl && pl.catch) pl.catch(function () {}); }
    } else rpc("a9_gift_open").catch(function () {});
    setTimeout(function () { el.querySelector(".gf-open").hidden = false; el.classList.add("reveal"); }, reduce ? 0 : 650);
  }
  function wish(el) {
    var t = el.querySelector("#gf-wish-t"), b = el.querySelector(".gf-go"), msg = el.querySelector(".gf-msg"), v = t.value.trim();
    if (v.length < 2) { t.focus(); return; }
    b.disabled = true; b.textContent = "دا نرسلها...";
    var C = window.A9_CONFIG;
    fetch(C.url + "/rest/v1/rpc/a9_gift_wish", { method: "POST", headers: { "Content-Type": "application/json", apikey: C.key }, body: JSON.stringify({ p_token: token, p_wish: v }) })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (r) {
        if (r && r.ok) { t.disabled = true; b.hidden = true; msg.hidden = false; msg.textContent = "وصلت أمنيتك لبابا نوئيل"; return; }
        b.disabled = false; b.textContent = "تحقيق الأمنية";
        msg.hidden = false; msg.textContent = r && r.error === "done" ? "طلبت أمنيتك قبل." : r && r.error === "bad_words" ? "بابا نوئيل ما يقبل هالكلام، اكتب أمنية ثانية." : "ما وصلت، جرب مرة ثانية.";
      }).catch(function () { b.disabled = false; b.textContent = "تحقيق الأمنية"; msg.hidden = false; msg.textContent = "ما وصلت، جرب مرة ثانية."; });
  }
  function close(el) { var v = el.querySelector(".gf-video"); if (v) v.pause(); el.classList.add("out"); setTimeout(function () { el.remove(); }, 350); }
  window.A9Gift = { start: start };
})();
