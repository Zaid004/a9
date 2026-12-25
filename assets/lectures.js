// قائمة محاضرات النسائية والتوليد: كل طالب عنده صحاته الخاصة، تنحفظ بحسابه بالقاعدة.
// المربع الأخضر = خلصتها.
// المفاتيح: o1..o35 (Obstetrics) و g1..g21 (Gynecology) و v1..v2 (Videos).
// الدوال بالقاعدة: a9_lec_checks و a9_lec_set (supabase/lecture_checklist.sql).
(function () {
  "use strict";

  function A() { return window.A9; }
  function $(id) { return document.getElementById(id); }

  var O = ["Anatomy & Embryology of Female Reproductive System", "Antepartum Care", "Anemia in Pregnancy", "Abortion", "Diagnosis of Pregnancy", "Normal Labour, Delivery, and Postpartum Care", "Fetal Surveillance (CTG)", "Maternal & Perinatal Mortality", "Physiological Changes in Pregnancy", "Operative Intervention in Obstetrics", "Preterm Labour", "Abnormal Labour", "Antepartum Hemorrhage", "Postpartum Hemorrhage", "Hypertensive Disorders of Pregnancy", "Ectopic Pregnancy", "Puerperium", "Multiple Pregnancy", "Uterine Contractility & Dystocia I", "Uterine Contractility & Dystocia II", "Family & Intimate Partner Violence & Sexual Assault", "Viral & Parasitic Infections in Pregnancy", "Induction of Labour", "Diabetes Mellitus", "Analgesia & Anesthesia in Labour", "Subfertility", "Assisted Reproduction", "Prolonged Pregnancy & Intrauterine Fetal Death", "Amniotic Fluid Abnormalities", "Intrauterine Growth Restriction", "Shock in Obstetrics", "Drugs in Pregnancy", "Liver Disease in Pregnancy", "Thyroid Disease in Pregnancy", "Rhesus Alloimmunization"];
  var G = ["Menstrual Cycle - Influenced Disorders", "Life-Course Perspective of Women Health's Care & Principles of Clinical Practice", "Congenital Abnormalities of Female Reproductive Organs", "Abnormal Uterine Bleeding", "Genital Tract Infection", "Pelvic Pain", "Benign Conditions & Congenital Anomalies of Vulva & Vagina", "Genitourinary Dysfunction I", "Genitourinary Dysfunction II", "Benign & Malignant Tumour of Uterus", "Benign & Malignant Conditions of Cervix", "Family Planning", "Postmenopausal Bleeding", "Puberty & Disorders of Pubertal Development", "Laparoscopy & Hysteroscopy", "Operative Gynaecology", "Menopause", "Gestational Trophoblastic Disease", "Benign & Malignant Ovarian Tumour", "Principles of Cancer Therapy", "Amenorrhea, Oligomenorrhea & Hyperandrogenic Disorders"];
  var V = ["Maternal Ultrasonic & Serum Marker Screening", "Ultrasound in Obstetrics & Gynaecology"];
  var SUBJ = { o: { label: "Obstetrics", list: O }, g: { label: "Gynecology", list: G }, v: { label: "Videos", list: V } };
  var ORDER = ["o", "g", "v"];
  var TOTAL = O.length + G.length + V.length;

  var st = { cur: "o", done: {}, failed: false, owner: null };
  var pending = {}, saving = false;

  function cacheKey() { var me = A().state.me; return "a9:lec:" + (me ? me.id : 0); }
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
  function countAll() { return count("o") + count("g") + count("v"); }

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
    $("lec-sub").textContent = "النهائي الخميس 31 كانون الأول · خلصت " + countAll() + " من " + TOTAL;

    var html = "";
    list.forEach(function (t, k) {
      var i = k + 1, key = st.cur + i;
      var cls = st.done[key] ? " done" : "";
      html += '<li class="lec-row' + cls + '">' +
        '<label><input type="checkbox" class="lec-d" data-k="' + key + '"' + (st.done[key] ? " checked" : "") + ' aria-label="خلصتها" />' +
        '<span class="lec-n">' + i + '</span><span class="lec-t" dir="ltr">' + A().esc(t) + "</span></label></li>";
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
      (r || []).forEach(function (k) { st.done[k] = true; });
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
        var set = {}; s.items.forEach(function (k) { set[k] = 1; });
        var c = {}; ORDER.forEach(function (x) { c[x] = SUBJ[x].list.filter(function (_, i) { return set[x + (i + 1)]; }).length; });
        return { s: s, set: set, c: c, all: s.items.length };
      }).sort(function (a, b) { return b.all - a.all || (b.s.last || "").localeCompare(a.s.last || ""); });
      var started = rows.filter(function (x) { return x.all; }).length;
      $("lec-asub").textContent = started + " من " + rows.length + " طالب بدوا يصححون";
      $("lec-alist").innerHTML = rows.map(function (x) {
        var pc = Math.round(x.all / TOTAL * 100);
        var head = '<summary><span class="lec-aname">' + A().esc(x.s.name) + '</span><span class="lec-anum">' + x.all + " من " + TOTAL + "</span>" +
          '<span class="lec-abar"><i style="width:' + pc + '%"></i></span>' +
          '<span class="lec-asplit" dir="ltr">Obs ' + x.c.o + "/" + O.length + " · Gyn " + x.c.g + "/" + G.length + " · Videos " + x.c.v + "/" + V.length + "</span></summary>";
        if (!x.all) return '<div class="lec-astu none">' + head.replace("<summary>", '<div class="lec-asum">').replace("</summary>", "</div>") + "</div>";
        var body = ORDER.map(function (k) {
          var done = SUBJ[k].list.map(function (t, i) { return x.set[k + (i + 1)] ? '<li dir="ltr"><b>' + (i + 1) + "</b> " + A().esc(t) + "</li>" : ""; }).join("");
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
