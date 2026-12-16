"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Sparkles, Link2, ChevronUp, ChevronDown } from "lucide-react";
import DateCalculatorModal from "./DateCalculatorModal";
import { calculateDateDifference, normalizeCalculatorDate } from "../lib/dateDifference";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import "./post_detail_body.css";
import AdSlot from "./adslot";
import FormattedText from "./FormattedText";
import { getEventCaptions, hasText } from "../lib/eventCaptions";
import { setEventMetadata } from "../lib/pageMetadata";
import {
  isLikelyImage,
  isPinterestUrl,
  getPinterestPinId,
  getDomainFromUrl,
  getFaviconUrl,
  getYouTubeId,
  normalizeInstagramUrl,
  sortPrioritySocialPosts,
  SourceLinkPreview,
  PinterestEmbed,
  InstagramEmbed,
  TwitterEmbed,
  YouTubeEmbed,
    TikTokEmbed,
  KNOWN_BROKEN_TIKTOK_VIDEO_IDS,
} from "./LinkEmbeds";

// Format DATE field as "Nov-07-2025" (force UTC so it doesn't shift by timezone)
const formatEventDate = (isoDate) => {
  if (!isoDate) return "";
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return "";

  return d.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
};

function NearbyEvents({ eventDate, currentPostId, approximateDate }) {
  const [isOpen, setIsOpen] = useState(false)
  const [nearby, setNearby] = useState(null)
  const [error, setError] = useState("")

  useEffect(() => {
    if (!isOpen || nearby) return

    const controller = new AbortController()

    const fetchEvents = async () => {
      setError("")

      try {
        const date = new Date(eventDate)

        const before = new Date(date)
        before.setUTCDate(before.getUTCDate() - 3)

        const after = new Date(date)
        after.setUTCDate(after.getUTCDate() + 4)

        const fmt = (d) => d.toISOString().split("T")[0]
        const eventDateStr = fmt(date)

        const formula = `AND(
          OR(
            IS_SAME({DATE}, '${fmt(before)}', 'day'),
            IS_AFTER({DATE}, '${fmt(before)}')
          ),
          IS_BEFORE({DATE}, '${fmt(after)}')
        )`

        const allRecords = []
        let offset

        do {
          const params = new URLSearchParams({
            table: "events",
            filterByFormula: formula,
            "sort[0][field]": "DATE",
            "sort[0][direction]": "asc",
            pageSize: "100",
          })

          params.append("fields[]", "DATE")
          params.append("fields[]", "Display Date")
          params.append("fields[]", "EVENT")
          params.append("fields[]", "KEYWORDS")

          if (offset) params.set("offset", offset)

          const res = await fetch(
            `/api/airtable?${params.toString()}`,
            { signal: controller.signal }
          )

          if (!res.ok) throw new Error("Unable to load nearby events")

          const data = await res.json()

          allRecords.push(...(data.records || []))
          offset = data.offset

        } while (offset && !controller.signal.aborted)

        if (controller.signal.aborted) return

        const all = allRecords.filter(
          (record) => record.id !== currentPostId && record.fields?.DATE
        )

        const confirmed = all.filter(
          (record) => !record.fields?.["Display Date"]?.trim()
        )

        const approximate = all.filter(
          (record) => Boolean(record.fields?.["Display Date"]?.trim())
        )

        const getDate = (record) =>
          record.fields.DATE.split("T")[0]

        setNearby({
          before: confirmed
            .filter((record) => getDate(record) < eventDateStr)
            .slice(-3),

          sameDay: confirmed
            .filter((record) => getDate(record) === eventDateStr),

          after: confirmed
            .filter((record) => getDate(record) > eventDateStr)
            .slice(0, 3),

          approximate,
        })

      } catch (err) {
        if (!controller.signal.aborted) {
          setError("Nearby events could not be loaded. Close and reopen to try again.")
        }
      }
    }

    fetchEvents()

    return () => controller.abort()

  }, [isOpen, eventDate, currentPostId, nearby])

  const total = nearby
    ? nearby.before.length +
      nearby.sameDay.length +
      nearby.after.length +
      nearby.approximate.length
    : 0

  const EventCard = ({ record }) => {
    const override = record.fields?.["Display Date"]?.trim()

    return (
      <a
        href={`/post_details?id=${record.id}`}
        className="block text-left bg-white/80 border border-[#c5cae9] rounded-xl p-3 hover:shadow-md hover:border-[#8a9ac7] transition-all"
      >
        <span className="inline-block rounded-full bg-[#e8ecf7] border border-[#c5cae9] text-[#6b7db3] text-[10px] font-semibold px-2 py-0.5 mb-2">
          {override || formatEventDate(record.fields.DATE)}
        </span>

        {override && (
          <p className="text-[10px] italic text-[#6b7db3] mb-1">
            Exact date unknown
          </p>
        )}

        <p className="text-[#3d3051] font-semibold text-sm leading-relaxed">
          <FormattedText text={record.fields?.EVENT || "Untitled Event"} />
        </p>

        {record.fields?.KEYWORDS?.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {record.fields.KEYWORDS.slice(0, 2).map((keyword, index) => (
              <span
                key={index}
                className="bg-[#c5cae9] text-[#3d3d6b] text-[10px] px-2 py-0.5 rounded-full"
              >
                {keyword}
              </span>
            ))}
          </div>
        )}
      </a>
    )
  }

  const EventGroup = ({ title, records, className = "" }) => (
    <div className={className}>
      <h3 className="text-xs font-semibold uppercase tracking-wide text-[#6b7db3] mb-2">
        {title}
        {records.length > 0 && ` · ${records.length}`}
      </h3>

      {records.length > 0 ? (
        <div className="space-y-2">
          {records.map((record) => (
            <EventCard key={record.id} record={record} />
          ))}
        </div>
      ) : (
        <p className="text-xs text-[#6b7db3] italic">
          No events logged.
        </p>
      )}
    </div>
  )

  return (
    <>

      {/* Nearby Events toggle */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-controls="nearby-events-panel"
        className="inline-flex items-center gap-2 rounded-full bg-[#eef0fb] border border-[#c5cae9] text-[#6b7db3] px-4 py-2 text-xs font-semibold shadow-sm hover:bg-[#dde2f5] transition-colors"
      >
        <span aria-hidden="true">📅</span>
        Nearby Events

        {nearby && total > 0 && (
          <span className="bg-[#8a9ac7] text-white rounded-full px-2 py-0.5 text-[10px]">
            {total}
          </span>
        )}

        <span aria-hidden="true">
          {isOpen ? "▴" : "▾"}
        </span>
      </button>

      {/* Expanded nearby events */}
      {isOpen && (
        <div
          id="nearby-events-panel"
          className="w-full order-last rounded-2xl bg-white/60 border border-[#c5cae9] p-4 md:p-5 shadow-sm"
        >
          <h2
            className="text-xl font-semibold text-[#3d3051] mb-1"
            style={{ fontFamily: '"Newsreader", Georgia, serif' }}
          >
            Explore nearby events
          </h2>

          <p className="text-xs text-[#6b7db3] mb-4">
            {approximateDate
              ? "Explore the three days on either side of this event's assigned archive date."
              : "Explore other events from this day and the three days before and after."}
          </p>

          {error ? (
            <p className="text-sm text-[#8e3e3e]">{error}</p>
          ) : !nearby ? (
            <p className="text-sm text-[#6b7db3]">
              Loading nearby events...
            </p>
          ) : total === 0 ? (
            <p className="text-sm text-[#6b7db3]">
              No nearby events found.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

                <EventGroup
                  title={approximateDate ? "Assigned Date" : "Same Day"}
                  records={nearby.sameDay}
                  className="md:order-2"
                />

                <EventGroup
                  title="Before"
                  records={nearby.before}
                  className="md:order-1"
                />

                <EventGroup
                  title="After"
                  records={nearby.after}
                  className="md:order-3"
                />

              </div>

              {nearby.approximate.length > 0 && (
                <div className="mt-5 pt-4 border-t border-[#c5cae9]">

                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#6b7db3] mb-1">
                    Approximate Dates
                  </h3>

                  <p className="text-xs text-[#6b7db3] mb-3">
                    These events are placed nearby in the archive, but their exact dates are unknown.
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {nearby.approximate.map((record) => (
                      <EventCard key={record.id} record={record} />
                    ))}
                  </div>

                </div>
              )}
            </>
          )}
        </div>
      )}

    </>
  )
}

