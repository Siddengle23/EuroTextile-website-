/* ============================================================================
   Euro Textile Spares — site interactions
   Depends on data.js (NAVELS, NAVEL_MACHINES, AUTOCONER_PARTS, AUTOCORO_PARTS,
   RIETER_PARTS, ZINSER_PARTS, RIETER_STEEL_BELTS, ROTOR_CUP_BEARING, SOLID_ROTOR,
   TWIN_DISCS, FRICTION_DISC, PU_FRICTION_WHEEL)
   ========================================================================== */
(function () {
  "use strict";

  var FALLBACK = '<svg class="part-fallback" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 15l4-4 4 4 4-5 4 4"/></svg>';
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  // "images/parts/autocoro-v2-11.jpg" -> "part-autocoro-v2-11": the id every catalogue card carries,
  // so a link can point at one part (the hero parts do, index.html). Unique because every photo
  // filename is; derived from data.js, so there is no id list to keep in sync. Renaming a photo
  // changes its id and silently breaks any link to it.
  function cardId(img) { return "part-" + String(img).split("/").pop().replace(/\.[a-z]+$/i, ""); }

  /* ---- Part card (image + English name, optional RSM code) ---------------- */
  // The photo is a <button>, not a <div>: it opens the lightbox, so it has to be reachable
  // and operable from the keyboard. wireLightbox() delegates on [data-img], so the tag it
  // lives on is not what wires the zoom — but changing it back to a div would silently make
  // every catalog photo mouse-only again.
  function partCard(p) {
    var code = p.code ? '<span class="code">' + esc(p.code) + "</span>" : "";
    var search = (p.en + " " + (p.code || "") + " " + (p.group || "")).toLowerCase();
    return '<div class="part-card" id="' + esc(cardId(p.img)) + '" data-search="' + esc(search) + '">' +
      '<button type="button" class="part-photo" data-img="' + esc(p.img) + '" ' +
        'data-label="' + esc(p.en) + '" aria-label="Enlarge photo: ' + esc(p.en) + '">' +
        FALLBACK +
        '<img loading="lazy" src="' + esc(p.img) + '" alt="' + esc(p.en) + '" ' +
        'onload="this.previousSibling && this.previousSibling.remove && this.previousSibling.remove()" ' +
        'onerror="this.remove()">' +
      "</button>" +
      '<div class="part-text">' + code + '<span class="en">' + esc(p.en) + "</span></div>" +
    "</div>";
  }
  function renderFlat(id, parts) {
    var el = document.getElementById(id);
    if (!el || !parts) return;
    el.innerHTML = parts.map(partCard).join("");
    updateCount(id);
  }

  /* ---- Rotor type tables (PhiComp AG) -------------------------------------- */
  // The coating is the suffix of the rotor type: "C536/U-DN" -> "DN", "T 34 DDN" -> "DDN".
  // Longest alternatives first, so DDN/DD/DN win over a bare D. Derived rather than stored
  // in data.js so it can never drift out of sync with the type name.
  function coatingOf(type) {
    var m = /(DDN|DD|DN|D|N)$/.exec(type);
    return m ? m[1] : "";
  }
  // Leaflet p.3: "D: > 20'000 h, DD: > 35'000 h". N is only a smooth top layer over the same
  // diamond coating, so DN tracks D and DDN tracks DD.
  function serviceLife(type) {
    var c = coatingOf(type);
    if (c === "N") return "—";          // no diamond layer, no stated life
    return c.indexOf("DD") === 0 ? "> 35,000 h" : "> 20,000 h";
  }
  // Search on the type alone — the coating suffix is already part of it. Appending
  // coatingOf() as well would make "T 34 D"+"D" normalise to "t34dd" and collide with
  // "T 34 DD", so a search for T34DD would wrongly return the plain-D rotor too.
  function rotorCupRow(r) {
    var search = r.type.toLowerCase();
    return '<tr data-search="' + esc(search) + '">' +
      "<td>" + esc(r.type) + "</td>" +
      "<td>&lt; " + esc(r.speed) + " rpm</td>" +
      "<td>" + esc(serviceLife(r.type)) + "</td>" +
    "</tr>";
  }
  function renderRotorCupTable() {
    var el = document.getElementById("rotorCupTable");
    if (!el || typeof ROTOR_CUP_BEARING === "undefined") return;
    el.innerHTML = ROTOR_CUP_BEARING.map(rotorCupRow).join("");
    updateCount("rotorCupTable");
  }
  // Every SolidRotor is DD-coated for Autocoro 8-11, so service life and warranty are stated
  // once beside the list and the type is the only value that varies — chips rather than a
  // one-column table. The [data-search] attribute is what the search wires onto, not the tag.
  function solidRotorChip(r) {
    return '<li data-search="' + esc(r.type.toLowerCase()) + '">' + esc(r.type) + "</li>";
  }
  function renderSolidRotorList() {
    var el = document.getElementById("solidRotorTable");
    if (!el || typeof SOLID_ROTOR === "undefined") return;
    el.innerHTML = SOLID_ROTOR.map(solidRotorChip).join("");
    updateCount("solidRotorTable");
  }

  /* ---- Friction Disc / PU Friction Wheel tables (CPU) ---------------------- */
  // No per-SKU photography for either family (the catalogue shows one composite cluster photo
  // per family, not one clean shot per lettered type) — same situation as ROTOR_CUP_BEARING
  // above, so these render as text tables too.
  function frictionDiscRow(r) {
    var search = r.type.toLowerCase();
    return '<tr data-search="' + esc(search) + '">' +
      "<td>" + esc(r.type) + "</td>" +
      "<td>" + esc(r.od) + "</td>" +
      "<td>" + esc(r.thickness) + "</td>" +
      "<td>" + esc(r.bore) + "</td>" +
    "</tr>";
  }
  function renderFrictionDiscTable() {
    var el = document.getElementById("frictionDiscTable");
    if (!el || typeof FRICTION_DISC === "undefined") return;
    el.innerHTML = FRICTION_DISC.map(frictionDiscRow).join("");
    updateCount("frictionDiscTable");
  }
  function puFrictionWheelRow(r) {
    var search = (r.type + " " + r.code).toLowerCase();
    return '<tr data-search="' + esc(search) + '">' +
      "<td>" + esc(r.type) + "</td>" +
      "<td>" + esc(r.code) + "</td>" +
      "<td>" + esc(r.od) + "</td>" +
    "</tr>";
  }
  function renderPUFrictionWheelTable() {
    var el = document.getElementById("puFrictionWheelTable");
    if (!el || typeof PU_FRICTION_WHEEL === "undefined") return;
    el.innerHTML = PU_FRICTION_WHEEL.map(puFrictionWheelRow).join("");
    updateCount("puFrictionWheelTable");
  }

  /* ---- Steel strips / conveyor belts, Rieter ring frames (Samatex) --------- */
  // A-F are the dimension letters on the RSM.R100 drawing above the table, not part
  // attributes with names of their own — the legend beside the table is what decodes them.
  // The three "Lock" rows only carry A and B, so blanks render as an em dash rather than
  // leaving visibly empty cells in a 9-column table.
  function beltCell(v) { return "<td>" + (v ? esc(v) : "—") + "</td>"; }
  function steelBeltRow(r) {
    // "with coating" is in the search string so the catalogue's own wording finds the
    // coated rows, the same way a visitor would type it off the printed table.
    var search = (r.name + " " + r.code + (r.coated ? " with emery coating" : "")).toLowerCase();
    return '<tr data-search="' + esc(search) + '">' +
      "<td>" + esc(r.name) + "</td>" +
      "<td>" + esc(r.code) + "</td>" +
      beltCell(r.a) + beltCell(r.b) + beltCell(r.c) +
      beltCell(r.d) + beltCell(r.e) + beltCell(r.f) +
      "<td>" + (r.coated ? "With emery coating" : "—") + "</td>" +
    "</tr>";
  }
  function renderSteelBeltTable() {
    var el = document.getElementById("steelBeltTable");
    if (!el || typeof RIETER_STEEL_BELTS === "undefined") return;
    el.innerHTML = RIETER_STEEL_BELTS.map(steelBeltRow).join("");
    updateCount("steelBeltTable");
  }

  /* ---- Navels ------------------------------------------------------------- */
  // data.js series string -> the anchor id and short heading the Products dropdown's Navels
  // sub-links point at. Keep this in sync with those four <a data-sub="..."> in index.html —
  // an entry missing here still renders (raw series string, no id), it just can't be linked to.
  var NAVEL_SERIES = {
    "Quality — high performance": { id: "sub-navel-high-performance", label: "High Performance" },
    "Basic — standard":           { id: "sub-navel-standard",         label: "Standard" },
    "Smooth — even yarn":         { id: "sub-navel-even-yarn",        label: "Even Yarn" },
    "Soft — high volume yarn":    { id: "sub-navel-high-volume-yarn", label: "High Volume Yarn" }
  };
  function renderNavels() {
    var grid = document.getElementById("navelGrid");
    if (!grid || typeof NAVELS === "undefined") return;
    // NAVELS is already in catalogue order (4 per series), so a heading whenever the series
    // changes is enough — no sorting or bucketing. .parts-group-title is grid-column: 1/-1,
    // so it spans the row rather than sitting in a card slot.
    var seen = null;
    grid.innerHTML = NAVELS.map(function (n) {
      var head = "";
      if (n.series !== seen) {
        seen = n.series;
        var s = NAVEL_SERIES[n.series];
        head = '<h4 class="parts-group-title"' + (s ? ' id="' + s.id + '"' : "") + ">" +
               esc(s ? s.label : n.series) + "</h4>";
      }
      // Everything printed on the card is searchable, so "denim", "knitting" or "viscose"
      // finds navels as readily as a type name does. "Broell navel" is the photo's own label, so
      // a search for "navel" (from any range, F24) finds the cards too.
      var search = ["Broell navel", n.type, n.series, n.fibre, n.counts, n.endUse].concat(n.benefits).join(" ").toLowerCase();
      return head +
        '<article class="navel-card" id="' + esc(cardId(n.img)) + '" data-search="' + esc(search) + '">' +
        '<button type="button" class="navel-photo" data-img="' + esc(n.img) + '" ' +
          'data-label="Broell navel ' + esc(n.type) + '" aria-label="Enlarge photo: Broell navel ' + esc(n.type) + '">' +
          '<img loading="lazy" src="' + esc(n.img) + '" alt="Broell navel ' + esc(n.type) + '" ' +
          'onerror="this.parentNode.style.background=\'var(--primary-soft)\';this.remove();"></button>' +
        '<div class="navel-info">' +
          '<span class="type">' + esc(n.type) + "</span>" +
          '<span class="series">' + esc(n.series) + "</span>" +
          '<p class="navel-spec"><b>Fibre:</b> ' + esc(n.fibre) + "</p>" +
          '<p class="navel-spec"><b>Counts:</b> ' + esc(n.counts) + "</p>" +
          '<p class="navel-spec"><b>Use:</b> ' + esc(n.endUse) + "</p>" +
          '<ul class="navel-benefits">' + n.benefits.map(function (b) { return "<li>" + esc(b) + "</li>"; }).join("") + "</ul>" +
        "</div></article>";
    }).join("");
    updateCount("navelGrid");
    var ml = document.getElementById("navelMachines");
    if (ml && typeof NAVEL_MACHINES !== "undefined") {
      ml.innerHTML = NAVEL_MACHINES.map(function (m) { return "<li>" + esc(m) + "</li>"; }).join("");
    }
  }

  /* ---- Parts search ------------------------------------------------------- */
  function normalizeSearch(s) { return s.replace(/[^a-z0-9]/g, ""); }
  // The one match test every search uses. qNorm is empty when the query has no a-z or 0-9 in it
  // ("-", or a word typed in Hindi), and indexOf("") matches everything, so it only counts when set.
  function matchesQuery(raw, q, qNorm) {
    return raw.indexOf(q) !== -1 || (qNorm !== "" && normalizeSearch(raw).indexOf(qNorm) !== -1);
  }
  function updateCount(id) {
    var el = document.getElementById(id);
    var badge = document.querySelector('.parts-count[data-count="' + id + '"]');
    if (!el || !badge) return;
    var visible = 0, total = 0;
    var folded = isFolded(el);
    el.querySelectorAll("[data-search]").forEach(function (c) {
      if (c.style.display === "none") return;
      total++;
      if (!(folded && c.classList.contains("row-extra"))) visible++;
    });
    // While a long table is folded (wireRowCollapse) the badge says so: "8 of 37 parts shown".
    badge.textContent = (folded ? visible + " of " + total : visible) + " part" + (total === 1 ? "" : "s") + " shown";
  }

  /* ---- Folded long tables (F9) -----------------------------------------------
     A <tbody data-collapse-rows="N" data-collapse-noun="…"> shows its first N rows plus a
     "Show all 37 …" button until the visitor expands it. A search query always shows every match
     (the fold only applies with an empty box), so search still covers the whole table. The fold is
     a class on .table-scroll and .row-extra on the rows past N, never inline display: inline
     display belongs to filterContainer(). */
  function isFolded(el) {
    var sc = el.hasAttribute("data-collapse-rows") && el.closest(".table-scroll");
    return !!(sc && sc.classList.contains("rows-collapsed"));
  }
  function syncRowCollapse(el, hasQuery) {
    if (!el.hasAttribute("data-collapse-rows") || !el._fold) return;
    el._fold.scroll.classList.toggle("rows-collapsed", !hasQuery && !el._fold.open);
    el._fold.btn.hidden = hasQuery;
  }
  function wireRowCollapse() {
    document.querySelectorAll("tbody[data-collapse-rows]").forEach(function (tb) {
      var n = parseInt(tb.getAttribute("data-collapse-rows"), 10) || 8;
      var rows = tb.querySelectorAll("tr[data-search]");
      var scroll = tb.closest(".table-scroll");
      if (!scroll || rows.length <= n) return;
      for (var i = n; i < rows.length; i++) rows[i].classList.add("row-extra");
      var noun = tb.getAttribute("data-collapse-noun") || "rows";
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn-outline btn-sm rows-toggle";
      btn.setAttribute("aria-controls", tb.id);
      var fold = tb._fold = { scroll: scroll, btn: btn, open: false };
      function paint() {
        btn.setAttribute("aria-expanded", fold.open ? "true" : "false");
        btn.textContent = fold.open ? "Show fewer " + noun : "Show all " + rows.length + " " + noun;
      }
      btn.addEventListener("click", function () {
        var before = btn.getBoundingClientRect().top;
        fold.open = !fold.open;
        paint();
        syncRowCollapse(tb, false);
        updateCount(tb.id);
        // Folding back removes ~1,300px of rows above the button. Shift the page by exactly that,
        // instantly, so the button stays under the pointer. Chrome's scroll anchoring may already
        // have done it (then the shift is 0); Safari has no scroll anchoring. Expanding needs
        // nothing: the new rows open below the visitor's place.
        if (!fold.open) {
          var shift = btn.getBoundingClientRect().top - before;
          if (Math.abs(shift) > 1) window.scrollBy({ top: shift, behavior: "instant" });
        }
      });
      paint();
      scroll.insertAdjacentElement("afterend", btn);
      scroll.classList.add("rows-collapsed");
      updateCount(tb.id);
    });
  }
  function filterContainer(el, q, qNorm) {
    var anyVisible = false;
    el.querySelectorAll("[data-search]").forEach(function (c) {
      var raw = c.getAttribute("data-search");
      var show = !q || matchesQuery(raw, q, qNorm);
      c.style.display = show ? "" : "none";
      if (show) anyVisible = true;
    });
    el.querySelectorAll(".parts-group-title").forEach(function (title) {
      var any = false, node = title.nextElementSibling;
      while (node && !node.classList.contains("parts-group-title")) {
        if (node.hasAttribute("data-search") && node.style.display !== "none") any = true;
        node = node.nextElementSibling;
      }
      title.style.display = any ? "" : "none";
    });
    return anyVisible;
  }
  // The "no results" line under a search target. Built as DOM, never innerHTML, because it
  // repeats the visitor's own query. withCta adds the "Enquire about “…”" button: wireSearch()
  // asks for it only when the whole search came up empty (every target of that box), and only on
  // the first target, so a box driving several targets shows one button, not one per target.
  // The grids are a selection of the range (PRODUCT.md), so this is the visitor most likely to
  // enquire; the button carries the query into the contact form (prefillEnquiry, wireEnquiry).
  // How many [data-search] items in each OTHER panel match the query (F24), regardless of what
  // that panel's own search box currently shows. Same test as filterContainer().
  function matchesElsewhere(input, q, qNorm) {
    var here = input.closest(".cat-panel");
    var out = [];
    if (!q) return out;
    document.querySelectorAll(".cat-panel").forEach(function (p) {
      if (p === here) return;
      var n = 0;
      p.querySelectorAll("[data-search]").forEach(function (c) {
        var raw = c.getAttribute("data-search");
        if (matchesQuery(raw, q, qNorm)) n++;
      });
      var cat = p.getAttribute("data-panel");
      var tab = document.querySelector('.cat-tab[data-cat="' + cat + '"]');
      if (n) out.push({ cat: cat, label: tab ? tab.textContent.trim() : cat, count: n });
    });
    return out;
  }
  // Open another range with the same query typed into its search box, and land on that box (or,
  // for a panel with no search box, on its first match).
  function openRangeSearch(cat, query, byKeyboard) {
    var panel = document.querySelector('.cat-panel[data-panel="' + cat + '"]');
    if (!panel) return;
    var input = panel.querySelector(".parts-search");
    var target = null;
    if (input) {
      input.value = query;
      input.dispatchEvent(new Event("input"));
      target = input.closest(".parts-toolbar") || input;
    } else {
      var q = query.trim().toLowerCase(), qNorm = normalizeSearch(q);
      [].some.call(panel.querySelectorAll("[data-search]"), function (c) {
        var raw = c.getAttribute("data-search");
        if (matchesQuery(raw, q, qNorm)) { target = c; return true; }
        return false;
      });
    }
    goToCat(cat, null, target);
    if (byKeyboard && input) input.focus({ preventScroll: true });
  }
  function setEmptyState(id, el, anyVisible, queryValue, withCta, elsewhere) {
    var host = el.closest(".table-scroll") || el;
    var empty = document.querySelector('.parts-empty[data-empty-for="' + id + '"]');
    if (!anyVisible) {
      if (!empty) {
        empty = document.createElement("p");
        empty.className = "parts-empty";
        empty.setAttribute("data-empty-for", id);
        host.insertAdjacentElement("afterend", empty);
      }
      empty.textContent = "";
      var msg = document.createElement("span");
      msg.className = "parts-empty-msg";
      var others = withCta && elsewhere && elsewhere.length ? elsewhere : null;
      if (others) {
        var panel = el.closest(".cat-panel");
        var tab = panel && document.querySelector('.cat-tab[data-cat="' + panel.getAttribute("data-panel") + '"]');
        msg.textContent = "No results match “" + queryValue + "”" + (tab ? " in " + tab.textContent.trim() : "") + ".";
      } else {
        msg.textContent = "No results match “" + queryValue + "”. Not every part is listed on this page.";
      }
      empty.appendChild(msg);
      if (others) {
        var row = document.createElement("span");
        row.className = "parts-empty-ranges";
        var lead = document.createElement("span");
        lead.className = "parts-empty-lead";
        lead.textContent = "Listed under:";
        row.appendChild(lead);
        others.forEach(function (o) {
          var b = document.createElement("button");
          b.type = "button";
          b.className = "btn-outline btn-sm parts-empty-range";
          b.textContent = o.label + " · " + o.count;
          b.setAttribute("aria-label", "Search " + o.label + ": " + o.count + (o.count === 1 ? " match" : " matches"));
          b.addEventListener("click", function (e) { openRangeSearch(o.cat, queryValue, e.detail === 0); });
          row.appendChild(b);
        });
        empty.appendChild(row);
      }
      if (withCta) {
        var q = queryValue.trim();
        var cta = document.createElement("a");
        cta.href = "#contact";
        cta.className = "btn-outline btn-sm parts-empty-cta";
        cta.setAttribute("data-enquiry", q);
        cta.textContent = "Enquire about “" + (q.length > 40 ? q.slice(0, 39).trim() + "…" : q) + "”";
        empty.appendChild(cta);
      }
    } else if (empty) { empty.remove(); }
  }
  function wireSearch() {
    document.querySelectorAll(".parts-search").forEach(function (input) {
      var ids = input.getAttribute("data-target").split(",").map(function (s) { return s.trim(); });
      input.addEventListener("input", function () {
        var q = input.value.trim().toLowerCase();
        var qNorm = normalizeSearch(q);
        // Filter every target first, so we know whether the search found anything anywhere
        // before deciding which empty line gets the enquiry button.
        var results = [];
        ids.forEach(function (id) {
          var el = document.getElementById(id);
          if (!el) return;
          results.push({ id: id, el: el, any: filterContainer(el, q, qNorm) });
        });
        var allEmpty = results.every(function (r) { return !r.any; });
        var elsewhere = allEmpty ? matchesElsewhere(input, q, qNorm) : null;
        results.forEach(function (r, i) {
          syncRowCollapse(r.el, !!q);
          setEmptyState(r.id, r.el, r.any, input.value, allEmpty && i === 0, elsewhere);
          updateCount(r.id);
        });
        // F14 (2026-12-09): the subset callout right under the toolbar ("The parts below are a
        // selection…") reads wrong when nothing is below, and the empty line already says not
        // every part is listed. Hidden only while the whole search is empty; clearing it (typed,
        // or via revealTarget()/openRangeSearch(), which dispatch "input") brings it back.
        var bar = input.closest(".parts-toolbar");
        var note = bar && bar.nextElementSibling;
        if (note && note.classList.contains("panel-callout")) note.hidden = allEmpty && !!q;
        // The phone catalogue bar's Enquire follows the query on an empty search (see syncDock).
        syncDock();
      });
    });
  }

  /* ---- Category tabs + dropdown nav --------------------------------------- */
  var tabs, panels;
  function activateCat(cat) {
    if (!tabs) return;
    tabs.forEach(function (t) {
      var on = t.getAttribute("data-cat") === cat;
      t.classList.toggle("is-active", on);
      t.setAttribute("aria-selected", on ? "true" : "false");
      // Roving tabindex: the tablist is one Tab stop, arrows move between tabs (WAI-ARIA
      // tabs pattern). Without this all six land in the Tab order and the arrow keys do nothing.
      t.setAttribute("tabindex", on ? "0" : "-1");
    });
    panels.forEach(function (p) { p.classList.toggle("is-active", p.getAttribute("data-panel") === cat); });
    syncDock();
  }

  // Catalogue bar (F10): below 1100px the panels run to 4-9k px with the tabs far behind and the
  // header's quote button inside the menu. The bar shows while the visitor is past the tabs and
  // still well inside #products, and its Enquire carries the active panel's own data-enquiry
  // (the panel's "Enquire about …" pill), so wireEnquiry() pre-fills it like any other.
  // Visibility is CSS-gated to <=1100px; on desktop .cat-dock is display:none and this is inert.
  var dock;
  function syncDock() {
    if (!dock) return;
    var panel = document.querySelector(".cat-panel.is-active");
    // F14: on a search that found nothing, the empty line's own "Enquire about “x”" button
    // exists, and the bar takes its query; otherwise the panel's "Enquire about …" pill.
    var pill = panel && (panel.querySelector(".parts-empty-cta") ||
                         panel.querySelector(".panel-intro a[data-enquiry]"));
    var enq = dock.querySelector(".cat-dock-enquire");
    if (pill && enq) enq.setAttribute("data-enquiry", pill.getAttribute("data-enquiry"));
    updateDock();
  }
  function updateDock() {
    if (!dock) return;
    var strip = document.querySelector(".cat-tabs"), products = document.getElementById("products");
    if (!strip || !products) return;
    var show = strip.getBoundingClientRect().bottom < 0 &&
               products.getBoundingClientRect().bottom > window.innerHeight * 0.6;
    dock.classList.toggle("is-shown", show);
  }
  function wireDock() {
    dock = document.querySelector(".cat-dock");
    if (!dock) return;
    var queued = false;
    function onScroll() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; updateDock(); });
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    syncDock();
  }

  // End-of-range box (F13, 2026-12-09, wording approved by the owner): a long range used to just
  // stop. Each .cat-panel ends with "Can't find your part here?" plus CLONES of that panel's own
  // "Enquire about …" pill and its first "Browse Catalogue ↗" button, so there is no new markup to
  // keep in sync and a new category gets the box for free. Supporting Discs links no catalogue, so
  // it gets the pill alone. wireEnquiry() is delegated, so the cloned pill pre-fills the form like
  // the original. Without JS there is simply no box.
  function wirePanelEnds() {
    document.querySelectorAll(".cat-panel").forEach(function (panel) {
      var pill = panel.querySelector(".panel-intro a[data-enquiry]");
      if (!pill) return;
      var pdf = panel.querySelector('a.btn-primary[href^="catalogues/"]');
      var box = document.createElement("div");
      box.className = "panel-end";
      var copy = document.createElement("div");
      copy.className = "panel-end-copy";
      var title = document.createElement("p");
      title.className = "panel-end-title";
      title.textContent = "Can’t find your part here?";
      var text = document.createElement("p");
      text.textContent = "Send us the part number or your machine model, and our team will check the full range for you.";
      copy.appendChild(title);
      copy.appendChild(text);
      var actions = document.createElement("div");
      actions.className = "toolbar-actions panel-end-actions";
      actions.appendChild(pill.cloneNode(true));
      if (pdf) actions.appendChild(pdf.cloneNode(true));
      box.appendChild(copy);
      box.appendChild(actions);
      panel.appendChild(box);
    });
  }

  // The tab/panel ARIA relationship is generated from the data-cat/data-panel strings that
  // already exist, rather than hand-written id=/aria-controls pairs in the markup. That keeps
  // the sync points at the three CLAUDE.md documents (nav link, .cat-tab, .cat-panel) — adding
  // a category still needs no extra attributes here.
  function wireTabAria() {
    tabs.forEach(function (t) {
      var cat = t.getAttribute("data-cat");
      t.setAttribute("role", "tab");
      t.id = "cat-tab-" + cat;
      t.setAttribute("aria-controls", "cat-panel-" + cat);
    });
    panels.forEach(function (p) {
      var cat = p.getAttribute("data-panel");
      p.setAttribute("role", "tabpanel");
      p.id = "cat-panel-" + cat;
      p.setAttribute("aria-labelledby", "cat-tab-" + cat);
      p.setAttribute("tabindex", "0");   // a scrollable panel must be keyboard-scrollable
    });
  }

  // Left/Right (plus Home/End) move between tabs and activate, per the WAI-ARIA tabs pattern.
  function wireTabKeys() {
    var list = document.querySelector(".cat-tabs");
    if (!list) return;
    list.addEventListener("keydown", function (e) {
      var order = Array.prototype.slice.call(tabs);
      var i = order.indexOf(document.activeElement);
      if (i === -1) return;
      var next = -1;
      if (e.key === "ArrowRight") next = (i + 1) % order.length;
      else if (e.key === "ArrowLeft") next = (i - 1 + order.length) % order.length;
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = order.length - 1;
      if (next === -1) return;
      e.preventDefault();
      stopLanding(true);
      activateCat(order[next].getAttribute("data-cat"));
      order[next].focus();
      refreshMotion();
    });
  }

  function wireTabs() {
    tabs = document.querySelectorAll(".cat-tab");
    panels = document.querySelectorAll(".cat-panel");
    wireTabAria();
    // Sync the ARIA state to whichever tab carries .is-active in the markup. Without this the
    // landing category renders with no aria-selected and no roving tabindex — all six tabs sit
    // in the Tab order and none is announced as selected until the user clicks something.
    var initial = document.querySelector(".cat-tab.is-active");
    if (initial) activateCat(initial.getAttribute("data-cat"));
    wireTabKeys();
    tabs.forEach(function (tab) {
      // No scroll happens here (the user is already looking at #products), so the trigger
      // positions can be refreshed immediately.
      tab.addEventListener("click", function () {
        stopLanding(true);   // a pending link landing must not scroll away from the tab just picked
        activateCat(tab.getAttribute("data-cat"));
        refreshMotion();
      });
    });
    // Category links that live outside the tab strip: the Products dropdown (including its
    // .subdropdown sub-links) and the footer's Products column. Both jump to the right category
    // and scroll to the catalog. The selector is deliberately `a[data-cat]` and not
    // `[data-cat]` — the .cat-tab elements are <button>, handled above, and must not also
    // scroll. Any new category link anywhere on the page is wired just by being an <a>
    // that carries data-cat.
    document.querySelectorAll("a[data-cat]").forEach(function (a) {
      a.addEventListener("click", function (e) {
        // JS drives the scroll exclusively — preventDefault stops the browser's own hash jump.
        // That native jump used to be trusted to do the scrolling (a plain href="#..." is already
        // correct for every link, sub or not), but it was unreliable for two stacked reasons: (1)
        // activateCat() below swaps .cat-panel visibility synchronously, so the browser could be
        // computing the target's position against a layout that's still mid-change — panel heights
        // differ by thousands of pixels, and .cat-panel.is-active also runs a translateY(8px)->0
        // entrance animation; (2) a sub-link's scroll distance is far more variable than the
        // top-level jump to #products, so the old refresh's fallback timer could fire (and
        // ST.refresh() cancels an in-flight smooth scroll — see "Motion layer") before a long
        // native scroll had actually finished, stopping it short. Deferring our own scrollIntoView
        // one frame past activateCat() lets layout settle before we measure the target, and being
        // the only scroll driver means whenScrollSettles' detection is unambiguous.
        e.preventDefault();
        goToCat(a.getAttribute("data-cat"), a.getAttribute("href"));
        // preventDefault above also suppresses the focus reset the browser's fragment navigation
        // used to do for free. Without this blur, focus stays on the clicked link *inside*
        // .dropdown, and style.css's `.has-dropdown:focus-within .dropdown` /
        // `.has-sub:focus-within > .subdropdown` rules then pin the dropdown AND its sub-flyout
        // open — the menu stops behaving as a hover menu at all. Load-bearing, not a stray line;
        // the :focus-within rules themselves must stay (they are what makes the menu usable by
        // keyboard).
        a.blur();
        closeMenu();
      });
    });
  }

  // Switch to a category and land on a target in it: the one scroll driver for every a[data-cat]
  // link, and for the search's "listed under" range buttons (F24), which pass the element to land
  // on (el) and no hash, so the URL is left alone.
  function goToCat(cat, hash, el) {
    // Hold the catalogue at its current height across the swap. From deep inside Complete
    // Rotors (~7,000px) a switch to Navels or Supporting Discs shrinks the page by thousands of
    // pixels in one go; if the visitor was standing below the new bottom, the browser clamped
    // them to it (Contact and the footer), and that clamp's own scrollend then fired the
    // ScrollTrigger refresh that cancels our smooth scroll back up, leaving them at Contact.
    // With the height held nothing is clamped; it is released once the scroll has settled,
    // when the visitor is at the target and the shrink only removes space below them.
    var products = document.getElementById("products");
    var me = startLanding();   // supersedes any landing still pending from an earlier click
    if (products) products.style.minHeight = products.offsetHeight + "px";
    activateCat(cat);
    // pushState (not location.hash =) updates the URL/keeps sub-links bookmarkable without
    // itself triggering a second, competing native scroll.
    if (hash && history.pushState) history.pushState(null, "", hash);
    requestAnimationFrame(function () {
      if (landing !== me) return;   // a tab click or newer link already took over
      var target = el || (hash ? document.querySelector(hash) : null);
      revealTarget(target);
      if (target) target.scrollIntoView({ behavior: "smooth" });
      // Armed only now, after our own scroll has started. Once the page is still, check the
      // landing: lazy images loading mid-scroll (scroll anchoring) and the new panel's 8px
      // entrance fade both move the target after scrollIntoView() measured it, so a single
      // smooth scroll can stop short. Up to two corrections, then release the held height.
      // Never a correction once the visitor has scrolled themselves (me.took), and nothing at
      // all once a newer navigation has replaced this landing: see `landing` above.
      (function land(attempt) {
        whenScrollSettles(function () {
          if (landing !== me) return;   // superseded; the newer navigation releases the height
          if (!me.took && target && attempt < 2 && offTarget(target) > 4) {
            target.scrollIntoView({ behavior: attempt === 0 ? "smooth" : "auto" });
            land(attempt + 1);
            return;
          }
          stopLanding(true);
          refreshMotion();
          flashTarget(target);
        });
      })(0);
    });
  }

  // A sub-category link is a real anchor, so it can be copied or bookmarked. On a cold load the
  // target sits inside a .cat-panel that is display:none unless it happens to be the landing
  // category, and the browser silently skips the jump — activate the owning panel and scroll it
  // into view ourselves.
  function wireHashDeepLink() {
    if (!location.hash || location.hash.length < 2) return;
    var target;
    try { target = document.querySelector(location.hash); } catch (e) { return; }
    if (!target) return;
    var panel = target.closest(".cat-panel");
    if (!panel) return;                       // ordinary section anchor, browser handles it
    activateCat(panel.getAttribute("data-panel"));
    revealTarget(target);
    // Panel visibility only lands on the next frame, so measure the scroll after it. The panel's
    // 8px entrance slide is still running when it is measured, so the first jump rests ~8px short:
    // correct it once settled, under the same rules as the click path (only the current landing,
    // only if the visitor hasn't started scrolling). The correction is a CSS-smooth scroll, so it
    // must settle before refreshMotion(): ScrollTrigger.refresh() cancels a scroll in flight.
    var me = startLanding();
    requestAnimationFrame(function () {
      if (landing !== me) return;
      target.scrollIntoView();
      (function land(attempt) {
        whenScrollSettles(function () {
          if (landing !== me) return;
          if (!me.took && attempt < 2 && offTarget(target) > 4) {
            target.scrollIntoView();
            land(attempt + 1);
            return;
          }
          stopLanding(false);
          refreshMotion();
          flashTarget(target);
        });
      })(0);
    });
  }

  /* ---- Lightbox (zoom a clicked part / navel photo) ----------------------- */
  // The trigger contract is the [data-img] / [data-label] attribute pair, NOT a class — that is
  // what lets one delegated listener serve both .part-photo (renderFlat) and .navel-photo
  // (renderNavels). partCard()/renderNavels() write those attributes; a renderer that stops
  // writing them silently loses zoom with no console error.
  function wireLightbox() {
    var box = document.getElementById("lightbox");
    if (!box) return;
    var img = document.getElementById("lbImg");
    var counter = document.getElementById("lbCounter");
    var closeBtn = box.querySelector(".lb-close");
    var enquire = box.querySelector(".lb-enquire");
    var lastFocus = null;

    // What goes into the form's part field: the part's own label plus the range it sits in, so
    // "Piston" arrives as "Piston (Autocoro)". Ring Frame names the OEM grid too, since its
    // Rieter and Zinser parts share names. Navel labels already say "Broell navel …".
    var GRID_CONTEXT = { rieterParts: "Ring Frame, Rieter", zinserParts: "Ring Frame, Zinser", navelGrid: "" };
    function enquiryText(photo, label) {
      var grid = photo.closest("#rieterParts, #zinserParts, #navelGrid");
      var ctx = grid ? GRID_CONTEXT[grid.id] : null;
      if (ctx === null) {
        var panel = photo.closest(".cat-panel");
        var tab = panel && document.querySelector('.cat-tab[data-cat="' + panel.getAttribute("data-panel") + '"]');
        ctx = tab ? tab.textContent.trim() : "";
      }
      return ctx ? label + " (" + ctx + ")" : label;
    }

    function open(photo) {
      var label = photo.getAttribute("data-label") || "";
      lastFocus = document.activeElement;
      img.src = photo.getAttribute("data-img"); img.alt = label;
      if (counter) counter.textContent = label;
      if (enquire) enquire.setAttribute("data-enquiry", enquiryText(photo, label));
      box.classList.add("open"); box.setAttribute("aria-hidden", "false");
      document.body.classList.add("no-scroll");
      if (closeBtn) closeBtn.focus();
    }
    function close(restoreFocus) {
      box.classList.remove("open"); box.setAttribute("aria-hidden", "true"); img.src = "";
      document.body.classList.remove("no-scroll");
      // Return focus to the photo that opened it, so keyboard users don't get dumped at the
      // top of the document halfway down a 124-card grid. Not when leaving for the form:
      // focusing the photo would scroll it back into view under the #contact jump.
      if (restoreFocus !== false && lastFocus && lastFocus.focus) lastFocus.focus();
      lastFocus = null;
    }

    document.addEventListener("click", function (e) {
      var photo = e.target.closest("[data-img]");
      if (photo) open(photo);
    });
    if (closeBtn) closeBtn.addEventListener("click", close);
    // The enquire link closes the viewer and lets its href="#contact" jump happen. It runs before
    // wireEnquiry()'s document listener, which then does the pre-fill (and keyboard focus).
    // no-scroll is gone by the time the browser performs the jump, so the page can scroll.
    if (enquire) enquire.addEventListener("click", function () { close(false); enquire.blur(); });
    box.addEventListener("click", function (e) { if (e.target === box) close(); });
    document.addEventListener("keydown", function (e) {
      if (!box.classList.contains("open")) return;
      if (e.key === "Escape") { close(); return; }
      // Two focusable controls inside (close, enquire): Tab and Shift+Tab cycle between them.
      if (e.key === "Tab") {
        e.preventDefault();
        var next = document.activeElement === closeBtn ? enquire : closeBtn;
        if (next) next.focus();
      }
    });
  }

  /* ---- Navbar shrink + hamburger ------------------------------------------ */
  var toggleEl, linksEl;
  function closeMenu() {
    if (linksEl && linksEl.classList.contains("open")) {
      linksEl.classList.remove("open"); toggleEl.classList.remove("open");
      toggleEl.setAttribute("aria-expanded", "false");
      document.body.classList.remove("no-scroll");
    }
  }
  function wireNav() {
    var navbar = document.querySelector(".navbar");
    toggleEl = document.querySelector(".nav-toggle");
    linksEl = document.querySelector(".nav-links");
    // Only write when the state actually flips. Assigning the same string on every scroll event
    // still dirties the style and costs a recalc on a page this tall.
    var lifted = null;
    window.addEventListener("scroll", function () {
      var now = window.scrollY > 40;
      if (now === lifted) return;
      lifted = now;
      navbar.style.boxShadow = now ? "0 4px 16px rgba(14,42,69,.10)" : "none";
    }, { passive: true });
    if (toggleEl && linksEl) {
      toggleEl.addEventListener("click", function () {
        var open = linksEl.classList.toggle("open");
        toggleEl.classList.toggle("open", open);
        toggleEl.setAttribute("aria-expanded", open ? "true" : "false");
        document.body.classList.toggle("no-scroll", open);
      });
      // Close the open menu on ANY link tap, including the Products parent. This used to skip
      // .dropdown-toggle, which is right on desktop (it's a hover flyout that must stay open) but
      // wrong on mobile: there the dropdown is already flattened to a permanently visible list, so
      // the tap is pure navigation and the 85vh menu was left covering the section just jumped to.
      // No breakpoint test is needed — closeMenu() no-ops unless .nav-links carries .open, and
      // .open is only ever set by the hamburger, which is display:none above 1100px. Keep it that
      // way: nothing in this file hardcodes a breakpoint, so the nav stays purely CSS-driven.
      linksEl.querySelectorAll("a").forEach(function (a) {
        a.addEventListener("click", closeMenu);
      });
      // The header's "Quote" pill (F10) sits outside .nav-links but must close an open menu too,
      // or the 85vh menu would cover the form it just jumped to.
      var quote = document.querySelector(".nav-quote");
      if (quote) quote.addEventListener("click", closeMenu);
    }
  }

  /* ---- Contact form (front-end only) -------------------------------------- */
  // Carries a part name into the contact form's "Part name / number" field — the shared way to
  // pre-fill it (the empty-search button uses it; the photo viewer's enquire button will too).
  // It never overwrites what the visitor typed: it only writes into an empty field, or one still
  // holding the value it wrote itself last time. Scrolling is NOT done here: callers are plain
  // href="#contact" links, so the browser's own smooth hash jump does it, exactly like the
  // panels' "Enquire about …" buttons — no second scroll driver.
  var lastPrefill = "";
  function prefillEnquiry(text) {
    var field = document.querySelector('.contact-form input[name="part"]');
    if (!field || !text) return;
    if (field.value === "" || field.value === lastPrefill) {
      field.value = text;
      lastPrefill = text;
    }
  }
  // Any a[data-enquiry] pre-fills: the empty-search button and the photo viewer's enquire link.
  function wireEnquiry() {
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a[data-enquiry]");
      if (!a) return;
      prefillEnquiry(a.getAttribute("data-enquiry"));
      // Keyboard activation (detail 0): move focus to the form too, so the next Tab is in it.
      // Not for mouse/touch: on a phone that would pop the keyboard up uninvited.
      if (e.detail === 0) {
        var name = document.querySelector('.contact-form input[name="name"]');
        if (name) setTimeout(function () { name.focus({ preventScroll: true }); }, 0);
      }
    });
  }

  function wireForm() {
    var form = document.querySelector(".contact-form");
    if (!form) return;
    var status = form.querySelector(".form-status");
    var btn = form.querySelector(".btn-submit");
    var fields = [].slice.call(form.querySelectorAll(".field input, .field textarea"));
    // The field's own visible label, minus any "(optional)" note: what the error line names.
    function labelOf(f) {
      var l = form.querySelector('label[for="' + f.id + '"]');
      return l ? l.firstChild.textContent.trim() : f.name;
    }
    // text is a string or an array of strings and nodes (the failure line carries links).
    function setStatus(text, isError) {
      status.textContent = "";
      [].concat(text).forEach(function (part) {
        status.appendChild(typeof part === "string" ? document.createTextNode(part) : part);
      });
      status.classList.add("show");
      status.classList.toggle("is-error", !!isError);
      status.classList.remove("is-success");
    }
    function link(href, text) {
      var a = document.createElement("a");
      a.href = href;
      a.textContent = text;
      return a;
    }
    // Each field gets a message line under it (F11), generated so the markup has nothing to keep
    // in sync. It is the field's description, empty until the field fails.
    function mark(f, text) {
      f._err.textContent = text || "";
      f._err.hidden = !text;
      if (text) f.setAttribute("aria-invalid", "true");
      else f.removeAttribute("aria-invalid");
    }
    fields.forEach(function (f) {
      var msg = document.createElement("p");
      msg.className = "field-error";
      msg.id = f.id + "-error";
      msg.hidden = true;
      f.parentNode.appendChild(msg);
      f.setAttribute("aria-describedby", msg.id);
      f._err = msg;
      // A field marked invalid clears its mark as soon as the visitor fixes it.
      f.addEventListener("input", function () {
        if (f.getAttribute("aria-invalid") === "true" && f.checkValidity()) mark(f, "");
      });
    });
    function problem(f) {
      return f.type === "email" && f.value.trim() ? "That email address doesn’t look complete." : "Please fill this in.";
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.checkValidity()) {
        // Name every field that needs attention, mark it for assistive tech and the red border,
        // and take the visitor to the first one.
        var bad = fields.filter(function (f) { return !f.checkValidity(); });
        fields.forEach(function (f) { mark(f, bad.indexOf(f) < 0 ? "" : problem(f)); });
        var names = bad.map(function (f) {
          return f.type === "email" && f.value.trim() ? labelOf(f) + " (that address doesn’t look complete)" : labelOf(f);
        });
        setStatus("Please fill in: " + names.join("; ") + ".", true);
        if (bad[0]) bad[0].focus();
        return;
      }
      var label = btn.textContent;
      btn.disabled = true;
      btn.textContent = "Sending…";
      status.textContent = "";
      status.classList.remove("show", "is-success");
      fetch(form.action, {
        method: "POST",
        headers: { "Accept": "application/json" },
        body: new FormData(form)
      }).then(function (res) {
        // res.ok is NOT the whole test. formsubmit.co's /ajax/ endpoint answers 200 with
        // {"success": "false", "message": …} for a form it will not deliver — an unactivated
        // address, or a post it scored as spam — so a status-only check reports success to the
        // visitor while no mail is ever sent. That false-success trap is the one CLAUDE.md
        // warns about under "Contact form"; this is what actually catches it.
        if (!res.ok) throw new Error("formsubmit.co returned HTTP " + res.status);
        // A non-JSON 200 keeps the old benefit-of-the-doubt behaviour rather than failing.
        return res.json().catch(function () { return null; });
      }).then(function (data) {
        // `success` comes back as the STRING "true"/"false" — "false" is truthy, so it has to
        // be compared. `if (!data.success)` would pass every declined submission through.
        if (data && String(data.success) === "false") {
          throw new Error("formsubmit.co declined it: " + (data.message || "no reason given"));
        }
        // Confirmation box (F21): names the part they asked about, keeps the "in touch shortly"
        // promise (no lead time), and gives both numbers for anything urgent.
        var part = (form.querySelector('[name="part"]').value || "").trim();
        form.reset();
        var title = document.createElement("strong");
        title.className = "form-status-title";
        title.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12.5l5 5 10-11"/></svg>';
        title.appendChild(document.createTextNode("Enquiry sent"));
        var body = document.createElement("span");
        body.className = "form-status-body";
        [part ? "Thank you. We have your enquiry about “" + part + "”, and our team will be in touch shortly. For anything urgent, call "
              : "Thank you. We have your enquiry, and our team will be in touch shortly. For anything urgent, call ",
         link("tel:+919881470883", "+91\u00a098814\u00a070883"), " or ",
         link("tel:+919021467443", "+91\u00a090214\u00a067443"), "."].forEach(function (p) {
          body.appendChild(typeof p === "string" ? document.createTextNode(p) : p);
        });
        setStatus([title, body], false);
        status.classList.add("is-success");
      }).catch(function (err) {
        // Keep the reason. The two failure modes are indistinguishable to the visitor but not to
        // us: a request blocked before it left the browser (privacy extension, firewall, offline)
        // rejects with a TypeError, while an HTTP or declined-submission failure carries the text
        // thrown above. Without this the console said nothing and every report was a guess.
        if (window.console && console.warn) console.warn("Contact form submission failed:", err);
        setStatus(["Sorry, something went wrong. Please email ",
          link("mailto:dengle@eurotextilespares.com", "dengle@eurotextilespares.com"),
          " or call ", link("tel:+919881470883", "+91\u00a098814\u00a070883"), "."], true);
      }).finally(function () {
        btn.disabled = false;
        btn.textContent = label;
      });
    });
  }

  /* ---- Motion layer (GSAP, with graceful fallbacks) ----------------------- */
  // Deliberately small: the hero enters once on load, and the About hub (with its logo video) is
  // the page's one scroll-started moment. There are no scroll reveals and no count-up — sections
  // and cards are simply there. (They used to fade in on scroll via ScrollTrigger.batch, and the
  // hero numbers counted up; both were dropped in the 2026-12 redesign.)
  //
  // The hub is the only thing a ScrollTrigger hides until it fires, so it is the only thing
  // guardVisible() has to sweep: a stale trigger must never leave the plate or its cards blank.
  var GUARD_SEL = ".hub-core, .hub-card";

  // Panel swaps change the document height by thousands of pixels (Complete Rotors runs past
  // 7000px, Twin Discs is 4 cards plus two short tables). The hub trigger sits above #products so
  // a swap doesn't move it, but refreshing keeps every trigger honest if anything is added below.
  // Guarded so the tabs still work with the vendor files missing.
  function refreshMotion() {
    var ST = window.ScrollTrigger;
    if (!ST) return;
    // One frame is enough: .cat-panel's fade keyframe animates opacity/transform only, so the
    // new panel's height is final as soon as the class toggle has been applied.
    requestAnimationFrame(function () { ST.refresh(); });
  }

  // ScrollTrigger.refresh() briefly snaps the scroll position to remeasure, which cancels an
  // in-flight scrollIntoView({behavior:"smooth"}) if fired on the same frame (this is what broke
  // the Products dropdown links: activateCat's refresh raced the nav's own smooth scroll and
  // stranded it near the start). Defer the refresh until scrolling has actually settled instead.
  // Runs fn once the page has actually stopped scrolling: scrollY unchanged for 300ms, polled
  // every 100ms, capped at 4s. Deliberately NOT `scrollend`: scroll-anchoring adjustments (lazy
  // images loading above the viewport mid-scroll) fire it while a smooth scroll is still moving,
  // and a ScrollTrigger refresh on that signal cut the scroll short. A blind timer did the same on
  // long distances. Position-stability is the one signal neither can fake.
  function whenScrollSettles(fn) {
    var lastY = window.scrollY, still = 0, waited = 0;
    function poll() {
      waited += 100;
      var y = window.scrollY;
      if (Math.abs(y - lastY) < 1) still += 100; else { still = 0; lastY = y; }
      if (still >= 300 || waited >= 4000) fn(); else setTimeout(poll, 100);
    }
    setTimeout(poll, 100);
  }

  // How far a scroll target sits from where scrollIntoView() puts it (its scroll-margin-top below
  // the viewport top), in px.
  function offTarget(el) {
    var margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
    return Math.abs(el.getBoundingClientRect().top - margin);
  }

  // A link can point at a single card (#part-...). If that panel's search box is currently filtering
  // the card out, clear the search first, or the scroll would aim at a display:none element.
  function revealTarget(target) {
    var card = target && target.closest("[data-search]");
    if (!card || card.style.display !== "none") return;
    var panel = target.closest(".cat-panel");
    var input = panel && panel.querySelector(".parts-search");
    if (!input) return;
    input.value = "";
    input.dispatchEvent(new Event("input"));
  }

  // Marks the card a link landed on for 2.4s (style.css .is-target), so the visitor can see which
  // one was meant in a grid of 27-40. Headings and sections are left alone.
  function flashTarget(el) {
    if (!el || !el.matches || !el.matches(".part-card, .navel-card")) return;
    el.classList.remove("is-target");
    void el.offsetWidth;                       // restart the animation if it is already running
    el.classList.add("is-target");
    setTimeout(function () { el.classList.remove("is-target"); }, 2400);
  }

  // The one in-flight a[data-cat] landing (see wireTabs), or null. It exists so that nothing
  // pulls the visitor back once they have moved on. Two ways a landing used to do exactly that:
  // (1) the visitor scrolled on 1-2s after a click, which kept restarting whenScrollSettles(), and
  // when they paused the landing check found the target far off and scrolled them back to it;
  // (2) a second click while the first landing was still pending let the first one correct toward
  // the *earlier* target. So a landing ends the moment the visitor scrolls themselves (`took`) or a
  // newer navigation replaces it; only the current, untouched landing may ever correct.
  var landing = null;
  var SCROLL_KEYS = { PageUp: 1, PageDown: 1, Home: 1, End: 1, ArrowUp: 1, ArrowDown: 1, " ": 1, Spacebar: 1 };
  var INTENT_EVENTS = ["wheel", "touchstart", "touchmove", "pointerdown", "keydown"];

  function startLanding() {
    stopLanding(false);
    var l = { took: false };
    function onIntent(e) {
      if (e.type === "keydown" && !SCROLL_KEYS[e.key]) return;
      l.took = true;
      l.off();
    }
    l.off = function () {
      INTENT_EVENTS.forEach(function (ev) { window.removeEventListener(ev, onIntent, true); });
    };
    // Armed from inside the click handler, so the pointerdown/touchstart that produced the click
    // itself has already passed and can't count as the visitor taking over.
    INTENT_EVENTS.forEach(function (ev) { window.addEventListener(ev, onIntent, { capture: true, passive: true }); });
    landing = l;
    return l;
  }

  // Ends the current landing, if any. `release` also drops #products' held min-height: a tab
  // click does that (no landing will follow to release it), a new link click doesn't (it re-pins
  // the height and its own landing releases it).
  function stopLanding(release) {
    if (!landing) return;
    landing.off();
    landing = null;
    if (release) {
      var products = document.getElementById("products");
      if (products) products.style.minHeight = "";
    }
  }

  // Hero entrance, once on load, done in ~1.1s: eyebrow → headline → lead → buttons → the fact
  // strip, while the six parts settle from 105% to their size. The parts are never hidden: they are
  // the picture, so they are there from the first frame. Every selector the timeline hides must be in HERO_SEL — the setTimeout
  // failsafe below sweeps exactly that list, so anything left out stays invisible if the ticker
  // is throttled. The even parts are offset with the CSS `translate` property, which GSAP's `scale`
  // (it writes `transform`) composes with and never clears.
  var HERO_SEL = [".hero-copy .eyebrow", ".hero-title", ".hero-lead", ".hero-actions",
                  ".hero-part", ".hero-badge .cred-item"];
  function heroIntro(gsap) {
    if (!document.querySelector(".hero")) return;
    gsap.timeline({ defaults: { ease: "power3.out", duration: 0.6 } })
      .from(HERO_SEL[4], { scale: 1.05, duration: 0.9, stagger: 0.03 }, 0)
      .from(HERO_SEL[0], { y: 12, autoAlpha: 0 }, 0)
      .from(HERO_SEL[1], { y: 18, autoAlpha: 0 }, 0.06)
      .from(HERO_SEL[2], { y: 16, autoAlpha: 0 }, 0.14)
      .from(HERO_SEL[3], { y: 14, autoAlpha: 0 }, 0.22)
      .from(HERO_SEL[5], { y: 10, autoAlpha: 0, stagger: 0.05 }, 0.32);
    // Failsafe (native timer, independent of GSAP's rAF ticker): the hero is above the fold,
    // so if the ticker is ever throttled (e.g. page loaded in a background tab) force it visible.
    setTimeout(function () {
      gsap.set(HERO_SEL, { autoAlpha: 1, clearProps: "transform,opacity,visibility" });
    }, 1600);
  }

  // Last resort, in the spirit of the hero's timer failsafe: nothing inside the viewport may stay
  // invisible. Covers the hub trigger being left stale by a layout change we didn't refresh for.
  function guardVisible(gsap) {
    var h = window.innerHeight || 0;
    document.querySelectorAll(GUARD_SEL).forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < h && r.bottom > 0 && getComputedStyle(el).visibility === "hidden") {
        gsap.set(el, { autoAlpha: 1, y: 0 });
      }
    });
  }

  // About hub: grow the brand plate in (no overshoot), then radiate out to the dots, connectors and fact cards.
  // Everything is .from(), so the natural state is the finished one and reduced motion needs no
  // special case. The connectors fade rather than animating width/clip-path — a stale layout can
  // then never leave an elbow drawn half-way to nowhere.
  // The logo video's frame 0 is the bare plate gradient, so hiding the <video> until it is actually
  // `playing` is invisible — and it stops the poster (the finished logo) flashing up before frame 0.
  // If play() is refused (e.g. iOS Low Power Mode) or stalls, reveal anyway: the poster then shows.
  // It is hidden only once play is called, never at init: until then .hub-core's own .from() keeps
  // the plate invisible, and if the trigger goes stale guardVisible() reveals .hub-core with the
  // poster in it — a video hidden from init would stay hidden inside that rescued plate.
  function hubVideo() {
    var v = document.querySelector(".hub-video");
    if (!v) return function () {};
    function reveal() { v.style.visibility = ""; }
    v.preload = "auto";
    return function () {
      v.style.visibility = "hidden";
      v.addEventListener("playing", reveal, { once: true });
      var p = v.play();
      if (p && p.catch) p.catch(reveal);
      setTimeout(reveal, 3000);
    };
  }

  function aboutHub(gsap) {
    if (!document.querySelector(".about-hub")) return;
    var playLogo = hubVideo();
    gsap.timeline({
      scrollTrigger: { trigger: ".about-hub", start: "top 80%", once: true, onEnter: playLogo },
      defaults: { ease: "power3.out", duration: 0.6 }
    })
      .from(".hub-core",  { scale: 0.9, autoAlpha: 0, duration: 0.75 })
      .from(".hub-dot",   { scale: 0.6, autoAlpha: 0, stagger: 0.06 }, "-=0.35")
      .from(".hub-link",  { autoAlpha: 0, stagger: 0.06 }, "-=0.30")
      .from(".hub-card",  { y: 18, autoAlpha: 0, stagger: 0.10 }, "-=0.35")
      .from(".hub-badge", { scale: 0.6, autoAlpha: 0, stagger: 0.08 }, "-=0.40");
  }

  function wireMotion() {
    var gsap = window.gsap;
    var ST = window.ScrollTrigger;
    var prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // No GSAP (e.g. offline without the vendor files) or reduced motion → nothing animates and
    // everything renders in its natural, fully-visible state. The hub video keeps its poster.
    if (!gsap || !ST || prefersReduced) return;

    gsap.registerPlugin(ST);
    // matchMedia auto-reverts if the user flips the reduced-motion setting at runtime
    gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", function () {
      heroIntro(gsap);
      aboutHub(gsap);
    });
    ST.refresh();
    // Archivo loads with display=swap, so the swap can still reflow text heights after init.
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ST.refresh(); });
    // Lazy-loaded catalog images can shift layout after init — recalc trigger positions once loaded.
    window.addEventListener("load", function () { ST.refresh(); guardVisible(gsap); });
  }

  /* ---- clients marquee ---------------------------------------------------- */
  // The Complete Rotors panel's 3D loop (images/rotor-3d/). The markup has no autoplay and
  // preload="none", so with no JS the visitor sees the poster (frame 0, the assembled rotor) and
  // downloads nothing more. Under reduced motion the video never plays, so the poster is swapped for
  // a labelled frame (the four part names on the exploded rotor), which is the most a still can say;
  // the motion path keeps frame 0, so playback starts with no jump. Otherwise it plays only while
  // it is on screen: a display:none panel never intersects, so switching category pauses it too.
  // The download starts (preload auto) as soon as any of it shows, but playback waits until half is
  // in view: the labels arrive ~1.9s in, and starting at a quarter visible spent that entrance below
  // the fold. It pauses once fully out. play() can be refused (Low Power Mode, data saver); the
  // poster simply stays, which is a correct resting state.
  function wireRotorVideo() {
    var v = document.querySelector(".rotor-3d-video");
    if (!v) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      v.poster = "images/rotor-3d/rotor-3d-labelled.jpg";
      return;
    }
    if (!("IntersectionObserver" in window)) return;
    new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) {
          if (!v.paused) v.pause();
          return;
        }
        if (v.preload !== "auto") v.preload = "auto";
        if (en.intersectionRatio >= 0.5 && v.paused) {
          var p = v.play();
          if (p && p.catch) p.catch(function () {});
        }
      });
    }, { threshold: [0, 0.5] }).observe(v);
  }

  // index.html holds ONE copy of the client logos. This builds the rest of the marquee from it:
  // a clone of the list appended to row 1 (two identical halves are what make translateX(-50%)
  // loop seamlessly), and a second, reversed row starting halfway through the list so the same
  // logo never sits directly above itself. Every clone is aria-hidden, so assistive tech hears
  // each client once. Under reduced motion nothing is built and the CSS wraps the single list
  // into a static wall; .is-marquee is what switches the animation on.
  function wireClients() {
    var section = document.getElementById("clients");
    var track = section && section.querySelector(".slider-track");
    if (!track) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var logos = Array.prototype.slice.call(track.children);
    if (!logos.length) return;

    function hiddenClone(node) {
      var c = node.cloneNode(true);
      c.setAttribute("aria-hidden", "true");
      c.querySelectorAll("img").forEach(function (img) { img.alt = ""; });
      return c;
    }

    logos.forEach(function (l) { track.appendChild(hiddenClone(l)); });

    var half = Math.floor(logos.length / 2);
    var order = logos.slice(half).concat(logos.slice(0, half));
    var row2 = document.createElement("div");
    row2.className = "slider-container slider-reverse";
    row2.setAttribute("aria-hidden", "true");
    var track2 = document.createElement("div");
    track2.className = "slider-track";
    order.concat(order).forEach(function (l) { track2.appendChild(hiddenClone(l)); });
    row2.appendChild(track2);
    track.parentNode.parentNode.appendChild(row2);

    section.classList.add("is-marquee");
  }

  /* ---- init --------------------------------------------------------------- */
  document.addEventListener("DOMContentLoaded", function () {
    renderNavels();
    renderFlat("autoconerParts", typeof AUTOCONER_PARTS !== "undefined" ? AUTOCONER_PARTS : []);
    renderFlat("autocoroParts", typeof AUTOCORO_PARTS !== "undefined" ? AUTOCORO_PARTS : []);
    renderFlat("rieterParts", typeof RIETER_PARTS !== "undefined" ? RIETER_PARTS : []);
    renderFlat("zinserParts", typeof ZINSER_PARTS !== "undefined" ? ZINSER_PARTS : []);
    renderSteelBeltTable();
    renderRotorCupTable();
    renderSolidRotorList();
    renderFlat("twinDiscParts", typeof TWIN_DISCS !== "undefined" ? TWIN_DISCS : []);
    renderFrictionDiscTable();
    renderPUFrictionWheelTable();
    wireClients();
    wirePanelEnds();
    wireRowCollapse();
    wireSearch();
    wireTabs();
    wireHashDeepLink();
    wireLightbox();
    wireRotorVideo();
    wireNav();
    wireForm();
    wireEnquiry();
    wireDock();
    wireMotion();
    var yr = document.getElementById("year"); if (yr) yr.textContent = new Date().getFullYear();
  });
})();
