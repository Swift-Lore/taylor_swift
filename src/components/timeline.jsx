"use client"

import RecentEvents from "./RecentEvents"
import FormattedText from "./FormattedText"
import { getEventPreview } from "../lib/eventCaptions"
import { ChevronLeft, ChevronRight, Calendar, Star, Zap, Clock, HelpCircle, Sparkles, ChevronDown, Calculator } from "lucide-react"
import { Button } from "./ui/Button"
import { useNavigate, Link, useSearchParams } from "react-router-dom"
import { useEffect, useState, useRef, useId } from "react"
import axios from "axios"
import "./timeline.css"
import { SITE_UPDATES } from "./site-updates"
import AdSlot from "./adslot"
import DateCalculatorModal from "./DateCalculatorModal";
import DateToolsModal from "./DateToolsModal";
import { normalizeCalculatorDate } from "../lib/dateDifference";


// ===== Toronto Theory Alternate Timeline (helper) =====
// Anchor: REAL date  = Nov 22, 2024
//         ALT date   = Apr 25, 2019
const REAL_ANCHOR_DATE = new Date(2024, 10, 22) // month is 0-based → 10 = November
const ALT_ANCHOR_DATE  = new Date(2019, 3, 25)  // 3 = April
// ---- Holiday helpers shared by timeline + cards ----
const parseHolidayTags = (holidayTagsRaw) => {
  if (Array.isArray(holidayTagsRaw)) return holidayTagsRaw
  if (typeof holidayTagsRaw === "string") {
    return holidayTagsRaw
      .split(/[;,|]/)
      .map((tag) => tag.trim())
      .filter(Boolean)
  }
  return []
}

// Holidays we only want to show once at the top of the timeline
const FIXED_HOLIDAYS = new Set(
  [
    "Austin Swift's Birthday",
    "Andrea Swift's Birthday",
    "Scott Swift's Birthday",
    "Taylor's Birthday",
    "Marjorie Finlay's Birthday",
    "Olivia's Birthday",
    "Meredith's Birthday",
    "Benjamin Button's Birthday",
    "April Fools' Day",
    "New Year's Eve",
    "New Year's Day",
    "Saint Patrick's Day",
    "Halloween",
    "Christmas Eve",
    "Christmas Day",
    "Independence Day",
    "Valentine's Day",
    "World Bread Day",
    "National French Fry Day",
    "National Siblings Day",
    "National Cat Day",
    "National Cat Lady Day",
    "National White Wine Day",
    "National Red Wine Day",
    "National Boyfriend Day",
    "National Sourdough Bread Day",
    "International Cat Day",
    "International Women's Day",
    "International Dance Day",
    "Mean Girls Day",
    "Last Kiss Day",
    "High Infidelity Day",

  ].map((s) => s.toLowerCase())
)

const isGlobalHolidayName = (holiday) => {
  if (!holiday) return false
  const name = holiday.trim().toLowerCase()
  return FIXED_HOLIDAYS.has(name)
}

// Map holiday names to emojis
const getHolidayEmoji = (holiday) => {
  const name = holiday.toLowerCase()

  // 🤡 April Fools' Day
  if (name.includes("april fool")) return "🤡"

  // 🍞 Sourdough / bread holidays
  if (name.includes("sourdough")) return "🍞"
  if (name.includes("bread")) return "🍞"

  // 🐱🎂 Taylor's cats (Meredith, Olivia, Benjamin)
  if (
    name.includes("meredith") ||
    name.includes("olivia") ||
    name.includes("benjamin")
  ) {
    return "🐱🎂"
  }

  // ☘️ Saint Patrick's Day
  if (name.includes("patrick")) return "☘️"

  // 🍩 National Donut Day
  if (name.includes("donut") || name.includes("doughnut")) return "🍩"

  // 🎂 Any "birthday"
  if (name.includes("birthday")) return "🎂"

  // 🇺🇸 American holidays
  if (
    name.includes("independence") ||
    name.includes("memorial day") ||
    name.includes("labor day")
  ) {
    return "🇺🇸"
  }

  // 🍷 Wine days
  if (name.includes("red wine") || name.includes("white wine")) return "🍷"

  // 🐍 “Mean Girls Cat”
  if (name.includes("mean girls")) return "🐍"

  // 🐱 Any holiday with “cat” in it
  if (name.includes("cat")) return "🐱"

  // 🎃 Halloween
  if (name.includes("halloween")) return "🎃"

  // 🎄 Christmas
  if (name.includes("christmas") || name.includes("xmas")) return "🎄"

  // 🎆 New Years
  if (name.includes("new year")) return "🎆"

  // 💘 Valentine’s Day
  if (name.includes("valentine")) return "💘"

  // 🐣 Easter
  if (name.includes("easter")) return "🐣"

  // 🦃 Thanksgiving
  if (name.includes("thanksgiving")) return "🦃"

  // 🎀 Default
  return "🎀"
}

function getTorontoTimelineDate(date) {
  // Normalize to midnight to avoid timezone issues
  const base = new Date(date.getFullYear(), date.getMonth(), date.getDate())

  // Calculate difference in DAYS between real anchor and selected date
  const diffTime = base.getTime() - REAL_ANCHOR_DATE.getTime()
  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24))

  // Create result by adding days to ALT_ANCHOR_DATE
  const result = new Date(ALT_ANCHOR_DATE)
  result.setDate(result.getDate() + diffDays)

  return result
}
function getRealDateFromTorontoDate(tnDate) {
  // Normalize to midnight to avoid timezone issues
  const base = new Date(tnDate.getFullYear(), tnDate.getMonth(), tnDate.getDate())

  // Difference in DAYS between selected TN date and ALT anchor
  const diffTime = base.getTime() - ALT_ANCHOR_DATE.getTime()
  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24))

  // Apply that to REAL anchor to get the matching real timeline date
  const result = new Date(REAL_ANCHOR_DATE)
  result.setDate(result.getDate() + diffDays)

  return result
}

