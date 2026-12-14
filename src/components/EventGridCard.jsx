import { Link } from "react-router-dom"
import { Calculator, Sparkles } from "lucide-react"
import FormattedText, { stripTextFormatting } from "./FormattedText"
import { splitSearchHighlights } from "../lib/eventCaptions"

// Only detailed CONNECTIONS records earn the sparkle indicator.
export const countConnections = (fields = {}) => new Set([
  ...(Array.isArray(fields.CONNECTIONS) ? fields.CONNECTIONS : []),
  ...(Array.isArray(fields["EVENT CONNECTIONS"]) ? fields["EVENT CONNECTIONS"] : []),
].filter((id) => typeof id === "string" && /^rec[a-zA-Z0-9]{14}$/.test(id))).size;

export function ConnectionIndicator({ post }) {
  if (!post.connectionCount) return null;
  return (
    <Link
      to={`/post_details?id=${post.id}#connecting-the-dots`}
      className="flex items-center gap-1.5 text-[#984a65] text-[11px] font-semibold px-3 py-2 border-t border-[#e3cad4] bg-[#f9edf1] hover:bg-[#f1dce5] transition-colors"
    >
      <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Connecting the dots · {post.connectionCount} {post.connectionCount === 1 ? "connection" : "connections"}</span>
    </Link>
  );
}

export const EventDate = ({ post, className, onDateClick }) => post.exactDate && onDateClick ? (
    <button
      type="button"
      onClick={() => onDateClick(post.exactDate)}
      title="Open Date Calculator"
      aria-label={`Calculate from ${post.date}`}
      className={`${className} inline-flex items-center justify-center gap-1 hover:bg-[#f9edf1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 transition-colors`}
    >
      <Calculator size={12} className="shrink-0" aria-hidden="true" />
      {post.date}
    </button>
  ) : (
    <Link to={`/post_details?id=${post.id}`} className={className}>{post.date}</Link>
  )

export const EVENT_GRID_CLASS = "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 items-start"

function highlightText(text, query) {
  return splitSearchHighlights(text, query).map((part, i) => part.match ? (
    <mark key={i} className="bg-[#f6e2a0] text-inherit rounded-sm">{part.text}</mark>
  ) : <span key={i}>{part.text}</span>)
}

export function SearchFormattedText({ text, query = "" }) {
  return <FormattedText text={text} renderText={query.trim() ? value => highlightText(value, query) : undefined} />
}

export function EventPreview({ preview = [], query = "" }) {
  return preview.map(({ field, label, text }, index) => (
    <span key={field}>
      {index > 0 && "\n\n"}
      {label ? <><strong>{label}: </strong>{query.trim() ? highlightText(text, query) : text}</> : <SearchFormattedText text={text} query={query} />}
    </span>
  ))
}

export default function EventGridCard({ post, onDateClick, onTagClick, query = "" }) {
  const eventUrl = `/post_details?id=${post.id}`
  return (
    <article className="bg-[#fdf7f7] rounded-[13px] overflow-hidden border-[5px] border-[#f8d7da] ring-1 ring-[#e8c5c8] shadow-md flex flex-col hover:shadow-lg transition-shadow duration-200 h-full min-w-0">
      <div className="pt-1 flex flex-col">
        <EventDate post={post} onDateClick={onDateClick} className="self-center mt-1 mb-1 bg-white border border-[#b66b6b] text-[#8e3e3e] text-xs font-semibold px-3 py-1 rounded-full shadow-sm max-w-[92%] text-center" />
      </div>
      <Link to={eventUrl} className="relative flex flex-col cursor-pointer">
        <div className="px-3 pt-1 pb-2">
          <h3 className="text-[#8e3e3e] font-bold text-sm text-center line-clamp-2">
            <SearchFormattedText text={post.title} query={query} />
          </h3>
        </div>
        {post.image && (
          <div className="w-[90%] aspect-[4/3] mx-auto mb-2 rounded-[3%] overflow-hidden flex items-center justify-center">
            <img src={post.image} alt={stripTextFormatting(post.title)} className="w-full h-full object-cover object-[center_30%]" />
          </div>
        )}
      </Link>
      <div className="flex flex-col flex-grow border-t border-[#f0d0d3]">
        <Link to={eventUrl} aria-label={`Read event: ${stripTextFormatting(post.title)}`} className="block flex-grow px-3 pt-2 cursor-pointer">
          {post.preview?.length > 0 && (
            <div className="text-[#4b4b63] text-xs mb-2 line-clamp-4 whitespace-pre-line break-words [overflow-wrap:anywhere]">
              <EventPreview preview={post.preview} query={query} />
            </div>
          )}
        </Link>
        <div className="px-3 pb-3 mt-auto">
          <div className="flex flex-wrap gap-2">
            {post.keywords?.map((keyword, index) => (
              <button type="button" key={index} className="bg-[#8a9ac7] text-white text-[10px] px-1.5 py-0.5 rounded-full whitespace-nowrap cursor-pointer hover:bg-[#6b7db3] transition-colors max-w-full truncate" onClick={(e) => onTagClick(e, keyword)}>
                {keyword}
              </button>
            ))}
          </div>
        </div>
      </div>
      <ConnectionIndicator post={post} />
    </article>
  )
}