const validRelatedIds = (value) => [...new Set(
  (Array.isArray(value) ? value : []).filter(
    (id) => typeof id === "string" && /^rec[a-zA-Z0-9]{14}$/.test(id)
  )
)];

async function fetchRelatedRecords(table, ids, fields, signal) {
  const all = [];
  for (let i = 0; i < ids.length; i += 50) {
    const conditions = ids.slice(i, i + 50).map(
      (id) => `RECORD_ID()='${id}'`
    );
    const params = new URLSearchParams({
      table,
      filterByFormula: conditions.length === 1
        ? conditions[0] : `OR(${conditions.join(",")})`,
      pageSize: "100",
    });
    fields.forEach((field) => params.append("fields[]", field));
    const res = await fetch(`/api/airtable?${params.toString()}`, { signal });
    if (!res.ok) throw new Error("Unable to load related records.");
    const data = await res.json();
    all.push(...(data.records || []));
  }
  return all;
}

function getRelatedTime(currentDate, relatedDate, currentDisplayDate, relatedDisplayDate) {
  // Display Date is an override used for approximate/uncertain dates.
  if (currentDisplayDate?.trim() || relatedDisplayDate?.trim()) return null;
  const current = normalizeCalculatorDate(currentDate);
  const related = normalizeCalculatorDate(relatedDate);
  const result = calculateDateDifference(current, related);
  if (!result) return null;
  const { years, months } = result.ymd;
  const days = Math.abs(result.totalDays);
  const count = Math.abs(years) || Math.abs(months) || days;
  const unit = years ? "year" : months ? "month" : "day";
  const label = days === 0 ? "Same day" :
    `${count} ${unit}${count === 1 ? "" : "s"} ${result.isReversed ? "earlier" : "later"}`;
  return { label, start: result.isReversed ? related : current,
    end: result.isReversed ? current : related };
}

function connectionSourceName(url) {
  const host = new URL(url).hostname.replace(/^www\./i, "");
  if (/(^|\.)reddit\.com$/i.test(host) || host === "redd.it") return "Reddit";
  if (/(^|\.)(x|twitter)\.com$/i.test(host) || host === "t.co") return "X";
  if (/(^|\.)instagram\.com$/i.test(host)) return "Instagram";
  if (/(^|\.)tiktok\.com$/i.test(host)) return "TikTok";
  if (/(^|\.)youtube\.com$/i.test(host) || host === "youtu.be") return "YouTube";
  return host;
}

