// Fills the Events page (#events-list) and the home page Ranger Programs board
// (#ranger-programs) with upcoming Eventbrite events from /api/events.
(function () {
  var MONTHS = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
  var DAYS = ["SUN","MON","TUE","WED","THU","FRI","SAT"];
  var LONG_MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

  function parts(local) { // "2026-12-05T10:00:00" → wall-clock parts, no timezone shifting
    var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(local || "");
    if (!m) return null;
    var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return { y: +m[1], mo: +m[2] - 1, d: +m[3], h: +m[4], mi: +m[5], dow: d.getUTCDay() };
  }
  function clock(p) {
    var h = p.h % 12 || 12, ap = p.h < 12 ? "am" : "pm";
    return h + (p.mi ? ":" + String(p.mi).padStart(2, "0") : "") + ap;
  }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    for (var k in attrs || {}) {
      if (k === "text") n.textContent = attrs[k];
      else if (k === "style") n.style.cssText = attrs[k];
      else n.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }
  function safeUrl(u) { return /^https:\/\//.test(u || "") ? u : null; }

  function card(ev) {
    var s = parts(ev.start), e = parts(ev.end);
    var when = s ? DAYS[s.dow].charAt(0) + DAYS[s.dow].slice(1).toLowerCase() + ", " + LONG_MONTHS[s.mo] + " " + s.d + " · " + clock(s) + (e && e.y === s.y && e.mo === s.mo && e.d === s.d ? "–" + clock(e) : "") : "";
    var meta = [when, ev.place].filter(Boolean).join(" · ");
    var url = safeUrl(ev.url);
    var img = safeUrl(ev.image);
    var label = ev.soldOut ? "sold out · join waitlist →" : ev.free ? "save my spot →" : "get tickets →";
    return el("article", { "class": "ghb-ev", "data-org": ev.organizer.key }, [
      s ? el("div", { "class": "ghb-ev-date", "aria-hidden": "true" }, [
        el("span", { "class": "ghb-ev-mon", text: MONTHS[s.mo] }),
        el("span", { "class": "ghb-ev-day", text: String(s.d) }),
        el("span", { "class": "ghb-ev-dow", text: DAYS[s.dow] })
      ]) : null,
      img ? el("div", { "class": "ghb-ev-img", role: "img", "aria-label": "", style: "background-image:url(\"" + img.replace(/"/g, "%22") + "\")" }) : null,
      el("div", { "class": "ghb-ev-body" }, [
        el("span", { "class": "ghb-ev-tag", "data-org": ev.organizer.key, text: ev.organizer.name.toUpperCase() }),
        el("h3", { "class": "ghb-ev-title", text: ev.title }),
        meta ? el("p", { "class": "ghb-ev-meta", text: meta }) : null,
        ev.summary ? el("p", { "class": "ghb-ev-summary", text: ev.summary }) : null,
        url ? el("a", { "class": "ghb-ev-cta", href: url, target: "_blank", rel: "noopener", text: label, "aria-label": label.replace(" →", "") + ": " + ev.title }) : null
      ])
    ]);
  }

  function fillEventsPage(list, events) {
    var empty = list.innerHTML; // designed "nothing on the board" state
    var filter = "all";
    var buttons = Array.prototype.slice.call(document.querySelectorAll(".ghb-filter"));
    function render() {
      var shown = events.filter(function (e) { return filter === "all" || e.organizer.key === filter; });
      list.innerHTML = "";
      if (!shown.length) { list.innerHTML = empty; return; }
      shown.forEach(function (e) { list.appendChild(card(e)); });
    }
    buttons.forEach(function (b) {
      b.addEventListener("click", function () {
        filter = b.getAttribute("data-filter");
        buttons.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        render();
      });
    });
    render();
  }

  function fillRangerBoard(board, events) {
    var slots = board.querySelectorAll("[data-event-slot]");
    for (var i = 0; i < slots.length && i < events.length; i++) {
      var ev = events[i], s = parts(ev.start), slot = slots[i];
      var h = slot.querySelector("h3"), p = slot.querySelector("p");
      var url = safeUrl(ev.url);
      h.textContent = "";
      if (url) h.appendChild(el("a", { href: url, target: "_blank", rel: "noopener", style: "color:inherit;text-decoration:none", text: ev.title }));
      else h.textContent = ev.title;
      p.textContent = [s ? MONTHS[s.mo] + " " + s.d : "", ev.organizer.name.toUpperCase()].filter(Boolean).join(" · ");
    }
  }

  var list = document.getElementById("events-list");
  var board = document.getElementById("ranger-programs");
  if (!list && !board) return;
  fetch("/api/events", { headers: { Accept: "application/json" } })
    .then(function (r) { return r.ok ? r.json() : { events: [] }; })
    .catch(function () { return { events: [] }; })
    .then(function (data) {
      var events = (data && data.events) || [];
      if (list) fillEventsPage(list, events);
      if (board && events.length) fillRangerBoard(board, events);
    });
})();
