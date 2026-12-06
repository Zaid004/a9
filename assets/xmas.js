// زينة الكرسمس: سلسلة أضواء فوق الشاشة، وثلج خفيف يذوب بعد ثواني.
// تختفي تلقائياً بتاريخ الانتهاء (منتصف الليل بتوقيت بغداد). السيرفر يتأكد، والمتصفح يتأكد هم (حتى لو الصفحة محفوظة بالكاش).
(function () {
  "use strict";
  var DEFAULT_END = "2027-01-01";
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  // منتصف الليل ببغداد (UTC+3) لتاريخ YYYY-MM-DD
  function endTime(d) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || "") || /^(\d{4})-(\d{2})-(\d{2})$/.exec(DEFAULT_END);
    return Date.UTC(+m[1], +m[2] - 1, +m[3]) - 3 * 3600 * 1000;
  }
  function expired(d) { return Date.now() >= endTime(d); }

  function garland() {
    if (document.getElementById("xmas-lights")) return;
    var n = window.innerWidth >= 768 ? 28 : 14;
    var box = document.createElement("div");
    box.id = "xmas-lights"; box.className = "xmas-lights" + (reduce ? " still" : ""); box.setAttribute("aria-hidden", "true");
    var cols = ["r", "g", "t", "w"], html = "";
    for (var i = 0; i < n; i++) html += '<i class="b ' + cols[i % 4] + '" style="animation-delay:' + ((i * 0.37) % 2.4).toFixed(2) + 's"></i>';
    box.innerHTML = html;
    document.body.appendChild(box);
  }

  // ندفة ثلج كرستال: 6 أذرع، وبكل ذراع فرعين صغار
  var ARM = '<path d="M12 12V2.5M12 6l-2.6-2.2M12 6l2.6-2.2M12 9l-1.8-1.5M12 9l1.8-1.5"/>';
  var CRYSTAL = '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">' +
    [0, 60, 120, 180, 240, 300].map(function (r) { return '<g transform="rotate(' + r + ' 12 12)">' + ARM + "</g>"; }).join("") +
    '</g><circle cx="12" cy="12" r="1.6" fill="currentColor"/></svg>';

  function snow() {
    if (reduce) return;
    var box = document.createElement("div");
    box.className = "xmas-snow"; box.setAttribute("aria-hidden", "true");
    var html = "";
    for (var i = 0; i < 14; i++) {
      var size = 12 + Math.random() * 6, left = Math.random() * 100, dur = 5 + Math.random() * 2, delay = Math.random() * 0.8;
      html += '<i style="left:' + left.toFixed(1) + "%;width:" + size.toFixed(1) + "px;height:" + size.toFixed(1) + "px;animation-duration:" + dur.toFixed(1) + "s," + "2s;animation-delay:" + delay.toFixed(2) + 's,3s">' + CRYSTAL + "</i>";
    }
    box.innerHTML = html;
    document.body.appendChild(box);
    setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 5000);
  }

  function remove() {
    var l = document.getElementById("xmas-lights"); if (l) l.parentNode.removeChild(l);
    document.querySelectorAll(".xmas-snow").forEach(function (s) { s.parentNode.removeChild(s); });
  }

  function apply(cfg) {
    if (!cfg || !cfg.on || expired(cfg.end)) { remove(); return; }
    garland();
    if (cfg.snow && !sessionStorageSeen()) snow();
  }
  // الثلج مرة وحدة بكل فتحة للمنصة، مو كل ما تتنقل بين الصفحات
  function sessionStorageSeen() {
    try { if (sessionStorage.getItem("a9:snow")) return true; sessionStorage.setItem("a9:snow", "1"); } catch (e) {}
    return false;
  }

  function start() {
    var cfg = window.A9_CONFIG || {};
    var url = cfg.url, key = cfg.key;
    if (!url || !key) return;
    fetch(url + "/rest/v1/rpc/a9_xmas", { method: "POST", headers: { "Content-Type": "application/json", apikey: key }, body: "{}" })
      .then(function (r) { return r.json(); }).then(function (c) { window.A9_XMAS_END_DATE = c && c.end; apply(c); }).catch(function () {});
    // إذا بقت الصفحة مفتوحة لحد منتصف الليل، تختفي بوقتها
    setInterval(function () { if (document.getElementById("xmas-lights") && expired(window.A9_XMAS_END_DATE)) remove(); }, 60000);
  }
  window.A9_XMAS = { apply: apply, remove: remove };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