function RelatedEvents({ recordIds, connectionIds, currentPostId, currentDate, currentDisplayDate, jumpToConnections }) {
  const [dateComparison, setDateComparison] = useState(null);
  const [relatedOpen, setRelatedOpen] = useState(false);
  const [featuredOpen, setFeaturedOpen] = useState(true);
  const [connectionResult, setConnectionResult] = useState(null);
  const [eventResult, setEventResult] = useState(null);
  const [connectionRetry, setConnectionRetry] = useState(0);
  const [eventRetry, setEventRetry] = useState(0);

  const directIds = validRelatedIds(recordIds).filter((id) => id !== currentPostId);
  const connectionKey = validRelatedIds(connectionIds).join(",");
  const resolving = Boolean(connectionKey) && connectionResult?.key !== connectionKey;
  const connections = connectionResult?.key === connectionKey ? connectionResult.data : [];
  const connectionError = Boolean(connectionKey) && connectionResult?.key === connectionKey && connectionResult.error;

  useEffect(() => {
    if (!connectionKey) return;
    const controller = new AbortController();
    fetchRelatedRecords("connections", connectionKey.split(","),
      ["CONNECTION", "EVENTS", "CONNECTION TYPE", "CONNECTION NOTES", "SOURCES"],
      controller.signal
    ).then((data) => {
      if (!controller.signal.aborted) setConnectionResult({ key: connectionKey, data, error: false });
    }).catch(() => {
      if (!controller.signal.aborted) setConnectionResult({ key: connectionKey, data: [], error: true });
    });
    return () => controller.abort();
  }, [connectionKey, connectionRetry]);

  const connectionMap = new Map();
  for (const connection of connections || []) {
    const linked = validRelatedIds(connection.fields?.EVENTS);
    if (!linked.includes(currentPostId)) continue;
    for (const id of linked) {
      if (id === currentPostId) continue;
      if (!connectionMap.has(id)) connectionMap.set(id, []);
      connectionMap.get(id).push(connection);
    }
  }
  const featuredIds = [...connectionMap.keys()];
  const ordinaryIds = directIds.filter((id) => !connectionMap.has(id));
  const types = [...new Set(featuredIds.flatMap((id) => connectionMap.get(id)).flatMap((connection) => {
    const value = connection.fields?.["CONNECTION TYPE"];
    return Array.isArray(value) ? value : [value].filter(Boolean);
  }))];

  // Fetch the featured and/or ordinary event cards only when needed.
  const activeIds = [...new Set([
    ...(featuredOpen ? featuredIds : []),
    ...(relatedOpen && !resolving ? ordinaryIds : []),
  ])].sort();
  const activeKey = activeIds.join(",");

  useEffect(() => {
    if (!activeKey) return;
    const controller = new AbortController();
    fetchRelatedRecords("events", activeKey.split(","), ["DATE", "Display Date", "EVENT"], controller.signal)
      .then((data) => {
        data.sort((a, b) => (a.fields?.DATE || "9999").localeCompare(b.fields?.DATE || "9999"));
        if (!controller.signal.aborted) setEventResult({ key: activeKey, data, error: false });
      }).catch(() => {
        if (!controller.signal.aborted) setEventResult({ key: activeKey, data: [], error: true });
      });
    return () => controller.abort();
  }, [activeKey, eventRetry]);

  // A timeline sparkle opens this section rather than the top of the page.
  useEffect(() => {
    if (!jumpToConnections || !connectionKey) return;
    setFeaturedOpen(true);
    const frame = requestAnimationFrame(() => {
      document.getElementById("connecting-the-dots")?.scrollIntoView({ block: "start" });
    });
    return () => cancelAnimationFrame(frame);
  }, [jumpToConnections, connectionKey]);

  const renderCards = (sectionIds, featured) => {
    const sectionRecords = eventResult?.key === activeKey
      ? eventResult.data.filter((record) => sectionIds.includes(record.id)) : [];
    if (eventResult?.key !== activeKey) return <p className="text-sm text-[#6b7db3]">Loading events...</p>;
    if (eventResult.error) return (
      <p className="text-sm text-[#8e3e3e]">Unable to load events. {" "}
        <button type="button" className="underline" onClick={() => { setEventResult(null); setEventRetry((n) => n + 1); }}>Try again</button>
      </p>
    );
    if (!sectionRecords.length) return <p className="text-sm text-[#6b7db3]">No related events found.</p>;
    return (
      <div className={`grid gap-3 ${
  sectionRecords.length === 1
    ? "grid-cols-1"
    : sectionRecords.length === 2
      ? "grid-cols-1 md:grid-cols-2"
      : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
}`}>
                {sectionRecords.map((record) => {
                  const timing = getRelatedTime(currentDate, record.fields?.DATE,
                    currentDisplayDate, record.fields?.["Display Date"]);
                  return (
                  <div key={record.id} className={`bg-white/90 border ${featured ? "border-[#d4a9b8]" : "border-[#c5cae9]"} rounded-xl p-3 hover:shadow-md transition-all`}>
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span className="inline-block rounded-full bg-[#e8ecf7] border border-[#c5cae9] text-[#6b7db3] text-[10px] font-semibold px-2 py-0.5">
                        {record.fields?.["Display Date"]?.trim() || formatEventDate(record.fields?.DATE) || "Date unknown"}
                      </span>
                      {timing && (
                        <button type="button" onClick={() => setDateComparison(timing)}
                          className="inline-flex items-center gap-1 text-xs text-[#8e3e3e] underline hover:text-[#6b7db3]"
                          title="Open date calculator" aria-label={`${timing.label} — open date calculator`}>
                          <span aria-hidden="true">🧮</span> {timing.label}
                        </button>
                      )}
                    </div>
                    <a href={`/post_details?id=${record.id}`} className="block group">
                      <p className="text-[#3d3051] font-semibold text-sm leading-relaxed group-hover:underline">
                        <FormattedText text={record.fields?.EVENT || "Untitled Event"} />
                      </p>
                    </a>
                    {(connectionMap.get(record.id) || []).map((connection) => {
                      const f = connection.fields || {};
                      const types = Array.isArray(f["CONNECTION TYPE"]) ? f["CONNECTION TYPE"] : [f["CONNECTION TYPE"]].filter(Boolean);
                      const sources = [...new Set(String(f.SOURCES || "").split(/\s*\|\|\s*|\r?\n/).map(s => s.trim()).filter(s => {
                        try { return ["http:", "https:"].includes(new URL(s).protocol); }
                        catch { return false; }
                      }))];
                      return (
                        <div key={connection.id} className="mt-3 pt-3 border-t border-[#e8ecf7]">
                          <div className="flex flex-wrap gap-1.5 mb-2">
                            {(types.length ? types : [f.CONNECTION || "Connection"]).map((type) => (
                              <span key={type} className="rounded-full bg-[#f3e7ed] text-[#8e3e3e] px-2 py-1 text-[11px] font-semibold">{type}</span>
                            ))}
                          </div>
                          {f["CONNECTION NOTES"] && <p className="text-sm text-[#3d3051] leading-relaxed whitespace-pre-line">{f["CONNECTION NOTES"]}</p>}
                          {sources.length > 0 && <div className="flex flex-wrap gap-2 mt-2">
                            {sources.map((url) => <a key={url} href={url} target="_blank" rel="noopener noreferrer" className="text-xs text-[#6b7db3] underline">{connectionSourceName(url)} ↗</a>)}
                          </div>}
                        </div>
                      );
                    })}
                    <a href={`/post_details?id=${record.id}`} className="block text-xs text-[#6b7db3] mt-3 hover:underline">View event →</a>
                  </div>
                  );
                })}
      </div>
    );
  };

  const showFeatured = resolving || connectionError || featuredIds.length > 0;
  const featuredSummary = resolving ? "Finding connections..." : connectionError ? "Connection details unavailable" :
    `${featuredIds.length} connected ${featuredIds.length === 1 ? "event" : "events"}${types.length ? ` · ${types.join(", ")}` : ""}`;

  return (
    <>
      {showFeatured && (
        <section id="connecting-the-dots" className="w-full scroll-mt-28 rounded-2xl bg-[#f9edf1] border border-[#d4a9b8] shadow-sm overflow-hidden">
          <button type="button" aria-expanded={featuredOpen} aria-controls="connections-panel"
            onClick={() => setFeaturedOpen((open) => !open)}
            className="w-full flex items-center gap-3 p-4 text-left text-[#984a65] hover:bg-[#f4e2e9] transition-colors">
            <Sparkles className="w-6 h-6 shrink-0" aria-hidden="true" />
            <span className="flex-1 min-w-0">
              <span className="block text-xl font-semibold" style={{ fontFamily: '"Newsreader", Georgia, serif' }}>Connecting the dots</span>
              <span className="block text-xs mt-1 break-words">{featuredSummary}</span>
            </span>
            {featuredOpen ? <ChevronUp className="w-4 h-4 shrink-0" /> : <ChevronDown className="w-4 h-4 shrink-0" />}
          </button>
          {featuredOpen && (
            <div id="connections-panel" className="px-4 pb-4 md:px-5 md:pb-5">
              {resolving ? <p className="text-sm text-[#984a65]">Loading connections...</p> : connectionError ? (
                <p className="text-sm text-[#984a65]">Unable to load connection details. {" "}
                  <button type="button" className="underline" onClick={() => { setConnectionResult(null); setConnectionRetry((n) => n + 1); }}>Try again</button>
                </p>
              ) : renderCards(featuredIds, true)}
            </div>
          )}
        </section>
      )}

      {!resolving && ordinaryIds.length > 0 && (
        <section className="w-full rounded-2xl bg-[#f5f2f8] border border-[#cbc0d9] shadow-sm overflow-hidden">
          <button type="button" aria-expanded={relatedOpen} aria-controls="related-events-panel"
            onClick={() => setRelatedOpen((open) => !open)}
            className="w-full flex items-center gap-3 p-4 text-left text-[#65547d] hover:bg-[#ece7f3] transition-colors">
            <Link2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span className="flex-1 min-w-0">
              <span className="block text-base font-semibold">Related Events</span>
              <span className="block text-xs mt-1 text-[#77638e]">{ordinaryIds.length} {featuredIds.length ? "additional " : ""}{ordinaryIds.length === 1 ? "event" : "events"} in the timeline</span>
            </span>
            {relatedOpen ? <ChevronUp className="w-4 h-4 shrink-0" /> : <ChevronDown className="w-4 h-4 shrink-0" />}
          </button>
          {relatedOpen && <div id="related-events-panel" className="px-4 pb-4 md:px-5 md:pb-5">{renderCards(ordinaryIds, false)}</div>}
        </section>
      )}
      {dateComparison && createPortal(
        <DateCalculatorModal
          key={`${dateComparison.start}-${dateComparison.end}`}
          initialStartDate={dateComparison.start}
          initialEndDate={dateComparison.end}
          onClose={() => setDateComparison(null)}
        />,
        document.body
      )}
    </>
  );
}

