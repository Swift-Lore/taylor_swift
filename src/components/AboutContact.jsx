export default function AboutContact() {
  return (
    <div className="min-h-screen bg-[#e8ecf7] pt-5 md:pt-7 pb-8 px-4">

      {/* Page Introduction */}
      <header className="text-center mb-6">

        <p className="text-[10px] md:text-xs uppercase tracking-[0.25em] font-medium text-[#6b7db3] mb-2">
          ✦ Behind the archive ✦
        </p>

        <h1 className="font-serif text-[28px] md:text-[42px] font-bold leading-tight text-[#3d3d6b]">
          About Swift Lore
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
          An independent, fan-created archive dedicated to documenting
          and preserving Taylor Swift’s history, one moment at a time.
        </p>

      </header>

      {/* Main Content */}
      <div className="max-w-3xl mx-auto bg-white/80 border border-[#c5cae9] rounded-2xl shadow-sm p-5 md:p-8">

        {/* About */}
        <section className="pb-6 border-b border-[#e3d5dd]">

          <h2 className="text-xl md:text-2xl font-serif font-semibold text-[#3d3d6b] mb-3">
            About the Archive
          </h2>

          <p className="text-[#4b4b63] text-sm md:text-base leading-relaxed mb-4">
            <strong>Swift Lore</strong> is an independent, fan-created
            research archive documenting Taylor Swift’s career and
            history, from her earliest performances in the early
            2000s to the present day.
          </p>

          <p className="text-[#4b4b63] text-sm md:text-base leading-relaxed mb-4">
            The archive brings together thousands of events in a
            structured, searchable and interactive timeline, including:
          </p>

          <ul className="list-disc pl-5 text-[#4b4b63] text-sm md:text-base leading-relaxed space-y-1.5 mb-4 marker:text-[#b66b6b]">
            <li>Career milestones and music releases</li>
            <li>Songwriting and recording history</li>
            <li>Concerts, tours and award show appearances</li>
            <li>Interviews, photoshoots and public appearances</li>
            <li>Easter eggs, connections and fan discoveries</li>
            <li>Historical context, original sources and references</li>
          </ul>

          <p className="text-[#4b4b63] text-sm md:text-base leading-relaxed">
            Swift Lore is continuously researched, updated and
            maintained as a passion project by a dedicated fan,
            with the goal of making Taylor’s history accessible,
            discoverable and easy to explore.
          </p>

        </section>

        {/* Research and Accuracy */}
        <section className="py-6 border-b border-[#e3d5dd]">

          <h2 className="text-xl md:text-2xl font-serif font-semibold text-[#3d3d6b] mb-3">
            Research &amp; Accuracy
          </h2>

          <p className="text-[#4b4b63] text-sm md:text-base leading-relaxed mb-4">
            Events are researched using publicly available sources,
            including contemporary news coverage, interviews, social
            media posts, official records and archived materials.
            Whenever possible, dates and details are cross-referenced
            against multiple sources.
          </p>

          <p className="text-[#4b4b63] text-sm md:text-base leading-relaxed mb-4">
            Not every historical event has a documented exact date.
            When a date cannot be established with confidence,
            an approximate date or date range is displayed instead.
          </p>

          <div className="bg-[#eef0fb] border border-[#c5cae9] rounded-xl p-4 mb-4 space-y-3">

            <div>
              <h3 className="text-sm font-semibold text-[#3d3d6b] mb-1">
                On This Day
              </h3>
              <p className="text-[#596995] text-sm leading-relaxed">
                Events associated with a specific calendar date
                across Taylor’s history.
              </p>
            </div>

            <div className="border-t border-[#c5cae9] pt-3">
              <h3 className="text-sm font-semibold text-[#3d3d6b] mb-1">
                Around This Time
              </h3>
              <p className="text-[#596995] text-sm leading-relaxed">
                Events whose exact dates remain unknown but can be
                placed within an approximate historical period.
              </p>
            </div>

          </div>

          <p className="text-[#4b4b63] text-sm md:text-base leading-relaxed">
            Research is ongoing, and entries may be revised as new
            information becomes available. Although every effort is
            made to ensure accuracy, occasional errors or omissions
            may occur. Corrections and additional sources are always
            welcome.
          </p>

        </section>

        {/* Disclaimer */}
        <section className="py-6 border-b border-[#e3d5dd]">

          <h2 className="text-xl md:text-2xl font-serif font-semibold text-[#3d3d6b] mb-3">
            Non-Affiliation &amp; Copyright
          </h2>

          <p className="text-[#4b4b63] text-sm md:text-base leading-relaxed mb-4">
            Swift Lore is an independent, unofficial fan-run project.
            It is not affiliated with, endorsed by, or sponsored by
            Taylor Swift, Taylor Nation, TAS Rights Management,
            Republic Records, Big Machine Records, or any official
            representatives.
          </p>

          <p className="text-[#4b4b63] text-sm md:text-base leading-relaxed mb-4">
            Third-party photographs, videos, music, trademarks and
            other copyrighted materials belong to their respective
            rights holders. Swift Lore does not claim ownership of
            third-party content.
          </p>

          <p className="text-[#4b4b63] text-sm md:text-base leading-relaxed">
            Materials are referenced or embedded for purposes of
            research, historical documentation, commentary and
            education. Rights holders with questions or concerns
            are encouraged to contact Swift Lore directly.
          </p>

        </section>

        {/* Contact */}
        <section className="pt-6">

          <h2 className="text-xl md:text-2xl font-serif font-semibold text-[#3d3d6b] mb-3">
            Get in Touch
          </h2>

          <p className="text-[#4b4b63] text-sm md:text-base leading-relaxed mb-4">
            Have a correction, a missing event, an original source,
            or an interesting piece of Swift history to share?
            I’d love to hear from you.
          </p>

          <a
            href="mailto:info@swift-lore.com"
            className="flex flex-col items-center gap-1 bg-[#f8eaf0] border border-[#e6d2e1] rounded-xl p-4 mb-4 text-[#8e3e3e] hover:bg-[#f6e0e9] transition-colors"
          >
            <span className="text-xl" aria-hidden="true">✉</span>
            <span className="text-sm font-semibold">
              info@swift-lore.com
            </span>
          </a>

          <p className="text-[#4b4b63] text-sm md:text-base leading-relaxed mb-3">
            For corrections, submissions, general questions,
            collaborations, press inquiries or copyright concerns,
            please use the email address above.
          </p>

          <p className="text-[#4b4b63] text-sm md:text-base leading-relaxed">
            You can also submit corrections, new events or suggestions
            using the Submit a Suggestion form linked at the bottom
            of the website.
          </p>

        </section>

      </div>

      {/* Page Footer */}
      <div className="text-center mt-6 text-xs text-[#6b7db3] space-y-1">
        <p>Swift Lore © {new Date().getFullYear()}</p>
        <p>No era left behind. ✦</p>
      </div>

    </div>
  );
}