import { useEffect, useState, useRef } from "react";
import Select from "react-select";
import { Link, useSearchParams } from "react-router-dom";
import AdSlot from "./adslot";
import { setErasShowMetadata } from "../lib/pageMetadata";

const SERVER_EVENTS_ENDPOINT = import.meta.env.VITE_EVENTS_ENDPOINT || "";

// Server endpoint for the same public events as Timeline
const AIRTABLE_URL =
  "/api/airtable?table=events";

// Outfits table URL
const AIRTABLE_OUTFITS_URL =
  "/api/airtable?table=outfits";

// Normalize any record shape into a flat "show" object
function normalizeShow(raw) {
  const fields = raw.fields || raw;

  return {
    id: raw.id,
    event: fields.EVENT,
    date: fields.DATE,
    showDisplayName: fields["SHOW DISPLAY NAME"] || fields.EVENT,
    venue: fields.VENUE || "",
    surprise1: fields["Surprise Song 1"] || "",
    surprise2: fields["Surprise Song 2"] || "",
    notes: fields.NOTES || "",
    youtube: fields.YOUTUBE || "",
  };
}

function normalizeOutfit(raw) {
  const fields = raw.fields || raw;
  const embed = fields["GETTY EMBED"] || "";

  // Extract the Getty URL from the <a href="...">
  const match = embed.match(/href=["']([^"']+)["']/i);
  const gettyUrl = match ? match[1] : "";

  return {
    id: raw.id,
    name: fields["Outfit Name"],
    eraSection: fields["Outfit Era Section"] || "",
    gettyUrl,          // NEW
    gettyHtml: embed,  // Keep original
    timesWorn: fields["TIMES WORN"] || 0,
    showIds: fields["SHOW DATES"] || [],
  };
}

// Prettier date display
function formatDate(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});
}

// Getty embed helper – parses the embed HTML and runs the scripts
function GettyEmbed({ html }) {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !html) return;

    // Clear old embed
    container.innerHTML = "";

    // Parse the HTML string
    const temp = document.createElement("div");
    temp.innerHTML = html;

    Array.from(temp.childNodes).forEach((node) => {
      if (node.tagName === "SCRIPT") {
        // Recreate <script> so it actually executes
        const script = document.createElement("script");

        // Copy attributes (including src)
        Array.from(node.attributes || []).forEach((attr) => {
          if (attr.name === "src") {
            const src = attr.value.startsWith("//")
              ? window.location.protocol + attr.value
              : attr.value;
            script.src = src;
          } else {
            script.setAttribute(attr.name, attr.value);
          }
        });

        // Inline JS content
        if (!script.src) {
          script.text = node.text || node.textContent || "";
        }

        container.appendChild(script);
      } else {
        // Normal nodes (<a>, text, etc.)
        container.appendChild(node);
      }
    });
  }, [html]);

  if (!html) return null;

  return <div ref={containerRef} className="w-full h-full" />;
}