export default function PostDetailBody() {
  const navigate = useNavigate();
  const location = useLocation();

  // Parse query params manually using URLSearchParams
  const searchParams = new URLSearchParams(location.search);
  const postId = searchParams.get("id");

  // State variables
  const [event, setEvent] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  // Source link state
  const [sourceImages, setSourceImages] = useState([]);
  const [nonImageLinks, setNonImageLinks] = useState([]);

  // Scroll to top on mount / id change
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [postId]);

  // Fetch post data using the postId
 useEffect(() => {
  const controller = new AbortController();

  const fetchPostDetails = async () => {
    setLoading(true);
    setEvent(null);

    try {
      if (!postId) return;

      const response = await fetch(
        `/api/airtable?table=events&id=${encodeURIComponent(postId)}`,
        { signal: controller.signal }
      );

      if (!response.ok) {
        throw new Error("Failed to fetch post details");
      }

      const data = await response.json();
      if (controller.signal.aborted) return;

      setEvent(data.fields);
      setEventMetadata(data.fields, postId);
    } catch (error) {
      if (!controller.signal.aborted) {
        console.error("Error fetching post details:", error);
      }
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  };

  fetchPostDetails();

  return () => controller.abort();
}, [postId]);

  // Populate sourceImages / nonImageLinks from event.SOURCES
  useEffect(() => {
  if (!event || !event.SOURCES) {
  setSourceImages([]);
  setNonImageLinks([]);
  return;
}

  const rawUrls = event.SOURCES.split(" || ").map((url) => url.trim());

  const imageLinks = rawUrls.filter(
    (url) => isLikelyImage(url) || isPinterestUrl(url)
  );

  const otherLinks = rawUrls.filter(
    (url) => !isLikelyImage(url) && !isPinterestUrl(url)
  );

  setSourceImages(imageLinks);
  setNonImageLinks(otherLinks);
}, [event]);

  // Modal helpers
  const closeModal = () => setIsModalOpen(false);

  const prevImage = () => {
    if (!event?.IMAGE?.length) return;
    setSelectedImageIndex((prevIndex) =>
      prevIndex === 0 ? event.IMAGE.length - 1 : prevIndex - 1
    );
  };

  const nextImage = () => {
    if (!event?.IMAGE?.length) return;
    setSelectedImageIndex((prevIndex) =>
      prevIndex === event.IMAGE.length - 1 ? 0 : prevIndex + 1
    );
  };

  const handleBackToTimeline = () => {
    navigate("/posts");
  };

  const formatNotes = (notes) => {
  if (!notes) return null;
  return notes.split("\n\n").map((paragraph, index) => (
    <p key={index} className="mb-2 whitespace-pre-line">
      <FormattedText text={paragraph} />
    </p>
  ));
};

  // Keyboard navigation for modal
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (isModalOpen) {
        if (e.key === "ArrowLeft") prevImage();
        else if (e.key === "ArrowRight") nextImage();
        else if (e.key === "Escape") closeModal();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isModalOpen, selectedImageIndex, event?.IMAGE]);

  // Instagram/X script loading — Instagram/X embeds now use the shared
  // InstagramEmbed/TwitterEmbed components (lazy-loaded, self-healing),
  // but the underlying platform scripts still need to be present on
  // the page for those components to find and use.
  useEffect(() => {
    if (!event) return;

    if (event.INSTAGRAM && !document.getElementById("instagram-embed-script")) {
      const script = document.createElement("script");
      script.id = "instagram-embed-script";
      script.src = "//www.instagram.com/embed.js";
      script.async = true;
      document.body.appendChild(script);
    }

    if (event.TWITTER && !document.getElementById("twitter-embed-script")) {
      const script = document.createElement("script");
      script.id = "twitter-embed-script";
      script.src = "https://platform.twitter.com/widgets.js";
      script.async = true;
      document.body.appendChild(script);
    }
  }, [event]);

  // Getty embed: inject HTML and execute its scripts
