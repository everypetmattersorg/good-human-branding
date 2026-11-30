// Upcoming Eventbrite events for The Little Wild Library and Every Pet Matters.
// Needs the EVENTBRITE_TOKEN environment variable in Vercel (a private token from
// Eventbrite → Account Settings → Developer Links → API Keys). The token never
// reaches the browser: visitors only get the cleaned-up list below.

const ORGANIZERS = [
  { id: "121095880714", key: "lwl", name: "The Little Wild Library", url: "https://www.eventbrite.com/o/the-little-wild-library-121095880714" },
  { id: "122032534715", key: "epm", name: "Every Pet Matters", url: "https://www.eventbrite.com/o/every-pet-matters-122032534715" },
];

const clip = (s, n) => (s && s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s || "");

function normalize(ev, org) {
  const v = ev.venue || null;
  const place = ev.online_event
    ? "Online"
    : [v?.name, v?.address?.city, v?.address?.region].filter(Boolean).join(" · ");
  const t = ev.ticket_availability || {};
  return {
    id: ev.id,
    title: ev.name?.text || "Untitled event",
    summary: clip(ev.summary || "", 220),
    start: ev.start?.local || null,      // local wall-clock time, e.g. 2026-12-05T10:00:00
    end: ev.end?.local || null,
    timezone: ev.start?.timezone || null,
    place: place || null,
    online: !!ev.online_event,
    free: t.is_free ?? ev.is_free ?? null,
    soldOut: t.is_sold_out ?? false,
    url: ev.url,
    image: ev.logo?.url || null,
    organizer: { key: org.key, name: org.name },
  };
}

async function fetchOrganizer(org, token) {
  const out = [];
  let continuation = null;
  for (let page = 0; page < 5; page++) {
    const q = new URLSearchParams({ status: "live", order_by: "start_asc", expand: "venue,ticket_availability" });
    if (continuation) q.set("continuation", continuation);
    const res = await fetch(`https://www.eventbriteapi.com/v3/organizers/${org.id}/events/?${q}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      let why = "";
      try { const j = await res.json(); why = [j.error, j.error_description].filter(Boolean).join(" - "); } catch { /* ignore */ }
      throw new Error(`${org.name}: Eventbrite ${res.status} ${why}`.trim());
    }
    const data = await res.json();
    for (const ev of data.events || []) out.push(normalize(ev, org));
    if (!data.pagination?.has_more_items || !data.pagination?.continuation) break;
    continuation = data.pagination.continuation;
  }
  return out;
}

module.exports = async (req, res) => {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  const organizers = ORGANIZERS.map(({ key, name, url }) => ({ key, name, url }));
  const token = process.env.EVENTBRITE_TOKEN;
  if (!token) {
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).send(JSON.stringify({ configured: false, events: [], organizers }));
  }

  const results = await Promise.allSettled(ORGANIZERS.map((o) => fetchOrganizer(o, token)));
  const errors = results.filter((r) => r.status === "rejected").map((r) => String(r.reason?.message || r.reason));
  if (errors.length) console.error("eventbrite:", errors.join("; "));
  const now = Date.now() - 12 * 3600 * 1000; // keep today's events around
  const events = results
    .flatMap((r) => (r.status === "fulfilled" ? r.value : []))
    .filter((e) => !(Date.parse(e.end) <= now)) // unknown/unparseable end dates stay listed
    .sort((a, b) => String(a.start).localeCompare(String(b.start)));

  const allFailed = errors.length === ORGANIZERS.length;
  res.setHeader("Cache-Control", allFailed ? "no-store" : "public, s-maxage=900, stale-while-revalidate=86400");
  return res.status(allFailed ? 502 : 200).send(JSON.stringify({ configured: true, events, organizers, partial: errors.length > 0 }));
};