export default function Timeline() {
  const navigate = useNavigate()
  const [allRecords, setRecords] = useState([])

const records = allRecords.filter(
  (record) => !record.fields?.["Display Date"]?.trim()
)

const approximateRecords = allRecords.filter(
  (record) => Boolean(record.fields?.["Display Date"]?.trim())
)
  const [isLoading, setIsLoading] = useState(true)
  const [showCalendar, setShowCalendar] = useState(false)
  const [dateEventsMap, setDateEventsMap] = useState({})
  const [isTorontoMode, setIsTorontoMode] = useState(false)
  const [searchParams, setSearchParams] = useSearchParams();
  const today = new Date();

  // This reads the date from the URL (?date=YYYY-MM-DD) if it exists
  const getInitialDate = () => {
    const dateParam = searchParams.get("date");
    if (dateParam) {
      const parsed = new Date(dateParam + 'T00:00:00');
      if (!isNaN(parsed.getTime())) return parsed;
    }
    return today;
  };

  const initialDate = getInitialDate();
  const [currentMonth, setCurrentMonth] = useState(initialDate.getMonth() + 1);
  const [currentDay, setCurrentDay] = useState(initialDate.getDate());
  const [currentYear, setCurrentYear] = useState(initialDate.getFullYear());
  const displayDate = new Date(currentYear, currentMonth - 1, currentDay)
  const [showTNInfo, setShowTNInfo] = useState(false)
const [dateCalcStart, setDateCalcStart] = useState(null)
const [dateToolsTab, setDateToolsTab] = useState(null)
const [dateMenuOpen, setDateMenuOpen] = useState(false)
const dateMenuRef = useRef(null)
const dateMenuButtonRef = useRef(null)
const selectedDateISO = `${currentYear}-${String(currentMonth).padStart(2, "0")}-${String(currentDay).padStart(2, "0")}`

useEffect(() => {
  if (!dateMenuOpen) return
  const handleOutside = (event) => {
    if (!dateMenuRef.current?.contains(event.target)) setDateMenuOpen(false)
  }
  const handleEscape = (event) => {
    if (event.key === "Escape") {
      setDateMenuOpen(false)
      dateMenuButtonRef.current?.focus()
    }
  }
  document.addEventListener("pointerdown", handleOutside)
  document.addEventListener("keydown", handleEscape)
  return () => {
    document.removeEventListener("pointerdown", handleOutside)
    document.removeEventListener("keydown", handleEscape)
  }
}, [dateMenuOpen])
const [isInitialLoad, setIsInitialLoad] = useState(true)
const [mobileView, setMobileView] = useState("today")

  // ===== SEO META TAGS UPDATE =====
  useEffect(() => {
    // Update page title
    document.title = `Swift-Lore - Taylor Swift Timeline | On This Day`

    // Update or create meta description
    let metaDescription = document.querySelector('meta[name="description"]')
    if (!metaDescription) {
      metaDescription = document.createElement('meta')
      metaDescription.name = "description"
      document.head.appendChild(metaDescription)
    }
    metaDescription.content = `Explore Taylor Swift events on this day across all eras. Interactive timeline with ${SITE_UPDATES.totalEvents}+ verified events, updated ${SITE_UPDATES.lastUpdated}.`

    // Add structured data for Google
    const scriptId = "structured-data-script"
    let existingScript = document.getElementById(scriptId)
    if (existingScript) {
      existingScript.remove()
    }

    const script = document.createElement('script')
    script.id = scriptId
    script.type = "application/ld+json"
    script.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "WebApplication",
      "name": "Swift-Lore - Taylor Swift Timeline",
      "description": `Interactive archive of ${SITE_UPDATES.totalEvents}+ Taylor Swift events from 2003 to present.`,
      "url": window.location.origin,
      "applicationCategory": "EntertainmentApplication",
      "operatingSystem": "Any",
      "datePublished": "2024-01-01",
      "dateModified": new Date().toISOString().split('T')[0]
    })
    document.head.appendChild(script)

    // Cleanup on component unmount
    return () => {
      if (script.parentNode) {
        script.remove()
      }
    }
  }, [])

  // This updates the URL whenever the date changes so "Back" works
  useEffect(() => {
    const formattedDate = `${currentYear}-${String(currentMonth).padStart(2, '0')}-${String(currentDay).padStart(2, '0')}`;
    // replace: true prevents the back button from getting "stuck" in a loop
    setSearchParams({ date: formattedDate }, { replace: true });
  }, [currentMonth, currentDay, currentYear, setSearchParams]);
  const torontoDate = getTorontoTimelineDate(displayDate)