useEffect(() => {
  const embedHtml = event?.["GETTY EMBED"];
  if (!embedHtml) return;

  const container = document.getElementById("getty-embed-container");
  if (!container) return;

  // Clear previous content
  container.innerHTML = '';

  // Create a temporary div to parse the HTML
  const tempDiv = document.createElement('div');
  tempDiv.innerHTML = embedHtml;

  // Append all elements to the container
  while (tempDiv.firstChild) {
    container.appendChild(tempDiv.firstChild);
  }

  // Find and re-execute script tags
  const scripts = container.getElementsByTagName('script');
  const scriptsArray = Array.from(scripts);

  scriptsArray.forEach((oldScript) => {
    const newScript = document.createElement('script');

    // Copy all attributes
    Array.from(oldScript.attributes).forEach(attr => {
      newScript.setAttribute(attr.name, attr.value);
    });

    // Copy inner content for inline scripts
    if (oldScript.innerHTML) {
      newScript.innerHTML = oldScript.innerHTML;
    }

    // Remove the old script
    oldScript.parentNode.removeChild(oldScript);

    // Append the new script to body to execute it
    document.body.appendChild(newScript);
  });

  // If gie.widgets exists, call load
  if (window.gie && window.gie.widgets) {
    window.gie.widgets.load();
  }
}, [event?.["GETTY EMBED"]]);

