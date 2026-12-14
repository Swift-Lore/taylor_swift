"use client"

import { useEffect, useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import axios from "axios"
import { Button } from "./ui/Button"
import EventGridCard, { EVENT_GRID_CLASS, countConnections } from "./EventGridCard";
import DateCalculatorModal from "./DateCalculatorModal";
import { normalizeCalculatorDate } from "../lib/dateDifference";
import { buildEventSearchFormula, getEventPreview } from "../lib/eventCaptions";

// Helper: format Airtable date in UTC so it doesn't shift a day
const formatAirtableDate = (isoDate) => {
  if (!isoDate) return "No date"

  try {
    const d = new Date(isoDate)
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "2-digit",
      year: "numeric",
      timeZone: "UTC", // <<< key line
    })
  } catch {
    return "No date"
  }
}

export default function SearchResults() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const query = searchParams.get('q') || ''
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [dateCalcStart, setDateCalcStart] = useState("")

  const handleTagClick = (e, keyword) => {
    e.stopPropagation();
    navigate(`/posts?keyword=${encodeURIComponent(keyword)}`);
  };

  // Fetch search results from Airtable
  useEffect(() => {
    const fetchSearchResults = async () => {
      if (!query.trim()) {
        setResults([])
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        setError(null)

        const filterFormula = buildEventSearchFormula(query)

        const response = await axios.get(
          "/api/airtable?table=events",
          {

            params: {
              maxRecords: 100,
              filterByFormula: filterFormula,
              sort: [{ field: "DATE", direction: "desc" }],
            },
          }
        )

        setResults(response.data.records || [])
      } catch (error) {
        console.error("Error fetching search results:", error)
        setError("Failed to fetch search results. Please try again.")
      } finally {
        setLoading(false)
      }
    }

    fetchSearchResults()
  }, [query])

  const clearSearch = () => {
    navigate('/')
  }

  if (loading) {
    return (
      <section className="w-full bg-[#e8ecf7] py-8 px-4 md:px-12 min-h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#8a9ad4] mx-auto mb-4"></div>
          <p className="text-[#8e3e3e] text-lg">Searching the Swift Lore...</p>
        </div>
      </section>
    )
  }

  return (
    <section className="w-full bg-[#e8ecf7] py-4 md:py-8 px-2 md:px-12 min-h-[60vh]">
      <div className="container mx-auto">
        {/* Search Results Header */}
        <div className="text-center mb-6 md:mb-8">
          <div className="relative w-full mb-4 px-2 md:px-6">
            <div className="relative w-full px-4 py-6 bg-[#e8eef9] rounded-lg">
              <div className="max-w-4xl mx-auto text-center">
                <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-6xl font-serif text-[#8e3e3e]">
                  <span className="block">SEARCH RESULTS</span>
                  <span className="text-sm sm:text-lg md:text-2xl lg:text-3xl block mt-2">
                    for "{query}"
                  </span>
                </h2>
              </div>

              {/* Decorative Stars */}
              <div className="absolute left-4 md:left-8 top-1/2 transform -translate-y-1/2">
                <img
                  src="/images/star.png"
                  alt="Star"
                  className="w-[40px] h-[40px] md:w-[80px] md:h-[80px] lg:w-[120px] lg:h-[120px]"
                />
              </div>
              <div className="absolute right-4 md:right-8 top-1/2 transform -translate-y-1/2">
                <img
                  src="/images/star.png"
                  alt="Star"
                  className="w-[40px] h-[40px] md:w-[80px] md:h-[80px] lg:w-[120px] lg:h-[120px]"
                />
              </div>
            </div>
          </div>

          {/* Results count and clear button */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-6">
            <p className="text-[#8e3e3e] text-lg font-medium">
              {results.length} result{results.length !== 1 ? 's' : ''} found
            </p>
            <Button
              variant="outline"
              className="rounded-full px-6 py-2 text-sm border-[#8e3e3e] text-[#8e3e3e] hover:bg-[#8e3e3e] hover:text-white"
              onClick={clearSearch}
            >
              Back to Timeline
            </Button>
          </div>
        </div>

        {/* Error State */}
        {error && (
          <div className="text-center py-8">
            <p className="text-red-600 text-lg mb-4">{error}</p>
            <Button
              variant="secondary"
              className="rounded-full px-6 py-2"
              onClick={() => window.location.reload()}
            >
              Try Again
            </Button>
          </div>
        )}

        {/* No Results State */}
        {!loading && !error && results.length === 0 && query.trim() && (
          <div className="text-center py-12">
            <div className="mb-6">
              <img
                src="/images/star.png"
                alt="No results"
                className="w-16 h-16 mx-auto opacity-50 mb-4"
              />
              <h3 className="text-2xl font-serif text-[#8e3e3e] mb-2">No Results Found</h3>
              <p className="text-[#8a9ad4] text-lg">
                No events match your search for "{query}"
              </p>
            </div>
            <Button
              variant="secondary"
              className="rounded-full px-8 py-3"
              onClick={clearSearch}
            >
              Back to Timeline
            </Button>
          </div>
        )}

        {/* Search Results Grid */}
        {results.length > 0 && (
          <div className={`${EVENT_GRID_CLASS} mb-10`}>
            {results.map((record) => {
              const fields = record.fields || {}
              const post = {
                id: record.id,
                title: fields.EVENT || "Untitled Event",
                date: fields["Display Date"]?.trim() || formatAirtableDate(fields.DATE),
                exactDate: fields["Display Date"]?.trim() ? "" : normalizeCalculatorDate(fields.DATE),
                image: fields.IMAGE?.[0]?.url || null,
                keywords: fields.KEYWORDS || [],
                preview: getEventPreview(fields, query),
                connectionCount: countConnections(fields),
              }
              return <EventGridCard key={post.id} post={post} onDateClick={setDateCalcStart} onTagClick={handleTagClick} query={query} />
            })}
          </div>
        )}

        {/* Load More Button */}
        {results.length >= 50 && (
          <div className="text-center">
            <p className="text-[#8a9ad4] text-sm mb-4">
              Showing first 100 results. Refine your search for more specific results.
            </p>
          </div>
        )}
      </div>
      {dateCalcStart && <DateCalculatorModal initialStartDate={dateCalcStart} onClose={() => setDateCalcStart("")} />}
    </section>
  )
}