const matchingRealDate = getRealDateFromTorontoDate(displayDate)
const matchingRealLabel = matchingRealDate.toLocaleDateString("en-US", {
  month: "short",
  day: "2-digit",
  year: "numeric",
})

    // Global (fixed-date) holidays for this day (shown once at top)
  const globalHolidayTagsForDay = (() => {
    const seen = new Set()
    const result = []

    records.forEach((record) => {
      const tags = parseHolidayTags(record?.fields?.HOLIDAYS)
      tags.forEach((tag) => {
        if (!tag) return
        if (!isGlobalHolidayName(tag)) return

        const key = tag.toLowerCase()
        if (!seen.has(key)) {
          seen.add(key)
          result.push(tag)
        }
      })
    })

    return result
  })()

  // Calendar state - use actual current year
  const [calendarMonth, setCalendarMonth] = useState(today.getMonth())
  const [calendarYear, setCalendarYear] = useState(today.getFullYear())
  // ===== Calendar Functions =====
  const getDaysInMonth = (month, year) => {
    return new Date(year, month + 1, 0).getDate()
  }

  const getFirstDayOfMonth = (month, year) => {
    return new Date(year, month, 1).getDay()
  }

  const generateCalendar = () => {
  const daysInMonth = getDaysInMonth(calendarMonth, calendarYear)
  const firstDay = getFirstDayOfMonth(calendarMonth, calendarYear)
  const calendar = []

  // Add empty cells for days before the first day of month
  for (let i = 0; i < firstDay; i++) {
    calendar.push(null)
  }

  // Add days of the month
  for (let i = 1; i <= daysInMonth; i++) {
    calendar.push(i)
  }

  // 🔒 Pad out to a full 6-week (42 cell) grid
  while (calendar.length < 42) {
    calendar.push(null)
  }

  return calendar
}

  const handleDateSelect = (day) => {
  if (day) {
    setCurrentYear(calendarYear)        // ADD THIS LINE
    setCurrentMonth(calendarMonth + 1)
    setCurrentDay(day)
    setShowCalendar(false)
  }
}

  const navigateCalendarMonth = (direction) => {
    if (direction === 'prev') {
      if (calendarMonth === 0) {
        setCalendarMonth(11)
        setCalendarYear(calendarYear - 1)
      } else {
        setCalendarMonth(calendarMonth - 1)
      }
    } else {
      if (calendarMonth === 11) {
        setCalendarMonth(0)
        setCalendarYear(calendarYear + 1)
      } else {
        setCalendarMonth(calendarMonth + 1)
      }
    }
  }

  const jumpToToday = () => {
    const today = new Date();
    setCurrentYear(today.getFullYear());
    setCurrentMonth(today.getMonth() + 1);
    setCurrentDay(today.getDate());
    setIsTorontoMode(false);
    setShowCalendar(false);
    // If you have a resetPagination function, keep it, otherwise remove the next line
    setSearchParams({}); // This clears the date from the URL
  }

  const jumpToThisMonth = () => {
    const today = new Date()
    setCalendarMonth(today.getMonth())
    setCalendarYear(today.getFullYear())
  }

  const hasEvents = (day) => {
  if (!day) return false
  const dateKey = `${calendarYear}-${calendarMonth + 1}-${day}`
  return !!dateEventsMap[dateKey]
}

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ]

  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

  // ===== Calendar Modal Component =====
  const CalendarModal = () => {
    useEffect(() => {
    if (showCalendar) {
      const originalStyle = window.getComputedStyle(document.body).overflow
      document.body.style.overflow = 'hidden'
      return () => {
        document.body.style.overflow = originalStyle
      }
    }
  }, [showCalendar])

  if (!showCalendar) return null

    const calendarDays = generateCalendar()

            return (
      <>
        <div 
          className="fixed inset-0 bg-black/50 z-[9998]" 
          onClick={() => setShowCalendar(false)} 
        />
        <div className="fixed inset-0 flex items-center justify-center z-[9999] p-4 pointer-events-none">
          <div
            className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 animate-in fade-in-zoom-in-95 pointer-events-auto max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Keep all the existing CalendarModal content here - it's the same */}
            {/* Quick Actions Bar */}
            <div className="flex gap-2 mb-4">
              <Button
                variant="outline"
                size="sm"
                onClick={jumpToToday}
                className="flex-1 text-xs py-1 h-auto"
              >
                <Clock size={12} className="mr-1" />
                Today
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={jumpToThisMonth}
                className="flex-1 text-xs py-1 h-auto"
              >
                <Zap size={12} className="mr-1" />
                This Month
              </Button>
            </div>

            {/* Calendar Header */}
            <div className="flex items-center justify-between mb-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigateCalendarMonth("prev")}
                className="p-2 hover:bg-[#f8d7da] transition-colors"
              >
                <ChevronLeft size={18} className="text-[#8e3e3e]" />
              </Button>

              <div className="text-lg font-semibold text-[#8e3e3e] flex items-center gap-2">
                <Star size={16} className="text-[#ffd700]" fill="#ffd700" />
                {monthNames[calendarMonth]} {calendarYear}
                <Star size={16} className="text-[#ffd700]" fill="#ffd700" />
              </div>

              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigateCalendarMonth("next")}
                className="p-2 hover:bg-[#f8d7da] transition-colors"
              >
                <ChevronRight size={18} className="text-[#8e3e3e]" />
              </Button>
            </div>

            {/* Month / Year dropdowns */}
            <div className="flex items-center justify-center gap-2 mb-4">
              <select
                className="border border-[#e3b0b0] rounded-full px-3 py-1 text-xs text-[#8e3e3e] bg-white"
                value={calendarMonth}
                onChange={(e) => setCalendarMonth(Number(e.target.value))}
              >
                {monthNames.map((name, idx) => (
                  <option key={name} value={idx}>
                    {name}
                  </option>
                ))}
              </select>

              <select
                className="border border-[#e3b0b0] rounded-full px-3 py-1 text-xs text-[#8e3e3e] bg-white"
                value={calendarYear}
                onChange={(e) => setCalendarYear(Number(e.target.value))}
              >
                {Array.from(
                  { length: new Date().getFullYear() + 5 - 2006 + 1 },
                  (_, i) => 2006 + i
                ).map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>

            {/* Day Headers */}
            <div className="grid grid-cols-7 gap-1 mb-2">
              {dayNames.map(day => (
                <div key={day} className="text-center text-xs font-semibold text-[#6b7db3] py-1">
                  {day}
                </div>
              ))}
            </div>

            {/* Calendar Grid */}
            <div className="grid grid-cols-7 gap-1">
              {calendarDays.map((day, index) => {
                const isEmpty = !day
                let isSelected = false
                if (!isEmpty) {
                  isSelected =
                    day === currentDay &&
                    calendarMonth + 1 === currentMonth &&
                    calendarYear === currentYear
                }

                const baseClasses =
                  "relative h-8 rounded-lg text-sm font-medium transition-all transform hover:scale-105 active:scale-95 flex items-center justify-center"

                const visibilityClasses = isEmpty ? "invisible" : ""
                const stateClasses = isSelected
                  ? "bg-[#8e3e3e] text-white shadow-md scale-105"
                  : "bg-white/80 text-[#8e3e3e] hover:bg-[#f8d7da]"
                const borderClasses = hasEvents(day)
                  ? "border-2 border-[#e3b0b0]"
                  : "border border-transparent"

                return (
                  <button
                    key={index}
                    onClick={() => handleDateSelect(day)}
                    disabled={isEmpty}
                    className={`${baseClasses} ${visibilityClasses} ${stateClasses} ${borderClasses}`}
                  >
                    {!isEmpty && (
                      <span className="relative z-10">
                        {day}
                      </span>
                    )}
                    {hasEvents(day) && !isEmpty && (
                      <div className="absolute -top-1 -right-1 w-2 h-2 bg-[#8e3e3e] rounded-full" />
                    )}
                  </button>
                )
              })}
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2 justify-center mt-4">
              <Button
                variant="secondary"
                onClick={() => setShowCalendar(false)}
                className="rounded-full px-6 flex-1"
              >
                Close
              </Button>
              <Button
                onClick={() => {
                  const today = new Date()
                  setCurrentYear(today.getFullYear())
                  setCurrentMonth(today.getMonth() + 1)
                  setCurrentDay(today.getDate())
                  setIsTorontoMode(false)
                  setShowCalendar(false)
                }}
                className="rounded-full px-6 flex-1 bg-[#8e3e3e] hover:bg-[#7a3434]"
              >
                Go to Today
              </Button>
            </div>
          </div>
        </div>
      </>
    )
    }
  const TNInfoModal = () => {
    if (!showTNInfo) return null

    return (
      <div
  className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999] p-4"
  onClick={() => setShowTNInfo(false)}
>
        <div
          className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 space-y-4"
          onClick={(e) => e.stopPropagation()}
        >
          <h3 className="text-lg font-semibold text-[#8e3e3e]">
            What is the Taylor Nation Timeline?
          </h3>

          <p className="text-sm text-[#5c678f] leading-relaxed">
            On November 22, 2024, Taylor Nation tweeted about everyone being
            &quot;back in Nashville that one morning on April 25th, 2019&quot; and
            praised fans for their top-notch detective skills. That playful post
            sparked a fan theory about a &quot;Taylor Nation timeline&quot; - an
            alternate timeline that runs in parallel to the current date.
          </p>

          <p className="text-sm text-[#5c678f] leading-relaxed">
            This tool lets you jump to the date that lines up with that alternate
            timeline so you can see what Taylor was doing on that &quot;TN
            timeline&quot; day.
          </p>

          <a
            href="https://x.com/taylornation13/status/1860097353564446759?s=20"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-[#8a3f5b] underline decoration-dotted hover:text-[#6c3047]"
          >
            View the original Taylor Nation tweet
          </a>

          <div className="flex justify-end pt-2">
            <Button
              variant="secondary"
              className="rounded-full px-4"
              onClick={() => setShowTNInfo(false)}
            >
              Got it
            </Button>
          </div>
        </div>
      </div>
    )
  }

  // ===== Existing Functions =====
    const handleNextDay = () => {
  const currentDate = new Date(currentYear, currentMonth - 1, currentDay)
  currentDate.setDate(currentDate.getDate() + 1)
  setCurrentMonth(currentDate.getMonth() + 1)
  setCurrentDay(currentDate.getDate())
  setCurrentYear(currentDate.getFullYear())
  // DON'T exit Toronto mode - keep it active
}