// Facebook embed: inject iframe HTML
useEffect(() => {
  const embedHtml = event?.["FACEBOOK EMBED"];
  if (!embedHtml) return;

  const container = document.getElementById("facebook-embed-container");
  if (!container) return;

  container.innerHTML = embedHtml;
}, [event?.["FACEBOOK EMBED"]]);

  // Pinterest embed script
useEffect(() => {
  if (!document.getElementById("pinterest-script")) {
    const script = document.createElement("script");
    script.id = "pinterest-script";
    script.src = "https://assets.pinterest.com/js/pinit.js";
    script.async = true;
    document.body.appendChild(script);
  }
}, []);

  // TikTok embed script loading — needed globally since the shared
  // TikTokEmbed component drops blockquotes but doesn't load the
  // script itself (same reasoning as the Wedding page: TikTok's
  // script only processes blockquotes present when it executes, so
  // it has to be reloaded whenever new ones appear).
  useEffect(() => {
    if (!event?.TIKTOK) return;

    const existing = document.getElementById("tiktok-embed-script");
    const timestamp = Date.now();

    const script = document.createElement("script");
    script.id = "tiktok-embed-script";
    script.src = `https://www.tiktok.com/embed.js?t=${timestamp}`;
    script.async = true;

    if (existing && existing.parentNode) {
      existing.parentNode.removeChild(existing);
    }

    document.body.appendChild(script);
  }, [event?.TIKTOK]);

  // Loading / missing state
  if (loading) {
    return (
      <div className="bg-[#e6edf7] py-8 md:py-12">
        <div className="max-w-4xl mx-auto py-8 bg-[#fef2f2] mb-6 text-center text-[#6b7280]">
          Loading post details...
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="bg-[#e6edf7] py-8 md:py-12">
        <div className="max-w-4xl mx-auto py-8 bg-[#fef2f2] mb-6 text-center text-[#6b7280]">
          No post details available.
          <button
            onClick={handleBackToTimeline}
            className="ml-2 text-red-400 underline"
          >
            Back to Timeline
          </button>
        </div>
      </div>
    );
  }

  // Derived flags
const isErasTourShow =
  (
    event["Eras Show #"] != null &&
    String(event["Eras Show #"]).trim() !== ""
  ) ||
  /^The Eras Tour:.*\bNight\s+\d+\b/i.test(
    event.EVENT || ""
  );

const hasVideos = !!event.YOUTUBE;
  const hasNotes = hasText(event.NOTES);
  const captions = getEventCaptions(event);
  const hasSources = nonImageLinks.length > 0 || sourceImages.length > 0;
  const instagramUrls = event?.INSTAGRAM
  ? event.INSTAGRAM.split(" || ")
      .map((rawUrl) => normalizeInstagramUrl(rawUrl))
      .filter(Boolean)
  : [];

