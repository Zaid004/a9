// قائمة محاضرات الكسور: كل طالب عنده صحاته الخاصة، تنحفظ بحسابه بالقاعدة.
// المربع الأخضر = خلصتها.
// المفاتيح: a1..a25 (L1–L27، الـ24–25 والـ26–27 كل وحدة صحة) و b1..b26 (L28–L53).
// صحات النسائية القديمة (o و g و v) باقية بالقاعدة بس ما تنعرض.
// الدوال بالقاعدة: a9_lec_checks و a9_lec_set (supabase/lecture_checklist.sql).
(function () {
  "use strict";

  function A() { return window.A9; }
  function $(id) { return document.getElementById(id); }

  var A1 = [["1", "Introduction to Fractures & Orthopaedics"], ["2", "Amputations & Rehabilitation"], ["3", "General Principles of Fractures"], ["4", "Fracture Fixation & Complications"], ["5", "Fractures & Joint Injuries"], ["6", "Injuries of the Shoulder"], ["7", "Injuries of Upper Arm & Elbow"], ["8", "Injuries Around Elbow"], ["9", "Injuries of the Forearm"], ["10", "Injuries of the Wrist & Hand"], ["11", "Proximal Femur Fractures"], ["12", "Femur Shaft Fracture"], ["13", "Injuries of Knee & Leg"], ["14", "Injuries of Ankle & Foot"], ["15", "Trauma Pelvic Injuries"], ["16", "Fractures of the Acetabulum & Sacrococcygeal Injuries"], ["17", "Traumatic Dislocation of the Hip Joint"], ["18", "Injuries of the Spine I"], ["19", "Injuries of the Spine II"], ["20", "Injuries of the Spine III"], ["21", "Management of Major Injury"], ["22", "Bone Infection"], ["23", "Joint Infection"], ["24–25", "Bone Tumors"], ["26–27", "Malignant Bone Tumors"]];
  var B1 = [["28", "Osteonecrosis of the Femoral Head"], ["29", "Developmental Dysplasia of the Hip"], ["30", "Coxa Vara"], ["31", "Perthe's Disease"], ["32", "Slipped Capital Femoral Epiphysis"], ["33", "The Shoulder & Pectoral Girdle"], ["34", "Shoulder Instability & Disorders of the Scapula"], ["35", "Elbow & Forearm"], ["36", "The Wrist"], ["37", "The Hand"], ["38", "Deformities of the Knee"], ["39", "Meniscal Diseases"], ["40", "Chronic Ligamentous Instability"], ["41", "Miscellaneous Knee Problems"], ["42", "Flat Foot, Pes Cavus & Disorders of the Hindfoot"], ["43", "Types of Foot Deformities"], ["44", "Hallux Deformities & Deformities of the Lesser Toes"], ["45", "Diabetic Foot, Gouty Arthritis, Painful Foot & Toenail Disorders"], ["46", "Acute Intervertebral Disc Prolapse & Spondylolisthesis"], ["47", "Scoliosis & Kyphosis"], ["48", "Spinal Stenosis & Spinal Infection"], ["49", "Joint Replacement Surgery"], ["50", "Arthroscopy"], ["51", "Amputation"], ["52", "Bone Softening Diseases"], ["53", "Neuromuscular Disorders"]];
  var SUBJ = { a: { label: "L1 – L27", list: A1 }, b: { label: "L28 – L53", list: B1 } };
  var ORDER = ["a", "b"];
  var TOTAL = A1.length + B1.length;

  var st = { cur: "a", done: {}, failed: false, owner: null };
  var pending = {}, saving = false;

  function cacheKey() { var me = A().state.me; return "a9:lec-ortho:" + (me ? me.id : 0); }
  function readCache() {
    try {
      var c = JSON.parse(localStorage.getItem(cacheKey()) || "{}");
      st.done = c.done || {};
      (c.pending || []).forEach(function (k) { pending[k] = 1; });
    } catch (e) { st.done = {}; }
  }
  // pending: الصحات اللي بعدها ما وصلت للسيرفر، تبقى محفوظة حتى لو انسد التطبيق
  function writeCache() { try { localStorage.setItem(cacheKey(), JSON.stringify({ done: st.done, pending: Object.keys(pending) })); } catch (e) {} }

  function count(s) { var n = 0; SUBJ[s].list.forEach(function (_, i) { if (st.done[s + (i + 1)]) n++; }); return n; }
  function countAll() { return count("a") + count("b"); }

  function note(txt, bad) { var n = $("lec-note"); n.textContent = txt; n.classList.toggle("bad", !!bad); }
  function defaultNote() { note("صحح المحاضرة اللي تخلصها. الصحات تنحفظ بحسابك."); }

  function render() {
    ORDER.forEach(function (s) {
      var b = document.querySelector('#lec-tabs [data-lec="' + s + '"]');
      b.classList.toggle("on", s === st.cur);
      b.setAttribute("aria-selected", s === st.cur);
      b.querySelector("span").textContent = count(s) + " من " + SUBJ[s].list.length;
    });
    var list = SUBJ[st.cur].list, n = list.length, c = count(st.cur);
    $("lec-head").innerHTML = '<span>' + A().esc(SUBJ[st.cur].label) + "</span><span>" + c + " من " + n + "</span>";
    $("lec-bar").style.width = (c / n * 100) + "%";
    $("lec-sub").textContent = "النهائي الثلاثاء 12 كانون الثاني · خلصت " + countAll() + " من " + TOTAL;

    var html = "";
    list.forEach(function (it, k) {
      var i = k + 1, key = st.cur + i, t = it[1];
      var cls = st.done[key] ? " done" : "";
      html += '<li class="lec-row' + cls + '">' +
        '<label><input type="checkbox" class="lec-d" data-k="' + key + '"' + (st.done[key] ? " checked" : "") + ' aria-label="خلصتها" />' +
        '<span class="lec-n' + (it[0].length > 2 ? " wide" : "") + '" dir="ltr">' + it[0] + '</span><span class="lec-t" dir="ltr">' + A().esc(t) + "</span></label></li>";
    });
    $("lec-list").innerHTML = html;
  }

  // نحفظ كل محاضرة لحالها، وإذا وحدة ما انحفظت نرجع نحاول ويه التغيير الجاي
  function flush() {
    if (saving) return;
    var keys = Object.keys(pending); if (!keys.length) return;
    var k = keys[0]; delete pending[k];
    saving = true;
    A().rpc("a9_lec_set", { p_token: A().getToken(), p_item: k, p_done: !!st.done[k] }).then(function (r) {
      saving = false;
      if (!r || !r.ok) throw new Error("save");
      if (st.failed) { st.failed = false; defaultNote(); }
      writeCache(); flush();
    }).catch(function () {
      saving = false; pending[k] = 1; st.failed = true;
      note("ما انحفظت آخر صحة على حسابك، بس باقية على هذا الجهاز. راح نحاول مرة ثانية.", true);
    });
  }
  function change(key, on) {
    if (on) st.done[key] = true; else delete st.done[key];
    pending[key] = 1; writeCache(); render(); flush();
  }

  function open() {
    var me = A().state.me;
    if (st.owner !== (me && me.id)) { st.owner = me && me.id; pending = {}; }
    readCache(); defaultNote(); render();
    adminView();
    A().rpc("a9_lec_checks", { p_token: A().getToken() }).then(function (r) {
      // الصحات اللي بعدها ما وصلت للسيرفر تبقى مثل ما هي على الجهاز، والباقي ناخذه من السيرفر
      var keep = {};
      Object.keys(pending).forEach(function (k) { keep[k] = !!st.done[k]; });
      st.done = {};
      (r || []).forEach(function (k) { if (/^[ab]\d+$/.test(k)) st.done[k] = true; });
      Object.keys(keep).forEach(function (k) { if (keep[k]) st.done[k] = true; else delete st.done[k]; });
      writeCache(); render(); flush();
    }).catch(function () {
      note("ما گدرنا نجيب صحاتك من السيرفر هسه، هاي المحفوظة على هذا الجهاز.", true);
    });
  }

  // للأدمن: صحات كل الطلاب
  function adminView() {
    var me = A().state.me, box = $("lec-admin");
    box.hidden = !(me && me.is_admin); if (box.hidden) return;
    $("lec-asub").textContent = "نجيب الصحات...";
    A().rpc("a9_admin_lec_checks", { p_token: A().getToken() }).then(function (r) {
      if (!r || !r.ok) throw new Error("x");
      var rows = r.students.map(function (s) {
        var set = {}; s.items = s.items.filter(function (k) { return /^[ab]\d+$/.test(k); }); s.items.forEach(function (k) { set[k] = 1; });
        var c = {}; ORDER.forEach(function (x) { c[x] = SUBJ[x].list.filter(function (_, i) { return set[x + (i + 1)]; }).length; });
        return { s: s, set: set, c: c, all: s.items.length };
      }).sort(function (a, b) { return b.all - a.all || (b.s.last || "").localeCompare(a.s.last || ""); });
      var started = rows.filter(function (x) { return x.all; }).length;
      $("lec-asub").textContent = started + " من " + rows.length + " طالب بدوا يصححون";
      $("lec-alist").innerHTML = rows.map(function (x) {
        var pc = Math.round(x.all / TOTAL * 100);
        var head = '<summary><span class="lec-aname">' + A().esc(x.s.name) + '</span><span class="lec-anum">' + x.all + " من " + TOTAL + "</span>" +
          '<span class="lec-abar"><i style="width:' + pc + '%"></i></span>' +
          '<span class="lec-asplit" dir="ltr">L1–27 ' + x.c.a + "/" + A1.length + " · L28–53 " + x.c.b + "/" + B1.length + "</span></summary>";
        if (!x.all) return '<div class="lec-astu none">' + head.replace("<summary>", '<div class="lec-asum">').replace("</summary>", "</div>") + "</div>";
        var body = ORDER.map(function (k) {
          var done = SUBJ[k].list.map(function (t, i) { return x.set[k + (i + 1)] ? '<li dir="ltr"><b>L' + t[0] + "</b> " + A().esc(t[1]) + "</li>" : ""; }).join("");
          return done ? "<h4>" + SUBJ[k].label + "</h4><ul>" + done + "</ul>" : "";
        }).join("");
        return '<details class="lec-astu">' + head + '<div class="lec-adone">' + body + "</div></details>";
      }).join("");
    }).catch(function () { $("lec-asub").textContent = "ما گدرنا نجيب صحات الطلاب."; });
  }

  function mini() {
    var el = $("lec-mini"); if (!el) return;
    if (!saving && !Object.keys(pending).length) readCache();
    var all = countAll();
    el.textContent = all ? "خلصت " + all + " من " + TOTAL + " محاضرة" : "صحح المحاضرات اللي خلصتها قبل النهائي";
  }

  $("lec-tabs").addEventListener("click", function (e) {
    var b = e.target.closest("[data-lec]"); if (!b) return;
    st.cur = b.dataset.lec; render();
  });
  $("lec-list").addEventListener("change", function (e) {
    var t = e.target; if (!t.dataset.k) return;
    change(t.dataset.k, t.checked);
  });

  window.A9L = { open: open, mini: mini };
})();