const handlePreviousDay = () => {
  const currentDate = new Date(currentYear, currentMonth - 1, currentDay)
  currentDate.setDate(currentDate.getDate() - 1)
  setCurrentMonth(currentDate.getMonth() + 1)
  setCurrentDay(currentDate.getDate())
  setCurrentYear(currentDate.getFullYear())
  // DON'T exit Toronto mode - keep it active
}

    // ===== Airtable fetch =====
  useEffect(() => {
    const fetchRecordsByDate = async (month, day, year) => {
      const fetchByDate = async () => {
        let filterFormula

        if (isTorontoMode) {
  // In TN mode, show the exact matching TN year first,
  // plus all other matching month/day events underneath
  filterFormula = `AND(MONTH({DATE}) = ${month}, DAY({DATE}) = ${day})`
} else {
  // Normal mode: show this day across all years
  filterFormula = `AND(MONTH({DATE}) = ${month}, DAY({DATE}) = ${day})`
}

        const response = await axios.get(
          "/api/airtable?table=events",
          {

            params: {
              filterByFormula: filterFormula,
              sort: [{ field: "DATE", direction: "desc" }],
            },
          }
        )
        return response.data.records || []
      }

            try {
  setIsLoading(true)
  const fetched = await fetchByDate()

  if (isTorontoMode) {
    const exactYearRecords = fetched.filter((record) => {
      const rawDate = record?.fields?.DATE
      if (!rawDate) return false
      const recordDate = new Date(rawDate)
      return recordDate.getUTCFullYear() === year
    })

    const otherYearRecords = fetched.filter((record) => {
      const rawDate = record?.fields?.DATE
      if (!rawDate) return false
      const recordDate = new Date(rawDate)
      return recordDate.getUTCFullYear() !== year
    })

    setRecords([...exactYearRecords, ...otherYearRecords])
  } else {
    setRecords(fetched)
  }

  setIsInitialLoad(false)
} catch (error) {
        console.error("Error fetching records:", error)
        setRecords([])
        setIsInitialLoad(false) // ← ADD THIS LINE
      } finally {
        setIsLoading(false)
      }
    }

    if (currentMonth && currentDay) {
      fetchRecordsByDate(currentMonth, currentDay, currentYear)
    }
  }, [currentMonth, currentDay, currentYear, isTorontoMode])

  // ===== Pre-fetch events for calendar indicators =====
  useEffect(() => {
  if (!showCalendar) return;

  const controller = new AbortController();

  const fetchEventsForMonth = async (month, year) => {
    try {
      const eventsMap = {};
      let offset;

      do {
        const response = await axios.get("/api/airtable?table=events", {
          signal: controller.signal,
          params: {
            filterByFormula: `AND(MONTH({DATE}) = ${month}, YEAR({DATE}) = ${year})`,
            fields: ["DATE"],
            pageSize: 100,
            offset,
          },
        });

        if (controller.signal.aborted) return;

        for (const record of response.data.records || []) {
          const raw = record.fields?.DATE;
          if (typeof raw !== "string") continue;

          const [datePart] = raw.split("T");
          const [y, m, d] = datePart.split("-").map(Number);
          if (!y || !m || !d) continue;

          eventsMap[`${y}-${m}-${d}`] = true;
        }

        offset = response.data.offset;
      } while (offset && !controller.signal.aborted);

      if (!controller.signal.aborted) {
        setDateEventsMap((prev) => ({ ...prev, ...eventsMap }));
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        console.error("Error fetching calendar events:", error);
      }
    }
  };

  fetchEventsForMonth(calendarMonth + 1, calendarYear);

  return () => controller.abort();
}, [calendarMonth, calendarYear, showCalendar]);