const twitterUrls = event?.TWITTER
  ? sortPrioritySocialPosts(
      event.TWITTER.split(" || ")
        .map((url) => url.trim())
        .filter((trimmedUrl) => {
          const cleanUrl = trimmedUrl.replace("x.com", "twitter.com");
          return /^https:\/\/twitter\.com\/[^/]+\/status\/\d+/.test(cleanUrl);
        })
    )
  : [];

  // ---- MAIN RENDER ----
  return (
    <div className="bg-[#e6edf7] py-8 md:py-12">
      {/* Editorial event headline */}
<section className="max-w-6xl mx-auto px-4 mt-2 mb-8 text-left">

  {event.DATE && (
    <p className="text-xs md:text-sm font-semibold uppercase tracking-[0.15em] text-[#8e3e3e] mb-3">
      {event["Display Date"]?.trim() || formatEventDate(event.DATE)}
    </p>
  )}

  {event.EVENT && (
    <h1
      className="text-[29px] sm:text-4xl lg:text-[42px] font-semibold text-[#3d3051] leading-[1.22] tracking-[-0.025em] max-w-5xl"
      style={{ fontFamily: '"Newsreader", Georgia, serif' }}
    >
      <FormattedText text={event.EVENT} />
    </h1>
  )}

  {event.KEYWORDS && event.KEYWORDS.length > 0 && (
    <div className="mt-5 flex flex-wrap justify-start gap-2">
      {event.KEYWORDS.map((tag, index) => (
        <button
          key={index}
          type="button"
          onClick={() => navigate(`/posts?keyword=${encodeURIComponent(tag)}`)}
          className="bg-[#8a9ac7] text-white font-medium text-xs md:text-sm px-3 py-1 rounded-full whitespace-nowrap shadow-sm hover:bg-[#6b7db3] transition-colors"
        >
          {tag}
        </button>
      ))}
    </div>
  )}

  {/* Eras Tour Concert View Navigation */}
{isErasTourShow && postId && (
  <div className="mt-5 mb-2">

    <nav
      aria-label="Concert views"
      className="flex justify-start border-b border-[#c5cae9]"
    >
      <Link
        to={`/eras-tour-shows?id=${encodeURIComponent(postId)}`}
        className="px-4 md:px-8 py-3 text-sm md:text-base font-semibold border-b-[3px] border-transparent text-[#6b7db3] hover:text-[#3d3d6b] text-center transition-colors"
      >
        Show &amp; Outfits
      </Link>

      <Link
        to={`/post_details?id=${encodeURIComponent(postId)}`}
        aria-current="page"
        className="px-4 md:px-8 py-3 text-sm md:text-base font-semibold border-b-[3px] border-[#b66b6b] text-[#8e3e3e] text-center"
      >
        Event Coverage
      </Link>
    </nav>

    <p className="text-xs text-[#596995] mt-2">
      Explore the outfits and surprise songs from this show, or browse
      its historical notes, social media posts and sources below.
    </p>

  </div>
)}

{/* Nearby Events and Related Events (including Airtable reciprocal links) */}
<div className="mt-5 flex flex-wrap items-start gap-2">
  {event?.DATE && (
    <NearbyEvents
      key={postId}
      eventDate={event.DATE}
      currentPostId={postId}
      approximateDate={event["Display Date"]?.trim()}
    />
  )}
</div>
<div className="mt-3 flex flex-col gap-3 empty:hidden">
  <RelatedEvents
    key={`related-${postId}`}
    currentDate={event.DATE}
    currentDisplayDate={event["Display Date"]}
    jumpToConnections={location.hash === "#connecting-the-dots"}
    recordIds={[
      ...(Array.isArray(event["RELATED EVENTS"]) ? event["RELATED EVENTS"] : []),
      ...(Array.isArray(event["From field: Related Events"]) ? event["From field: Related Events"] : []),
    ]}
    connectionIds={[
      ...(Array.isArray(event["CONNECTIONS"]) ? event["CONNECTIONS"] : []),
      ...(Array.isArray(event["EVENT CONNECTIONS"]) ? event["EVENT CONNECTIONS"] : []),
    ]}
    currentPostId={postId}
  />
</div>

{/* No Notes Fallback */}
  {!hasNotes && captions.length === 0 && (
          <p className="mt-3 text-sm md:text-base text-[#8e3e3e] font-medium italic leading-relaxed px-2">
            No additional notes are available for this event yet, but more
            context may be added later as Swift Lore expands its archive of
            Taylor Swift’s releases, performances, interviews, and cultural
            milestones.
          </p>
        )}
      </section>

      {isErasTourShow && (
  <section className="max-w-6xl mx-auto px-4 mb-5">

    <p className="text-[10px] md:text-xs uppercase tracking-[0.2em] text-[#6b7db3] mb-1">
      ✦ From the archive ✦
    </p>

    <h2
      className="text-2xl md:text-3xl font-semibold text-[#3d3051]"
      style={{ fontFamily: '"Newsreader", Georgia, serif' }}
    >
      From This Night
    </h2>

    <p className="text-sm text-[#596995] mt-1">
      Historical notes, posts, photographs, videos and coverage
      associated with this concert.
    </p>

  </section>
)}

{/* NOTES + CAPTIONS + SOURCES */}
      {(hasNotes || captions.length > 0 || hasSources) && (
        <section className="max-w-6xl mx-auto px-4 mb-10">
          {hasNotes && (
            <div className="text-sm md:text-base text-[#111827] leading-relaxed mb-6 bg-white/70 rounded-xl p-4 border border-[#e3d5dd]">
              <span className="font-semibold">Notes: </span>
              {formatNotes(event.NOTES)}
            </div>
          )}

          {captions.map(({ field, label, text }) => (
            <section key={field} className="text-sm md:text-base text-[#111827] leading-relaxed mb-6 bg-white/70 rounded-xl p-4 border border-[#e3d5dd]">
              <h2 className="font-semibold text-[#8e3e3e] mb-2">{label}</h2>
              <div className="whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-left">{text}</div>
            </section>
          ))}

          {hasSources && (
            <div className="space-y-6">
              {sourceImages.length > 0 && (
                <div className="image-only-grid flex flex-wrap gap-6 justify-center mb-8">
                  {sourceImages.map((url, index) => {
                    const isPinterest = isPinterestUrl(url);
                    const pinId = getPinterestPinId(url);
                    const domain = getDomainFromUrl(url);

                    if (isPinterest && pinId) {
                      return (
                        <PinterestEmbed key={`img-${index}`} url={url} />
                      );
                    }

                    return (
                      <a
                        key={`img-${index}`}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group relative flex flex-col bg-white rounded-xl overflow-hidden border border-gray-200 shadow-sm hover:shadow-lg transition-all duration-300 hover:border-red-400 hover:-translate-y-1"
                        style={{ width: "420px", height: "300px" }}
                      >
                        <div className="h-full w-full overflow-hidden bg-gray-50">
                          <img
                            src={url}
                            alt="Source Content"
                            className="w-full h-full object-contain p-2 group-hover:scale-105 transition-transform duration-500"
                            loading="lazy"
                          />
                        </div>
                        <div className="absolute bottom-0 left-0 right-0 bg-white/90 backdrop-blur-sm border-t border-gray-100 p-2 transform translate-y-full group-hover:translate-y-0 transition-transform duration-300">
                           <div className="flex items-center gap-2">
                             <img src={getFaviconUrl(domain)} className="w-4 h-4" alt="icon" />
                             <span className="text-xs font-medium text-gray-600 truncate">{domain}</span>
                           </div>
                        </div>
                      </a>
                    );
                  })}
                </div>
              )}

              {nonImageLinks.length > 0 && (
                <div className="microlink-grid" style={{ justifyContent: "start" }}>
                  {nonImageLinks.map((url, index) => (
                    <SourceLinkPreview key={`link-${index}`} url={url} />
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* AdSense: Post Detail (inline) */}
      {import.meta.env.PROD && !!event && (
        <div className="max-w-4xl mx-auto px-4 mb-8">
          <AdSlot 
            variant="leaderboard" 
            maxWidthClass="max-w-4xl" 
          />
        </div>
      )}

      {/* Main image */}
      {event.IMAGE && event.IMAGE.length > 0 && (
        <section className="max-w-4xl mx-auto px-4 mb-10">
          <img
            src={event.IMAGE[0].url}
            alt="Post Detail"
            className="w-full max-w-[600px] rounded-lg object-cover cursor-pointer shadow-sm"
            onClick={() => {
              setSelectedImageIndex(0);
              setIsModalOpen(true);
            }}
          />
        </section>
      )}

            {/* Getty */}
      {event["GETTY EMBED"] && (
        <section className="max-w-4xl mx-auto px-4 mb-10">
          <div
            id="getty-embed-container"
            className="getty-embed w-full max-w-4xl"
          />
        </section>
      )}

      {/* Facebook */}
{event["FACEBOOK EMBED"] && (
  <section className="max-w-4xl mx-auto px-4 mb-10">
    <div
      id="facebook-embed-container"
      className="facebook-embed w-full max-w-[500px]"
    />
  </section>
)}

      {/* YouTube */}
{hasVideos && (
  <section className="max-w-4xl mx-auto px-4 mb-10">
    <div
      className={`mt-2 ${
        event.YOUTUBE?.split(/,\s*|\s*\|\|\s*/).length > 1
          ? "grid grid-cols-1 md:grid-cols-2 gap-6"
          : "flex flex-col items-center gap-6"
      }`}
    >
      {event.YOUTUBE?.split(/,\s*|\s*\|\|\s*/).map((rawUrl, index) => {
        const url = rawUrl.trim();
        const videoId = getYouTubeId(url);
        if (!videoId) return null;

        return (
          <YouTubeEmbed key={index} videoId={videoId} url={url} index={index} />
        );
      })}
    </div>
  </section>
)}


      {/* Instagram */}
      {event.INSTAGRAM && (
        <section className="w-full px-4 mb-10">
          <div className="flex flex-wrap gap-6 mt-2 max-w-6xl mx-auto items-start justify-start">
            {instagramUrls.map((url, index) => (
              <InstagramEmbed key={index} url={url} />
            ))}
          </div>
        </section>
      )}

                  {/* Twitter / X */}
      {event.TWITTER && (
  <section className="w-full px-4 mb-10">
    <div className="flex flex-wrap gap-6 mt-2 max-w-6xl mx-auto items-start justify-start">
      {twitterUrls.map((url, index) => (
        <TwitterEmbed key={index} url={url} />
      ))}
    </div>
  </section>
)}

      {/* TikTok */}
      {event.TIKTOK && (
        <section className="max-w-6xl mx-auto px-4 mb-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 justify-items-center mt-2">
            {event.TIKTOK.split(" || ").map((raw, index) => {
              const cleanUrl = raw.trim();
              if (!cleanUrl) return null;
              const videoIdMatch = cleanUrl.match(/\/video\/(\d+)/);
              const videoId = videoIdMatch ? videoIdMatch[1] : null;
              const isKnownBroken =
                videoId && KNOWN_BROKEN_TIKTOK_VIDEO_IDS.includes(videoId);
              return (
                <div
                  key={index}
                  className={isKnownBroken || !videoId ? "order-[999]" : "tiktok-wrapper"}
                >
                  <TikTokEmbed url={cleanUrl} />
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Image Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <motion.div
            className="fixed inset-0 bg-black bg-opacity-75 z-50 flex items-center justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeModal}
          >
            <motion.div
              className="relative max-w-4xl max-h-[90vh] mx-4"
              onClick={(e) => e.stopPropagation()}
            >
              {(() => {
                const imageArrayLength = event.IMAGE?.length || 0;
                const totalImages = imageArrayLength + sourceImages.length;

                if (selectedImageIndex < imageArrayLength) {
                  return (
                    <img
                      src={event.IMAGE[selectedImageIndex].url}
                      alt="Full view"
                      className="max-w-full max-h-[80vh] object-contain rounded-lg"
                    />
                  );
                } else if (selectedImageIndex < totalImages) {
                  return (
                    <img
                      src={
                        sourceImages[selectedImageIndex - imageArrayLength]
                      }
                      alt="Full view"
                      className="max-w-full max-h-[80vh] object-contain rounded-lg"
                    />
                  );
                } else {
                  return (
                    <p className="text-white bg-black bg-opacity-50 p-4 rounded-lg">
                      No image to display.
                    </p>
                  );
                }
              })()}

              <button
                className="absolute top-2 right-2 w-8 h-8 flex items-center justify-center bg-red-400 text-white rounded-full"
                onClick={closeModal}
              >
                ✕
              </button>

              {(() => {
                const imageArrayLength = event.IMAGE?.length || 0;
                const totalImages = imageArrayLength + sourceImages.length;
                return totalImages > 1;
              })() && (
                <>
                  <button
                    className="absolute left-2 top-1/2 transform -translate-y-1/2 w-10 h-10 flex items-center justify-center bg-red-400 text-white rounded-full opacity-70 hover:opacity-100"
                    onClick={(e) => {
                      e.stopPropagation();
                      prevImage();
                    }}
                  >
                    ←
                  </button>
                  <button
                    className="absolute right-2 top-1/2 transform -translate-y-1/2 w-10 h-10 flex items-center justify-center bg-red-400 text-white rounded-full opacity-70 hover:opacity-100"
                    onClick={(e) => {
                      e.stopPropagation();
                      nextImage();
                    }}
                  >
                    →
                  </button>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