export default function ErasTourShows() {
  const [shows, setShows] = useState([]);
const [searchParams, setSearchParams] = useSearchParams();

const requestedShowId = searchParams.get("id");

const selectedShow = requestedShowId
  ? shows.find((show) => show.id === requestedShowId) || null
  : shows[0] || null;

const selectedShowId = selectedShow?.id || "";

const currentShowIndex = shows.findIndex(
  (show) => show.id === selectedShowId
);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [outfits, setOutfits] = useState([]);
  const [loadingOutfits, setLoadingOutfits] = useState(true);

// History popup
const [historyPopup, setHistoryPopup] = useState(null);

// Eras Tour browsing mode
const [browseMode, setBrowseMode] = useState("show");
const historyDialogRef = useRef(null);

useEffect(() => {
  if (historyPopup && !historyDialogRef.current?.open) {
    historyDialogRef.current?.showModal();
  }
}, [historyPopup]);

  // Scroll to top when page mounts
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Load shows (serverless endpoint first, Airtable as local fallback)
  useEffect(() => {
    async function loadShows() {
      try {
        setLoading(true);
        setError("");

        let data;

        if (SERVER_EVENTS_ENDPOINT) {
          const res = await fetch(SERVER_EVENTS_ENDPOINT);

          if (!res.ok) {
            throw new Error(
              `Server shows fetch failed: ${res.status} ${res.statusText}`
            );
          }

          data = await res.json();
        } else {
          let allRecords = [];
          let offset = null;

          do {
            const filterFormula = encodeURIComponent(`NOT({Eras Show #} = '')`);

            let url = `${AIRTABLE_URL}&filterByFormula=${filterFormula}&sort[0][field]=DATE&sort[0][direction]=asc&pageSize=100`;

            if (offset) {
              url += `&offset=${offset}`;
            }

            const res = await fetch(url);

            if (!res.ok) {
              throw new Error(
                `Airtable shows fetch failed: ${res.status} ${res.statusText}`
              );
            }

            const responseData = await res.json();
            allRecords = allRecords.concat(responseData.records);
            offset = responseData.offset;
          } while (offset);

          data = { records: allRecords };
        }

        const rawArray = Array.isArray(data)
          ? data
          : Array.isArray(data.records)
          ? data.records
          : [];

        const normalized = rawArray
          .map((item) => normalizeShow(item))
          .sort((a, b) => {
            const da = new Date(a.date);
            const db = new Date(b.date);
            if (Number.isNaN(da.getTime()) || Number.isNaN(db.getTime()))
              return 0;
            return da - db;
          });

        setShows(normalized);
      } catch (err) {
        console.error("ErasTourShows loadShows error:", err);
        setError(
          `There was a problem loading Eras Tour shows. (${err.message})`
        );
      } finally {
        setLoading(false);
      }
    }

    loadShows();
  }, []);

  // Load outfits from the ERAS TOUR OUTFITS table
  useEffect(() => {
    async function loadOutfits() {
      try {
        setLoadingOutfits(true);

        let allRecords = [];
        let offset = null;

        do {
  // Use a specific view so Airtable returns outfits in that view's order
  let url = `${AIRTABLE_OUTFITS_URL}&view=Grid%20view&pageSize=100`;
  if (offset) url += `&offset=${offset}`;

  const res = await fetch(url);

  if (!res.ok) {
    throw new Error(`Failed to fetch outfits: ${res.status}`);
  }

  const json = await res.json();
  allRecords = allRecords.concat(json.records);
  offset = json.offset;
} while (offset);

        const normalized = allRecords.map((r) => normalizeOutfit(r));
        setOutfits(normalized);
      } catch (err) {
        console.error("ErasTourShows loadOutfits error:", err);
      } finally {
        setLoadingOutfits(false);
      }
    }

    loadOutfits();
  }, []);

  // Update the browser title for the selected concert
useEffect(() => {
  if (!loading && selectedShow && requestedShowId) {
    setErasShowMetadata(selectedShow);
  }
}, [loading, selectedShow, requestedShowId]);

// Options for react-select
  const showOptions = shows.map((show) => ({
    value: show.id,
    label: show.showDisplayName,
  }));

  // Update the URL when a different concert is selected
const selectShow = (id) => {
  const nextParams = new URLSearchParams(searchParams);

  if (id) {
    nextParams.set("id", id);
  } else {
    nextParams.delete("id");
  }

  setSearchParams(nextParams);
};

const handleSelectChange = (selectedOption) => {
  selectShow(selectedOption?.value || "");
};

  // Normalize song titles
const normalizeSong = (name) =>
  String(name || "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, " ")
    .trim();

// Separate songs within mashups
const splitSongs = (value) =>
  (Array.isArray(value) ? value : [value])
    .flatMap((item) =>
      String(item || "").split(
        /\s*\+\s*|\s+\/\s+|\s+[x×]\s+|\s*\|\|\s*/i
      )
    )
    .map((song) => song.trim())
    .filter(Boolean);

// Find shows where a specific outfit was worn
const getOutfitShows = (outfit) => {
  const linkedIds = new Set(
    Array.isArray(outfit.showIds) ? outfit.showIds : []
  );

  return shows.filter((show) => linkedIds.has(show.id));
};

// Open outfit history
const openOutfitHistory = (outfit) => {
  setHistoryPopup({
    type: "outfit",
    title: outfit.name || "Outfit",
    subtitle: outfit.eraSection,
    shows: getOutfitShows(outfit),
  });
};

// Find every documented performance of a song
const getSongShows = (songName) => {
  const target = normalizeSong(songName);

  return shows
    .map((show) => {
      const performances = [
        show.surprise1,
        show.surprise2,
      ].filter((performance) =>
        splitSongs(performance).some(
          (song) => normalizeSong(song) === target
        )
      );

      return {
        ...show,
        performances,
      };
    })
    .filter((show) => show.performances.length > 0);
};

// Open surprise song history
const openSongHistory = (songName) => {
  setHistoryPopup({
    type: "song",
    title: songName,
    shows: getSongShows(songName),
  });
};

// Build a list of unique surprise songs
const uniqueSongs = new Map();

shows.forEach((show) => {
  [show.surprise1, show.surprise2].forEach((performance) => {
    splitSongs(performance).forEach((songName) => {
      const key = normalizeSong(songName);

      if (key && !uniqueSongs.has(key)) {
        uniqueSongs.set(key, songName);
      }
    });
  });
});

const songOptions = Array.from(uniqueSongs.entries())
  .map(([key, name]) => ({
    value: key,
    label: name,
    songName: name,
  }))
  .sort((a, b) =>
    a.label.localeCompare(b.label, undefined, {
      sensitivity: "base",
    })
  );

// Build a searchable list of outfits
const outfitOptions = outfits
  .filter(
    (outfit) =>
      outfit.name &&
      Array.isArray(outfit.showIds) &&
      outfit.showIds.length > 0
  )
  .map((outfit) => ({
    value: outfit.id,
    label: outfit.eraSection
      ? `${outfit.eraSection} — ${outfit.name}`
      : outfit.name,
    outfit,
  }))
  .sort((a, b) =>
    a.label.localeCompare(b.label, undefined, {
      sensitivity: "base",
    })
  );

// Shared dropdown styling
const browseSelectStyles = {
  control: (base, state) => ({
    ...base,
    borderRadius: "24px",
    borderColor: "#8a9ac7",
    boxShadow: state.isFocused
      ? "0 0 0 2px rgba(138,154,199,0.2)"
      : "none",
    fontSize: "16px",
    minHeight: "42px",
    paddingLeft: "6px",
    "&:hover": {
      borderColor: "#6b7db3",
    },
  }),

  singleValue: (base) => ({
    ...base,
    color: "#3d3d6b",
  }),

  placeholder: (base) => ({
    ...base,
    color: "#929bb2",
  }),

  menu: (base) => ({
    ...base,
    borderRadius: "12px",
    overflow: "hidden",
    zIndex: 30,
  }),

  option: (base, state) => ({
    ...base,
    fontSize: "14px",
    color: state.isSelected ? "#ffffff" : "#3d3d6b",
    backgroundColor: state.isSelected
      ? "#8a9ac7"
      : state.isFocused
      ? "#eef0fb"
      : "#ffffff",
  }),
};

// Outfits linked to the selected show
  const outfitsForSelectedShow = selectedShow
    ? outfits.filter(
        (o) => Array.isArray(o.showIds) && o.showIds.includes(selectedShow.id)
      )
    : [];

  return (
    <section className="max-w-5xl mx-auto px-4 pt-5 md:pt-7 pb-8 min-h-[60vh]">
      {/* Loading / error state */}
      {loading && (
        <div className="mb-4 text-center text-sm text-[#6b7db3] italic">
          Loading Eras Tour shows…
        </div>
      )}
      {error && (
        <div className="mb-4 text-center text-sm text-red-700">{error}</div>
      )}

      {/* Page Title */}
<header className="mb-6 text-center">

  <p className="text-[10px] md:text-xs uppercase tracking-[0.25em] font-medium text-[#6b7db3] mb-2">
    ✦ A journey through the eras ✦
  </p>

  <h1 className="font-serif text-[28px] md:text-[42px] font-bold leading-tight text-[#3d3d6b]">
    The Eras Tour
  </h1>

  <div
    className="flex items-center justify-center gap-3 my-3"
    aria-hidden="true"
  >
    <span className="w-16 md:w-24 h-px bg-[#b66b6b]/50" />
    <span className="text-[#b66b6b] text-sm">✦</span>
    <span className="w-16 md:w-24 h-px bg-[#b66b6b]/50" />
  </div>

  <p className="text-[#596995] text-sm md:text-base leading-relaxed max-w-2xl mx-auto">
    Relive the Eras Tour, one show at a time. Explore concert dates,
    venues, surprise songs, outfits and memorable moments from each night.
  </p>

</header>

      {/* Eras Tour Browse Modes */}
{!loading && !error && shows.length > 0 && (
  <div className="max-w-3xl mx-auto mb-5">

    <div className="grid grid-cols-3 gap-2 md:gap-3">

      {[
        {
          id: "show",
          icon: "▦",
          title: "By Show",
          description: "Explore concerts",
        },
        {
          id: "song",
          icon: "♫",
          title: "By Song",
          description: "Performance history",
        },
        {
          id: "outfit",
          icon: "♢",
          title: "By Outfit",
          description: "Wardrobe history",
        },
      ].map((mode) => (
        <button
          key={mode.id}
          type="button"
          onClick={() => setBrowseMode(mode.id)}
          aria-pressed={browseMode === mode.id}
          className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-3 md:p-4 transition-all ${
            browseMode === mode.id
              ? "bg-[#f5dce3] border-[#b66b6b] text-[#8e3e3e] shadow-sm"
              : "bg-white/80 border-[#c5cae9] text-[#3d3d6b] hover:bg-[#eef0fb]"
          }`}
        >
          <span
            aria-hidden="true"
            className={`text-xl md:text-2xl ${
              browseMode === mode.id
                ? "text-[#8e3e3e]"
                : "text-[#6b7db3]"
            }`}
          >
            {mode.icon}
          </span>

          <span className="font-semibold text-sm md:text-base">
            {mode.title}
          </span>

          <span className="hidden sm:block text-xs text-[#596995]">
            {mode.description}
          </span>
        </button>
      ))}

    </div>

  </div>
)}

{/* Show selector */}
      {browseMode === "show" &&
  !loading &&
  !error &&
  shows.length > 0 && (
        <div className="mb-4">
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <label className="text-sm font-medium text-[#8e3e3e] md:w-40">
              Select a show:
            </label>
            <div className="w-full md:flex-1">
              <Select
                options={showOptions}
                value={
                  showOptions.find((o) => o.value === selectedShowId) || null
                }
                onChange={handleSelectChange}
                placeholder="Search by city or show..."
isSearchable
styles={{
  control: (base, state) => ({
    ...base,
    borderRadius: "24px",
    borderColor: "#8a9ac7",
    boxShadow: state.isFocused
      ? "0 0 0 2px rgba(138,154,199,0.2)"
      : "none",
    fontSize: "16px",
    minHeight: "40px",
    paddingLeft: "6px",
    "&:hover": {
      borderColor: "#6b7db3",
    },
  }),
  singleValue: (base) => ({
    ...base,
    color: "#3d3d6b",
  }),
  placeholder: (base) => ({
    ...base,
    color: "#929bb2",
  }),
  menu: (base) => ({
    ...base,
    borderRadius: "12px",
    overflow: "hidden",
    zIndex: 30,
  }),
  option: (base, state) => ({
    ...base,
    fontSize: "14px",
    color: state.isSelected ? "#ffffff" : "#3d3d6b",
    backgroundColor: state.isSelected
      ? "#8a9ac7"
      : state.isFocused
      ? "#eef0fb"
      : "#ffffff",
  }),
}}
              />
            </div>
          </div>
        </div>
      )}

      {/* Browse by Surprise Song */}
{browseMode === "song" && !loading && !error && (
  <div className="max-w-3xl mx-auto mb-6">

    <div className="flex flex-col md:flex-row md:items-center gap-3">

      <label
        htmlFor="surprise-song-search"
        className="text-sm font-medium text-[#8e3e3e] md:w-40"
      >
        Select a song:
      </label>

      <div className="w-full md:flex-1">
        <Select
          inputId="surprise-song-search"
          options={songOptions}
          value={null}
          onChange={(option) => {
            if (option) {
              openSongHistory(option.songName);
            }
          }}
          placeholder="Search for a surprise song..."
          noOptionsMessage={() => "No matching songs"}
          isSearchable
          styles={browseSelectStyles}
        />
      </div>

    </div>

    <p className="text-xs text-[#596995] text-center mt-3">
      Explore {songOptions.length} documented surprise song titles.
      Select a song to view its performance history.
    </p>

  </div>
)}

{/* Browse by Outfit */}
{browseMode === "outfit" && !loading && !error && (
  <div className="max-w-3xl mx-auto mb-6">

    <div className="flex flex-col md:flex-row md:items-center gap-3">

      <label
        htmlFor="outfit-search"
        className="text-sm font-medium text-[#8e3e3e] md:w-40"
      >
        Select an outfit:
      </label>

      <div className="w-full md:flex-1">
        <Select
          inputId="outfit-search"
          options={outfitOptions}
          value={null}
          onChange={(option) => {
            if (option) {
              openOutfitHistory(option.outfit);
            }
          }}
          placeholder="Search by outfit or era..."
          noOptionsMessage={() => "No matching outfits"}
          isSearchable
          isLoading={loadingOutfits}
          isDisabled={loadingOutfits}
          styles={browseSelectStyles}
        />
      </div>

    </div>

    {!loadingOutfits && (
      <p className="text-xs text-[#596995] text-center mt-3">
        Explore {outfitOptions.length} documented outfit variations.
        Select an outfit to view its wear history.
      </p>
    )}

  </div>
)}

{/* Previous / Next Show Navigation */}
{browseMode === "show" && !loading && selectedShow && (
  <div className="flex items-center justify-between gap-2 mb-4">

    <button
      type="button"
      disabled={currentShowIndex <= 0}
      onClick={() => selectShow(shows[currentShowIndex - 1]?.id)}
      className="inline-flex items-center gap-1 text-xs md:text-sm font-medium text-[#6b7db3] hover:text-[#3d3d6b] disabled:opacity-30 disabled:cursor-not-allowed"
    >
      <span aria-hidden="true">‹</span>
      Previous Show
    </button>

    <span className="text-xs text-[#596995] whitespace-nowrap">
      Show {currentShowIndex + 1} of {shows.length}
    </span>

    <button
      type="button"
      disabled={currentShowIndex >= shows.length - 1}
      onClick={() => selectShow(shows[currentShowIndex + 1]?.id)}
      className="inline-flex items-center gap-1 text-xs md:text-sm font-medium text-[#6b7db3] hover:text-[#3d3d6b] disabled:opacity-30 disabled:cursor-not-allowed"
    >
      Next Show
      <span aria-hidden="true">›</span>
    </button>

  </div>
)}

{/* Show detail card */}
      {!loading && selectedShow && (
        <div className="glass-soft card-soft rounded-xl bg-white/70 px-5 py-6 md:px-7 md:py-7 border border-[#f3d6d6] space-y-5">
          {/* Concert Heading */}
<div className="text-center">

  <h2
    className="text-2xl md:text-3xl font-semibold text-[#3d3051] mb-2 leading-snug"
    style={{ fontFamily: '"Newsreader", Georgia, serif' }}
  >
    {selectedShow.showDisplayName}
  </h2>

  <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm text-[#596995]">

    {selectedShow.date && (
      <span>{formatDate(selectedShow.date)}</span>
    )}

    {selectedShow.date && selectedShow.venue && (
      <span aria-hidden="true">·</span>
    )}

    {selectedShow.venue && (
      <span>{selectedShow.venue}</span>
    )}

  </div>

</div>

{/* Concert View Navigation */}
<nav
  aria-label="Concert views"
  className="flex justify-center border-b border-[#c5cae9]"
>
  <Link
    to={`/eras-tour-shows?id=${encodeURIComponent(selectedShow.id)}`}
    aria-current="page"
    className="px-4 md:px-8 py-3 text-sm md:text-base font-semibold border-b-[3px] border-[#b66b6b] text-[#8e3e3e] text-center"
  >
    Show &amp; Outfits
  </Link>

  <Link
    to={`/post_details?id=${encodeURIComponent(selectedShow.id)}`}
    className="px-4 md:px-8 py-3 text-sm md:text-base font-semibold border-b-[3px] border-transparent text-[#6b7db3] hover:text-[#3d3d6b] text-center transition-colors"
  >
    Event Coverage
  </Link>
</nav>

          {/* Surprise Songs */}
{(selectedShow.surprise1 || selectedShow.surprise2) && (
  <section>

    <h3 className="text-xs font-semibold uppercase tracking-[0.15em] text-[#8e3e3e] mb-3 text-center">
      Surprise Songs
    </h3>

    <div
      className={`grid gap-3 ${
        selectedShow.surprise1 && selectedShow.surprise2
          ? "grid-cols-2"
          : "grid-cols-1"
      }`}
    >

      {[
        { label: "Song 1", value: selectedShow.surprise1 },
        { label: "Song 2", value: selectedShow.surprise2 },
      ]
        .filter((song) => song.value)
        .map((song) => (
          <div
            key={song.label}
            className="bg-[#f8f4fa] border border-[#e3d5dd] rounded-xl p-3 md:p-4 text-center"
          >
            <div className="text-xl text-[#b66b6b] mb-1" aria-hidden="true">
              ♫
            </div>

            <p className="text-[10px] uppercase tracking-wider text-[#6b7db3] mb-1">
              {song.label}
            </p>

            <div className="flex flex-col items-center gap-2">

  {splitSongs(song.value).map((songName, index) => {
    const performanceCount = getSongShows(songName).length;

    return (
      <button
        key={`${songName}-${index}`}
        type="button"
        onClick={() => openSongHistory(songName)}
        className="group flex flex-col items-center gap-1 text-center"
      >
        <span className="font-serif text-base md:text-xl font-semibold text-[#3d3d6b] group-hover:text-[#8e3e3e] group-hover:underline transition-colors break-words">
          {songName}
        </span>

        <span className="text-[10px] md:text-xs text-[#6b7db3] group-hover:text-[#8e3e3e]">
          ↻ Performed at {performanceCount}{" "}
          {performanceCount === 1 ? "show" : "shows"} ›
        </span>
      </button>
    );
  })}

</div>
          </div>
        ))}

    </div>

  </section>
)}

          {selectedShow.notes && (
            <div className="border-b border-[#f5e3e3] pb-4">
              <h3 className="text-sm font-semibold tracking-wide uppercase text-[#8e3e3e] mb-2">
                Notes
              </h3>
              <p className="text-sm md:text-base text-[#4b5563] whitespace-pre-line leading-relaxed">
                {selectedShow.notes}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Outfits grid for this show */}
      {!loading &&
        selectedShow &&
        !loadingOutfits &&
        outfitsForSelectedShow.length > 0 && (
          <section className="mt-7" id="show-outfits">

  <header className="text-center mb-5">

    <p className="text-[10px] md:text-xs uppercase tracking-[0.2em] text-[#6b7db3] mb-1">
      ✦ The Eras Tour Wardrobe ✦
    </p>

    <h2 className="font-serif text-2xl md:text-3xl font-bold text-[#3d3d6b]">
      The Outfits
    </h2>

    <div
      className="flex items-center justify-center gap-2 my-2"
      aria-hidden="true"
    >
      <span className="w-12 h-px bg-[#b66b6b]/50" />
      <span className="text-[#b66b6b] text-xs">✦</span>
      <span className="w-12 h-px bg-[#b66b6b]/50" />
    </div>

    <p className="text-xs md:text-sm text-[#596995]">
      {outfitsForSelectedShow.length} documented{" "}
      {outfitsForSelectedShow.length === 1 ? "outfit" : "outfits"} from this show.
    </p>

  </header>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {outfitsForSelectedShow.map((outfit) => (
                <article
                  key={outfit.id}
                  className="bg-white/80 rounded-xl border border-[#f3d6d6] shadow-sm overflow-hidden flex flex-col"
                >
<div className="p-4 flex-1 flex items-center justify-center">
  {outfit.gettyHtml ? (
    <GettyEmbed html={outfit.gettyHtml} />
  ) : outfit.gettyUrl ? (
    <a
      href={outfit.gettyUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="text-xs text-[#6b7db3] underline hover:no-underline text-center"
    >
      View image on Getty Images
    </a>
  ) : (
    <span className="text-xs text-[#6b7db3] italic text-center">
      Getty image unavailable
    </span>
  )}
</div>

                  <div className="p-3 border-t border-[#f5e3e3]">
                    {outfit.eraSection && (
                      <div className="text-[11px] uppercase tracking-wide text-[#6b7db3] mb-1">
                        {outfit.eraSection}
                      </div>
                    )}
                    <div className="text-sm font-medium text-[#8e3e3e] leading-snug">
                      {outfit.name}
                    </div>
                    {Array.isArray(outfit.showIds) &&
  outfit.showIds.length > 0 && (
    <button
      type="button"
      onClick={() => openOutfitHistory(outfit)}
      className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#6b7db3] hover:text-[#8e3e3e] hover:underline transition-colors text-left"
    >
      <span aria-hidden="true">↻</span>

      Worn at {getOutfitShows(outfit).length}{" "}
      {getOutfitShows(outfit).length === 1
        ? "show"
        : "shows"}

      <span aria-hidden="true">›</span>
    </button>
)}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

      {/* If a show is selected but no outfits */}
      {!loading &&
        selectedShow &&
        !loadingOutfits &&
        outfitsForSelectedShow.length === 0 &&
        !error && (
          <p className="mt-6 text-sm text-[#6b7db3] italic">
            No outfits are linked to this show yet.
          </p>
        )}

      {/* Inline ad */}
{import.meta.env.PROD && !loading && selectedShow && (
  <AdSlot
    variant="rectangle"
    maxWidthClass="max-w-5xl"
    className="my-6"
  />
)}
      
      
{/* Song and Outfit History Popup */}
<dialog
  ref={historyDialogRef}
  onClose={() => setHistoryPopup(null)}
  onClick={(e) => {
    if (e.target === e.currentTarget) {
      historyDialogRef.current?.close();
    }
  }}
  aria-labelledby="tour-history-title"
  className="m-auto w-[calc(100%_-_24px)] max-w-lg max-h-[85dvh] rounded-2xl border border-[#c5cae9] bg-[#fafafd] p-0 shadow-xl backdrop:bg-black/40 overflow-y-auto"
>

  {historyPopup && (
    <div className="p-5 md:p-7">

      {/* Close Button */}
      <div className="flex justify-end">
        <button
          type="button"
          autoFocus
          aria-label="Close history"
          onClick={() =>
            historyDialogRef.current?.close()
          }
          className="w-8 h-8 flex items-center justify-center rounded-full bg-[#eef0fb] text-[#3d3d6b] hover:bg-[#dce2f4] transition-colors"
        >
          ✕
        </button>
      </div>

      {/* Popup Heading */}
      <header className="text-center mb-5">

        <p className="text-[10px] md:text-xs uppercase tracking-[0.2em] text-[#6b7db3] mb-2">
          {historyPopup.type === "outfit"
            ? "✦ Outfit History ✦"
            : "✦ Surprise Song History ✦"}
        </p>

        <h2
          id="tour-history-title"
          className="font-serif text-2xl md:text-3xl font-bold text-[#3d3d6b] leading-tight"
        >
          {historyPopup.title}
        </h2>

        {historyPopup.subtitle && (
          <p className="text-sm text-[#8e3e3e] mt-2">
            {historyPopup.subtitle}
          </p>
        )}

        <div
          className="flex items-center justify-center gap-2 my-3"
          aria-hidden="true"
        >
          <span className="w-12 h-px bg-[#b66b6b]/50" />
          <span className="text-xs text-[#b66b6b]">
            ✦
          </span>
          <span className="w-12 h-px bg-[#b66b6b]/50" />
        </div>

        <p className="text-sm text-[#596995]">
          {historyPopup.type === "outfit"
            ? "Documented at "
            : "Performed as a surprise song at "}

          <strong>
            {historyPopup.shows.length}
          </strong>{" "}

          {historyPopup.shows.length === 1
            ? "show"
            : "shows"}.
        </p>

      </header>

      {/* History List */}
      <div className="space-y-2">

        {historyPopup.shows.map((show) => {
          const isCurrentShow =
            show.id === selectedShowId;

          return (
            <div
              key={show.id}
              className={`rounded-xl border p-3 ${
                isCurrentShow
                  ? "bg-[#f8f4fa] border-[#b66b6b]/50"
                  : "bg-white border-[#c5cae9]"
              }`}
            >

              <div className="flex items-start justify-between gap-3">

                <div className="min-w-0 flex-1">

                  <p className="text-xs font-medium text-[#8e3e3e] mb-1">
                    {formatDate(show.date)}
                  </p>

                  <h3 className="text-sm font-semibold text-[#3d3d6b] leading-relaxed">
                    {show.showDisplayName}
                  </h3>

                  {show.venue && (
                    <p className="text-xs text-[#596995] mt-1">
                      {show.venue}
                    </p>
                  )}

                </div>

                {isCurrentShow && (
                  <span className="shrink-0 bg-[#f0dce3] text-[#8e3e3e] text-[10px] font-medium rounded-full px-2 py-1">
                    Current show
                  </span>
                )}

              </div>

              {/* Performance Details */}
              {historyPopup.type === "song" &&
                show.performances?.map(
                  (performance, index) => (
                    <p
                      key={index}
                      className="text-xs italic text-[#596995] mt-2"
                    >
                      {splitSongs(performance).length > 1
                        ? `Mashup: ${performance}`
                        : "Individual song entry"}
                    </p>
                  )
                )}

              {/* Concert Links */}
              <div className="flex flex-wrap gap-3 mt-3">

                {!isCurrentShow && (
                  <button
                    type="button"
                    onClick={() => {
                      historyDialogRef.current?.close();
setBrowseMode("show");
selectShow(show.id);

                      window.scrollTo({
                        top: 0,
                        behavior: "auto",
                      });
                    }}
                    className="text-xs font-semibold text-[#8e3e3e] hover:underline"
                  >
                    Show &amp; Outfits →
                  </button>
                )}

                <Link
                  to={`/post_details?id=${encodeURIComponent(show.id)}`}
                  onClick={() =>
                    historyDialogRef.current?.close()
                  }
                  className="text-xs font-semibold text-[#6b7db3] hover:underline"
                >
                  Event Coverage →
                </Link>

              </div>

            </div>
          );
        })}

        {historyPopup.shows.length === 0 && (
          <p className="text-sm text-center text-[#596995] italic py-4">
            No matching shows are currently available
            in the archive.
          </p>
        )}

      </div>

      {/* Popup Footer */}
      <p className="text-[10px] text-[#6b7db3] text-center mt-5">
        Based on currently documented Swift Lore records.
      </p>

    </div>
  )}

</dialog>

{/* If no show at all */}

      {!loading && !selectedShow && !error && (
        <p className="text-sm text-[#6b7db3] italic mt-4">
          {requestedShowId
  ? "This Eras Tour show could not be found. Please select another show above."
  : "No Eras Tour shows found."}
        </p>
      )}
    </section>
  );
}