// ===== Card component =====
const TimelineCard = ({ record, index }) => {
  const NOTES_PREVIEW_HEIGHT = 176
  const preview = getEventPreview(record.fields)
  const previewKey = JSON.stringify(preview)
  const notesRef = useRef(null)
  const notesId = useId()
  const [notesExpanded, setNotesExpanded] = useState(false)
  const [notesOverflow, setNotesOverflow] = useState(false)

  useEffect(() => {
    const element = notesRef.current
    if (!element) {
      setNotesOverflow(false)
      return
    }

    const measureNotes = () => {
      setNotesOverflow(element.scrollHeight > NOTES_PREVIEW_HEIGHT + 1)
    }

    measureNotes()
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measureNotes)
      return () => window.removeEventListener("resize", measureNotes)
    }
    const observer = new ResizeObserver(measureNotes)
    observer.observe(element)
    return () => observer.disconnect()
  }, [previewKey])

  const notesCollapsed = !notesExpanded && notesOverflow

  const approximateDate = record.fields?.["Display Date"]?.trim()
  const exactDate = approximateDate ? "" : normalizeCalculatorDate(record.fields?.DATE)
  const handleTagClick = (e, keyword) => {
    e.preventDefault()
    e.stopPropagation()
    navigate(`/posts?keyword=${encodeURIComponent(keyword)}`)
  }

  const handleCardClick = (e) => {
    // If click is on a keyword pill, let that handler do its thing
    if (e.target.closest(".keyword-container")) {
      return
    }

    // If there is ANY selected text, don't navigate
    const sel = window.getSelection()
    if (sel && sel.toString().length > 0) {
      e.preventDefault()
      return
    }

    // Otherwise, let the <Link> handle navigation normally
    // (left-click, Cmd/Ctrl+click, middle-click, etc.)
  }

  const handleCardCopy = (e) => {
    const selection = window.getSelection()
    if (!selection) return

    const text = selection.toString()
    if (!text) return

    // Prevent browser from adding the link URL to the copied text
    e.preventDefault()
    e.clipboardData.setData("text/plain", text)
  }

  const formatDate = (dateString) => {
    if (!dateString) return "Loading..."
    const date = new Date(dateString)
    const options = {
      month: "short",
      day: "2-digit",
      year: "numeric",
      timeZone: "UTC",
    }
    return date.toLocaleDateString("en-US", options)
  }

  const rawHolidayTags = parseHolidayTags(record?.fields?.HOLIDAYS)
  const holidayTags = rawHolidayTags.filter((tag) => !isGlobalHolidayName(tag))
  const hasHoliday = holidayTags.length > 0
  const connectionCount = new Set([
    ...(Array.isArray(record.fields?.CONNECTIONS) ? record.fields.CONNECTIONS : []),
    ...(Array.isArray(record.fields?.["EVENT CONNECTIONS"]) ? record.fields["EVENT CONNECTIONS"] : []),
  ].filter((id) => typeof id === "string" && /^rec[a-zA-Z0-9]{14}$/.test(id))).size;

  return (
    <div className="relative" style={{ marginTop: index === 0 ? "17px" : "43px" }}>
      <div className="bg-gradient-to-br from-[#fce0e0] to-[#f8d7da] rounded-[13px] shadow-lg border border-[#e8c5c8] p-1">
        <div className="bg-white/80 backdrop-blur-sm rounded-[10px] p-3 border border-[#f0d0d3] relative">
          {exactDate && (
            <button
              type="button"
              onClick={() => setDateCalcStart(exactDate)}
              aria-label={`Calculate from ${formatDate(exactDate)}`}
              title="Open Date Calculator"
              className="absolute -top-2.5 left-1/2 -translate-x-1/2 -translate-y-1/4 border border-[#8e3e3e] bg-white rounded-full px-3 py-1 text-sm text-[#8e3e3e] font-semibold shadow-md z-10 min-w-[150px] flex items-center justify-center gap-1.5 whitespace-nowrap hover:bg-[#f9edf1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 transition-colors"
            >
              <Calculator size={13} aria-hidden="true" />
              {formatDate(exactDate)}
            </button>
          )}
    <Link
      to={`/post_details?id=${record.id}`}
      className="block hover:opacity-95 transition-opacity timeline-card"
      draggable={false}
      onDragStart={(e) => e.preventDefault()}
      onClick={handleCardClick}
      onCopy={handleCardCopy}
onMouseDown={(e) => {
  if (e.button === 2) e.preventDefault()
}}
onContextMenu={() => {
  // Chrome/Edge auto-select text right before showing the context menu.
  // Clear it on the next tick so "Open in new tab" still works normally,
  // but the highlight doesn't stick around.
  setTimeout(() => {
    const sel = window.getSelection()
    if (sel) sel.removeAllRanges()
  }, 0)
}}
    >
            {/* Approximate dates are not calculator inputs */}
{approximateDate ? (
  <div className="flex justify-center mb-2">
    <span className="border border-[#c5cae9] bg-[#eef0fb] rounded-xl px-3 py-1 text-sm text-[#6b7db3] font-semibold shadow-sm max-w-full text-center no-text-highlight">
      {approximateDate}
    </span>
  </div>
) : !exactDate ? (
  <div className="text-center text-xs text-[#6b7db3]">Date unknown</div>
) : null}

            {/* Holiday badges - not selectable */}
            {holidayTags.length > 0 && (
              <>
                {/* MOBILE */}
                <div className="mt-2 mb-1 flex justify-center md:hidden">
                  <div className="flex flex-wrap gap-1 justify-center no-text-highlight">
                    {holidayTags.map((holiday, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#fbeff7] text-[#8e3e3e] border border-[#e3b0b0] shadow-sm"
                      >
                        <span className="mr-1">
                          {getHolidayEmoji(holiday)}
                        </span>
                        <span className="truncate max-w-[110px]">
                          {holiday}
                        </span>
                      </span>
                    ))}
                  </div>
                </div>

                {/* DESKTOP */}
                <div className="hidden md:flex absolute top-1 left-3 flex-wrap gap-1 justify-start max-w-[45%] no-text-highlight">
                  {holidayTags.map((holiday, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-[#fbeff7] text-[#8e3e3e] border border-[#e3b0b0] shadow-sm"
                    >
                      <span className="mr-1 text-sm">
                        {getHolidayEmoji(holiday)}
                      </span>
                      <span className="truncate max-w-[140px]">
                        {holiday}
                      </span>
                    </span>
                  ))}
                </div>
              </>
            )}

            {approximateDate && (
  <div className="text-center text-[10px] md:text-xs text-[#6b7db3] italic">
    Exact date unknown
  </div>
)}

{/* Main text content – this stays fully selectable */}
            <div
              className={`timeline-card-text flex flex-col gap-2.5 mt-3 ${
                hasHoliday ? "md:mt-7" : "md:mt-3"
              }`}
            >
              <h3 className="text-[#8e3e3e] font-bold text-sm md:text-base leading-relaxed text-center">
                <FormattedText text={record?.fields?.EVENT || "Event description unavailable"} />
              </h3>

              {preview.length > 0 && (
                <div
                  id={notesId}
                  className="overflow-hidden"
                  style={{
                    maxHeight: notesExpanded ? undefined : NOTES_PREVIEW_HEIGHT,
                    maskImage: notesCollapsed
                      ? "linear-gradient(to bottom, black calc(100% - 32px), transparent 100%)"
                      : undefined,
                    WebkitMaskImage: notesCollapsed
                      ? "linear-gradient(to bottom, black calc(100% - 32px), transparent 100%)"
                      : undefined,
                  }}
                >
                  <div ref={notesRef} className="text-xs md:text-sm text-center font-medium text-gray-700 leading-relaxed whitespace-pre-line break-words [overflow-wrap:anywhere]">
                    {preview.map(({ field, label, text }) => (
                      <div key={field} className="[&+&]:mt-3">
                        {label ? (
                          <>
                            <div className="font-semibold text-[#8e3e3e] mb-1">{label}</div>
                            <div className="whitespace-pre-wrap">{text}</div>
                          </>
                        ) : <FormattedText text={text} />}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
    </Link>

            {preview.length > 0 && notesOverflow && (
              <div className="flex justify-center mt-1">
                <button
                  type="button"
                  aria-expanded={notesExpanded}
                  aria-controls={notesId}
                  onClick={() => setNotesExpanded((expanded) => !expanded)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#8e3e3e] hover:text-[#6b2e2e] hover:underline rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 cursor-pointer select-none"
                >
                  {notesExpanded ? "Show less" : "Read more"}
                  <ChevronDown
                    size={14}
                    aria-hidden="true"
                    className={notesExpanded ? "rotate-180" : ""}
                  />
                </button>
              </div>
            )}

              {/* Keywords – clickable buttons */}
              {record?.fields?.KEYWORDS &&
                record.fields.KEYWORDS.length > 0 && (
                  <div className="flex flex-wrap gap-1 md:gap-1.5 justify-center keyword-container mt-2.5">
                    {record.fields.KEYWORDS.slice(0, 4).map((tag, tagIndex) => (
                      <button
                        key={tagIndex}
                        type="button"
                        className="bg-[#8a9ac7] text-white font-medium text-xs px-2 py-0.5 rounded-full whitespace-nowrap shadow-sm hover:bg-[#6b7db3] transition-colors"
                        onClick={(e) => handleTagClick(e, tag)}
                      >
                        {tag}
                      </button>
                    ))}
                    {record.fields.KEYWORDS.length > 4 && (
                      <div className="bg-[#b8c5e8] text-[#8e3e3e] font-medium text-xs px-2 py-0.5 rounded-full">
                        +{record.fields.KEYWORDS.length - 4}
                      </div>
                    )}
                  </div>
                )}
    {connectionCount > 0 && (
      <Link
        to={`/post_details?id=${record.id}#connecting-the-dots`}
        className="flex w-fit max-w-full mx-auto mt-3 items-center justify-center gap-1.5 rounded-full border border-[#d4a9b8] bg-[#f9edf1] px-3 py-1.5 text-xs font-semibold text-[#984a65] hover:bg-[#f1dce5] transition-colors"
      >
        <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Connecting the dots · {connectionCount} {connectionCount === 1 ? "connection" : "connections"}</span>
      </Link>
    )}
          </div>
        </div>
      </div>
  )
}
const confirmedYearMap = new Map()

records.forEach((record) => {
  const rawDate = record.fields?.DATE
  if (!rawDate) return

  const year = new Date(rawDate).getUTCFullYear()
  if (Number.isNaN(year)) return

  if (!confirmedYearMap.has(year)) {
    confirmedYearMap.set(year, {
      year,
      count: 0,
      firstRecordId: record.id,
    })
  }

  confirmedYearMap.get(year).count += 1
})

const confirmedYears = Array.from(confirmedYearMap.values())

const showYearNavigation =
  confirmedYears.length > 1 || approximateRecords.length > 0

const jumpToSection = (id) => {
  document.getElementById(id)?.scrollIntoView({
    behavior: "smooth",
    block: "start",
  })
}

const hasGlobalHoliday = globalHolidayTagsForDay.length > 0
     // ===== JSX =====
  return (
    <>
      {/* ===== HIDDEN SEO CONTENT FOR CRAWLERS ===== */}
      <div style={{ 
        position: 'absolute', 
        opacity: 0, 
        height: 0, 
        overflow: 'hidden',
        pointerEvents: 'none'
      }}>
        <h1>Swift-Lore - Taylor Swift Complete Career Timeline</h1>
        <h2>Interactive Archive of Taylor Swift Events</h2>
        <p>Swift-Lore is a comprehensive interactive timeline documenting Taylor Alison Swift's complete career from her earliest performances in 2003 through the present day. This fan-run archive includes thousands of verified events including album releases, tour dates, award show appearances, interviews, music videos, public appearances, personal milestones, and cultural moments.</p>
        <p>Browse Taylor Swift's career by specific dates, filter events by era (Debut, Fearless, Speak Now, Red, 1989, Reputation, Lover, Folklore, Evermore, Midnights, The Tortured Poets Department), search for specific keywords, or explore connections between different moments in her career.</p>
        <p>Each event includes detailed descriptions, contextual background information, source citations, and keyword tagging for easy navigation. The archive is regularly updated with new events and additional context.</p>
        <h3>Featured Content Areas:</h3>
        <ul>
          <li>Album Releases and Announcements</li>
          <li>Tour Dates and Concert Information</li>
          <li>Award Show Appearances and Wins</li>
          <li>Music Video Releases</li>
          <li>Interview and Media Appearances</li>
          <li>Public Events and Appearances</li>
          <li>Personal Milestones and Birthdays</li>
          <li>Cultural Impact Moments</li>
          <li>Fan Community Events</li>
          <li>Charity and Philanthropy</li>
        </ul>
        <p>This independent research project is maintained by dedicated fans and serves as a comprehensive resource for understanding the timeline and context of Taylor Swift's career evolution.</p>
      </div>
            {/* ===== VISIBLE TO CRAWLERS, HIDDEN FROM USERS ===== */}
      <div className="sr-only" aria-hidden="true">
        <h1>Taylor Swift Timeline Archive</h1>
        <p>Browse {SITE_UPDATES.totalEvents}+ events from Taylor Swift's career including album releases, tour dates, awards, interviews, and personal milestones.</p>
        <p>Current date: {displayDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
        <p>Archive last updated: {SITE_UPDATES.lastUpdated}</p>
      </div>

      {/* Your existing visible timeline JSX */}
      <section className="w-full bg-[#e8ecf7] py-1 px-2 md:px-6 flex flex-col min-h-0">
        <div className="container mx-auto flex flex-col lg:flex-row lg:gap-6 min-h-0 flex-1">

  {/* Desktop Left Sidebar */}
  <aside className="hidden xl:block w-[176px] shrink-0 pt-[140px]">

    {!isLoading && !isInitialLoad && showYearNavigation && (
      <div className="sticky top-4 max-h-[calc(100vh-2rem)] overflow-y-auto rounded-2xl bg-white/50 border border-[#c5cae9] p-3 shadow-sm">

        <h3 className="text-sm font-serif text-[#8e3e3e] text-center">
          On This Day
        </h3>

        <p className="text-xs text-[#6b7db3] text-center mt-1">
          {displayDate.toLocaleDateString("en-US", {
            month: "long",
            day: "numeric",
          })}
        </p>

        <p className="text-[10px] text-[#6b7db3] text-center mt-1">
  {records.length} confirmed {records.length === 1 ? "event" : "events"}
</p>

<div className="border-t border-[#c5cae9] my-3" />

        {confirmedYears.length > 0 && (
          <>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[#6b7db3] mb-2 px-1">
              Jump to a year
            </p>

            <div className="flex flex-col gap-1">
              {confirmedYears.map(({ year, count, firstRecordId }) => (
                <button
                  key={year}
                  type="button"
                  onClick={() =>
                    jumpToSection(`desktop-event-${firstRecordId}`)
                  }
                  className="flex items-center justify-between rounded-lg px-2 py-1.5 text-xs font-medium text-[#3d3d6b] hover:bg-[#e8ecf7] transition-colors text-left"
                >
                  <span>{year}</span>

                  <span className="bg-[#dce2f4] text-[#6b7db3] rounded-full px-2 py-0.5 text-[10px]">
                    {count}
                  </span>
                </button>
              ))}
            </div>
          </>
        )}

        {approximateRecords.length > 0 && (
          <>
            <div className="border-t border-[#c5cae9] my-3" />

            <button
              type="button"
              onClick={() => jumpToSection("around-this-time")}
              className="w-full text-left rounded-lg bg-[#eef0fb] hover:bg-[#dde2f5] border border-[#c5cae9] px-2 py-2 text-xs text-[#6b7db3] font-medium transition-colors"
            >
              Around This Time ↓

              <span className="block text-[10px] mt-1">
                {approximateRecords.length} approximate {approximateRecords.length === 1 ? "event" : "events"}
              </span>
            </button>
          </>
        )}

      </div>
    )}

  </aside>

  <div className="flex-1 min-w-0">

          {/* Desktop top advertisement */}
{import.meta.env.PROD && (
  <div className="swift-lore-ad-wrapper hidden lg:flex w-full justify-center mb-2 min-h-[90px]">
    {!isLoading &&
      !isInitialLoad &&
      allRecords.length > 0 &&
      window.matchMedia("(min-width: 1024px)").matches && (
        <AdSlot
          variant="leaderboard"
          maxWidthClass="max-w-6xl"
          className="relative z-10"
        />
      )}
  </div>
)}

          {/* Mobile view toggle */}
<div className="lg:hidden flex justify-center gap-2 pt-2 pb-2">
  <button
    onClick={() => setMobileView("today")}
    className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${mobileView === "today" ? "bg-[#b66b6b] text-white" : "bg-white text-[#6b7db3] border border-[#6b7db3]"}`}
  >
    Today
  </button>
  <button
    onClick={() => setMobileView("recently")}
    className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${mobileView === "recently" ? "bg-[#8a9ac7] text-white" : "bg-white text-[#6b7db3] border border-[#6b7db3]"}`}
  >
    Recent
  </button>
  <button
    onClick={() => setMobileView("dayssince")}
    className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${mobileView === "dayssince" ? "bg-[#b66b6b] text-white" : "bg-white text-[#6b7db3] border border-[#6b7db3]"}`}
  >
    Days Since
  </button>
</div>

<div className={mobileView === "today" ? "block" : "hidden lg:block"}>

          {/* ON THIS DAY Section */}
<div className="text-center mt-3 mb-1 flex-shrink-0">
  {/* Glowy header card */}
  <div className="relative w-full mt-4 mb-2 md:mb-3 px-2">
    <div
      className={`
        relative w-full max-w-xl mx-auto px-6 py-4
        ${isTorontoMode
          ? "bg-gradient-to-b from-[#eef0fb] via-[#e6eaf7] to-[#dde2f5] border-[#c5cae9]"
          : "bg-gradient-to-b from-[#fdf6fb] via-[#fbeff7] to-[#f6e5f0] border-[#e6d2e1]"
        }
        rounded-2xl
        border
        shadow-[0_8px_20px rgba(210,160,180,0.25)]
      `}
    >
      <div className="mx-auto text-center">
        <h2 className={`text-2xl sm:text-3xl md:text-4xl font-serif ${isTorontoMode ? "text-[#3d3d6b]" : "text-[#8e3e3e]"}`}>
          <span className="block tracking-wide">ON THIS DAY</span>
          <span className={`text-sm sm:text-base md:text-lg block mt-1 ${isTorontoMode ? "text-[#6b7db3]" : "text-[#b4667f]"}`}>
{isTorontoMode ? "in the Taylor Nation timeline" : "across Taylor Swift\u2019s eras"}
          </span>
        </h2>
      </div>

      {/* Side stars */}
      <div className="pointer-events-none absolute left-1 sm:left-2 top-1/2 -translate-y-1/2 opacity-70">
        <img
          src="/images/star.png"
          alt="Star"
          className="w-[20px] h-[20px] sm:w-[26px] sm:h-[26px]"
        />
      </div>

      <div className="pointer-events-none absolute right-1 sm:right-2 top-1/2 -translate-y-1/2 opacity-70">
        <img
          src="/images/star.png"
          alt="Star"
          className="w-[20px] h-[20px] sm:w-[26px] sm:h-[26px]"
        />
      </div>
    </div>
  </div>

  {/* Date navigation container with properly positioned TN box */}
  <div className="relative mt-0 md:mt-1 max-w-3xl mx-auto lg:mb-2">
    {/* Main date navigation - CENTERED (Date Calc does NOT affect centering) */}
<div className="relative w-full">

  {/* TRUE centered row */}
  <div className="flex items-center justify-center gap-1 md:gap-2">
    <Button
      variant="secondary"
      className="
        rounded-full h-7 md:h-8 px-2 md:px-3
        text-[10px] sm:text-xs
        flex items-center justify-center gap-1 min-w-[80px]
      "
      onClick={handlePreviousDay}
    >
      <ChevronLeft size={10} />
      <span className="hidden sm:inline">Previous</span>
      <span className="sm:hidden">Prev</span>
    </Button>

    {/* Integrated date menu */}
    <div
      ref={dateMenuRef}
      className="relative z-30"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setDateMenuOpen(false)
      }}
    >
      <button
        type="button"
        ref={dateMenuButtonRef}
        aria-expanded={dateMenuOpen}
        aria-controls="on-this-day-date-menu"
        aria-label={`Date options for ${displayDate.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}`}
        onClick={() => setDateMenuOpen((open) => !open)}
        className="bg-white rounded-full px-2 sm:px-3 h-8 md:h-9 min-w-[120px] sm:min-w-[150px] border border-[#b66b6b] flex items-center justify-center gap-1.5 text-[#8e3e3e] hover:bg-[#f9edf1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 transition-colors"
      >
        <Calendar size={14} className="shrink-0" aria-hidden="true" />
        <span className="text-xs sm:text-sm font-medium whitespace-nowrap">
          {displayDate.toLocaleDateString("en-US", { month: "long", day: "numeric" })}
        </span>
        <ChevronDown size={13} className={`shrink-0 transition-transform ${dateMenuOpen ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>

      {dateMenuOpen && (
        <div id="on-this-day-date-menu" className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-56 max-w-[calc(100vw-2rem)] bg-white rounded-xl border border-[#c5cae9] shadow-lg p-1.5 text-left">
          {[
            { label: "Jump to a date", Icon: Calendar, action: () => setDateToolsTab("calendar") },
            { label: "Go to today", Icon: Clock, action: jumpToToday },
            { label: "Date Calculator", Icon: Calculator, action: () => setDateCalcStart(selectedDateISO) },
            { label: "Taylor Nation Timeline", Icon: Sparkles, action: () => setDateToolsTab("tn") },
          ].map(({ label, Icon, action }) => (
            <button
              key={label}
              type="button"
              onClick={() => { setDateMenuOpen(false); action(); }}
              className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-left text-sm text-[#3d3051] hover:bg-[#eef0fb] focus-visible:bg-[#eef0fb]"
            >
              <Icon size={15} className="text-[#6b7db3] shrink-0" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
      )}
    </div>

    <Button
      variant="secondary"
      className="
        rounded-full h-7 md:h-8 px-2 md:px-3
        text-[10px] sm:text-xs
        flex items-center justify-center gap-1 min-w-[80px]
      "
      onClick={handleNextDay}
    >
      <span className="hidden sm:inline">Next</span>
      <span className="sm:hidden">Next</span>
            <ChevronRight size={10} />
    </Button>
  </div>

  {!isLoading && !isInitialLoad && approximateRecords.length > 0 && (
    <div className="flex flex-wrap justify-center items-center gap-2 mt-2">
    <button
      type="button"
      onClick={() => jumpToSection("around-this-time")}
      className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#eef0fb] hover:bg-[#dde2f5] border border-[#c5cae9] text-[#6b7db3] text-xs font-medium px-3 h-11 md:h-8 shadow-sm transition-colors whitespace-nowrap"
    >
      Around This Time · {approximateRecords.length}
      <span aria-hidden="true">↓</span>
    </button>
    </div>
  )}
  {isTorontoMode && (
  <div className="flex justify-center mt-2">
    <button
      type="button"
      onClick={() => {
        setCurrentYear(matchingRealDate.getFullYear())
        setCurrentMonth(matchingRealDate.getMonth() + 1)
        setCurrentDay(matchingRealDate.getDate())
        setIsTorontoMode(false)
      }}
      className="text-sm text-[#b66b6b] underline decoration-dotted hover:text-[#8e3e3e]"
    >
      ← Return to {matchingRealLabel}
    </button>
  </div>
)}
</div>
  </div>

  {/* 🌟 Global fixed-date holiday badge + Event Counter */}
  <div className="w-full mt-2">
    {hasGlobalHoliday && (
  <div className="flex justify-center mb-1">
    <div className="flex flex-col items-center gap-1 max-w-[85%]">
      {globalHolidayTagsForDay.map((holiday, i) => (
        <span
          key={i}
          className="
            inline-flex items-center
            px-3 py-1
            rounded-full
            text-xs font-semibold
            bg-[#fbeff7]
            text-[#8e3e3e]
            border border-[#e3b0b0]
            shadow-sm
          "
        >
          <span className="mr-1 text-sm">{getHolidayEmoji(holiday)}</span>
          {holiday}
        </span>
      ))}
    </div>
  </div>
)}
  </div>
</div>


{/* Mobile and tablet year navigation */}
{!isLoading && !isInitialLoad && confirmedYears.length > 1 && (
  <div className="xl:hidden sticky top-2 z-20 flex justify-center mt-2 mb-3 px-2 pointer-events-none">

    <div className="relative pointer-events-auto inline-flex items-center justify-center gap-1.5 rounded-full bg-[#eef0fb] border border-[#c5cae9] px-3 h-11 md:h-8 text-xs font-medium text-[#6b7db3] shadow-sm focus-within:ring-2 focus-within:ring-[#8a9ac7]">

      <span aria-hidden="true">
        Jump to a year ({confirmedYears.length})
      </span>

      <ChevronRight
        size={12}
        className="rotate-90"
        aria-hidden="true"
      />

      <select
        aria-label="Jump to a year"
        value=""
        onChange={(e) => {
          const id = e.target.value
          if (!id) return

          if (id === "around-this-time") {
            jumpToSection(id)
            return
          }

          const prefix = window.matchMedia("(min-width: 768px)").matches
            ? "desktop-event-"
            : "mobile-event-"

          jumpToSection(`${prefix}${id}`)
        }}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer text-base"
      >
        <option value="">
          Jump to a year
        </option>

        {confirmedYears.map(({ year, count, firstRecordId }) => (
          <option key={year} value={firstRecordId}>
            {year} — {count} {count === 1 ? "event" : "events"}
          </option>
        ))}

        {approximateRecords.length > 0 && (
          <option value="around-this-time">
            Around This Time ({approximateRecords.length})
          </option>
        )}
      </select>

    </div>

  </div>
)}

{/* Mobile advertisement below date controls */}
{import.meta.env.PROD &&
  !isLoading &&
  !isInitialLoad &&
  allRecords.length > 0 &&
  window.matchMedia("(max-width: 1023px)").matches && (
    <div className="swift-lore-ad-wrapper lg:hidden w-full flex justify-center my-3">
      <AdSlot
        variant="leaderboard"
        maxWidthClass="max-w-full"
        noOuterPadding={true}
      />
    </div>
  )}

{/* Mobile Timeline – only show when there are events */}
          {records.length > 0 && (
            <div className="md:hidden mt-1 px-3">
              <div className="relative">
                <div className="pointer-events-none absolute inset-0 flex justify-center z-0">
                  <div className="w-[2px] h-full bg-[#8a9ad4]" />
                  <div className="absolute left-1/2 -translate-x-1/2 top-0 w-6 h-6 rounded-full bg-[#6B78B4]" />
                  <div className="absolute left-1/2 -translate-x-1/2 -bottom-2 w-6 h-6 rounded-full bg-[#6B78B4]" />
                </div>

                <div className="relative w-full max-w-xl mx-auto z-10 pt-2">
                  {records.map((record, index) => {
  const rawDate = record?.fields?.DATE
  const recordYear = rawDate ? new Date(rawDate).getUTCFullYear() : null
  const isExactYear = recordYear === currentYear

  const previousRecord = index > 0 ? records[index - 1] : null
  const previousRawDate = previousRecord?.fields?.DATE
  const previousYear = previousRawDate ? new Date(previousRawDate).getUTCFullYear() : null
  const previousWasExactYear = previousYear === currentYear

  const showOtherYearsDivider =
    isTorontoMode &&
    index > 0 &&
    !isExactYear &&
    previousWasExactYear

  return (
    <div
      key={`mobile-${record.id}`}
id={`mobile-event-${record.id}`}
className="relative scroll-mt-20"
      style={{ marginBottom: showOtherYearsDivider ? "10px" : "16px" }}
    >
      {showOtherYearsDivider && (
        <div className="relative flex justify-center mb-2">
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[2px] h-8 bg-[#8a9ad4]" />
          <span className="relative inline-block rounded-full bg-[#e8ecf7] border border-[#c5cae9] px-3 py-1 text-[11px] text-[#6b7db3] shadow-sm z-10" style={{ textDecoration: "none" }}>
            Other years
          </span>
        </div>
      )}

      <div className="absolute left-1/2 top-4 w-6 h-[2px] bg-[#8a9ad4] -translate-x-1/2" />
      <TimelineCard record={record} index={index} />
    </div>
  )
})}
                </div>
              </div>
            </div>
          )}

                    {/* Desktop Timeline – only show when there are events */}
  {records.length > 0 && (
            <div className="hidden md:block min-h-0">
              <div className="relative flex justify-center">
                <div className="absolute w-[2px] flex flex-col items-center h-full">
                  <div className="w-[5px] bg-[#8a9ad4] h-full"></div>
                  <div className="absolute left-1/2 -translate-x-1/2 top-0 w-6 h-6 rounded-full bg-[#6B78B4]"></div>
                  <div className="absolute left-1/2 -translate-x-1/2 bottom-0 w-6 h-6 rounded-full bg-[#6B78B4]"></div>
                </div>

                <div className="relative left-[37.5%] -translate-x-1/4 w-3/4">
                  {records.filter(r => !isTorontoMode || new Date(r.fields?.DATE).getUTCFullYear() === currentYear).map((record, index) => (
                    <div
                      key={`desktop-${record.id}`}
id={`desktop-event-${record.id}`}
className="relative transition-all duration-300 scroll-mt-20 xl:scroll-mt-8"
                      style={{ marginTop: index === 0 ? "0" : "40px" }}
                    >
                      <div className="transform scale-[0.90] origin-top -translate-x-1/4">
                        <TimelineCard record={record} index={index} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {isTorontoMode && records.some(r => new Date(r.fields?.DATE).getUTCFullYear() !== currentYear) && (
            <div className="hidden md:flex justify-center my-4">
              <span className="rounded-full bg-[#e8ecf7] px-4 py-1.5 text-xs text-[#6b7db3] border border-[#c5cae9] shadow-sm font-medium">
                Other years
              </span>
            </div>
          )}

          {isTorontoMode && records.some(r => new Date(r.fields?.DATE).getUTCFullYear() !== currentYear) && (
            <div className="hidden md:block min-h-0">
              <div className="relative flex justify-center">
                <div className="absolute w-[2px] flex flex-col items-center h-full">
                  <div className="w-[5px] bg-[#8a9ad4] h-full"></div>
                </div>
                <div className="relative left-[37.5%] -translate-x-1/4 w-3/4">
                  {records.filter(r => new Date(r.fields?.DATE).getUTCFullYear() !== currentYear).map((record, index) => (
                    <div
                      key={`desktop-other-${record.id}`}
id={`desktop-event-${record.id}`}
className="relative transition-all duration-300 scroll-mt-20 xl:scroll-mt-8"
                      style={{ marginTop: index === 0 ? "0" : "40px" }}
                    >
                      <div className="transform scale-[0.90] origin-top -translate-x-1/4">
                        <TimelineCard record={record} index={index} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
          {/* Empty state when no confirmed events exist */}
{!isLoading && !isInitialLoad && records.length === 0 && (
  <div className="text-center text-xs md:text-sm text-[#6b7db3] mt-3 mb-2 px-4">
    {approximateRecords.length > 0
      ? "No confirmed events are logged for this exact date."
      : "No events are logged for this date yet. The archive is still growing, so check back soon."}
  </div>
)}
          {/* Around This Time — approximate historical dates */}
{!isLoading && !isInitialLoad && approximateRecords.length > 0 && (
  <section
  id="around-this-time"
  className="w-full mt-8 mb-6 px-3 md:px-4 scroll-mt-20 xl:scroll-mt-6"
>

    <div className="max-w-xl mx-auto border-t border-[#c5cae9] pt-5">

      <div className="bg-gradient-to-b from-[#eef0fb] to-[#e6eaf7] border border-[#c5cae9] rounded-2xl px-4 py-4 text-center shadow-sm">

        <h2 className="text-xl md:text-2xl font-serif text-[#3d3d6b]">
          Around This Time
        </h2>

        <p className="text-xs md:text-sm text-[#6b7db3] mt-1 leading-relaxed">
          Moments in Taylor's history that occurred around this time,
          but whose exact dates are unknown.
        </p>

      </div>

      <div className="mt-2">
        {approximateRecords.map((record, index) => (
          <TimelineCard
            key={`approximate-${record.id}`}
            record={record}
            index={index}
          />
        ))}
      </div>

    </div>
  </section>
)}

{/* Timeline meta / last updated */}
<div className="text-center text-[11px] md:text-xs text-[#6b7db3] mt-2 mb-2 px-4">
  Last updated: {SITE_UPDATES.lastUpdated} · Currently tracking{" "}
  <span className="font-semibold">{SITE_UPDATES.totalEvents}+</span> Taylor Swift events
  from {SITE_UPDATES.firstYear} to present.
</div>
<div className="text-center text-[10px] text-[#6b7db3] mt-1 mb-3 px-4 leading-tight">
  All event dates and information are collected from publicly available sources.
  Swift-Lore is a fan-created research project and may contain occasional inaccuracies.
  If you spot an error, please contact us.
</div>

          {/* View Full Timeline Button */}
          <div className="flex justify-center mt-1 mb-1 flex-shrink-0">
            <Button
              variant="secondary"
              className="rounded-full px-4 py-1 text-sm w-full max-w-xs sm:max-w-sm"
              onClick={() => {
                navigate("/posts")
                window.scrollTo(0, 0)
              }}
            >
              View Full Timeline
            </Button>
          </div>

          {/* Modals */}
<CalendarModal />
<TNInfoModal />
{dateCalcStart !== null && (
  <DateCalculatorModal
    initialStartDate={dateCalcStart}
    onClose={() => setDateCalcStart(null)}
  />
)}
{dateToolsTab !== null && (
  <DateToolsModal
    initialTab={dateToolsTab}
    onClose={() => setDateToolsTab(null)}
    isTorontoMode={isTorontoMode}
    setIsTorontoMode={setIsTorontoMode}
    torontoDate={torontoDate}
    matchingRealDate={matchingRealDate}
    matchingRealLabel={matchingRealLabel}
    setCurrentYear={setCurrentYear}
    setCurrentMonth={setCurrentMonth}
    setCurrentDay={setCurrentDay}
    onShowTNInfo={() => setShowTNInfo(true)}
  />
)}
        </div>
          </div>{/* end mobileView today wrapper */}
          {/* Desktop sidebar */}
<div className="hidden lg:block w-[320px] shrink-0 pt-[140px]">
            <RecentEvents />
          </div>
        </div>
      </section>

      {/* Mobile: Recently + Upcoming below timeline */}
      <div className={`lg:hidden w-full bg-[#e8ecf7] px-2 md:px-6 pb-6 ${mobileView === "recently" || mobileView === "dayssince" ? "block" : "hidden"}`}>
        <div className="container mx-auto max-w-md">
          <RecentEvents mobileTab={mobileView} />
        </div>
      </div>
    </>
  )
}