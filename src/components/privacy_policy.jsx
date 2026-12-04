
import React from "react";
import { Link } from "react-router-dom";

export default function PrivacyPolicyPage() {
  return (
    <div className="bg-[#e6edf7] min-h-screen pt-5 md:pt-7 pb-8">
      <div className="max-w-4xl mx-auto px-4">
        <div className="bg-white/80 rounded-2xl border border-[#c5cae9] p-5 md:p-8 shadow-sm">

          {/* Header */}
          <header className="text-center mb-6">

            <p className="text-[10px] md:text-xs uppercase tracking-[0.25em] font-medium text-[#6b7db3] mb-2">
              ✦ Your privacy matters ✦
            </p>

            <h1 className="font-serif text-[28px] md:text-[42px] font-bold leading-tight text-[#3d3d6b]">
              Privacy Policy
            </h1>

            <div
              className="flex items-center justify-center gap-3 my-3"
              aria-hidden="true"
            >
              <span className="w-16 md:w-24 h-px bg-[#b66b6b]/50" />
              <span className="text-[#b66b6b] text-sm">✦</span>
              <span className="w-16 md:w-24 h-px bg-[#b66b6b]/50" />
            </div>

            <p className="text-xs text-[#596995]">
              Effective date: May 24, 2025
            </p>

          </header>

          {/* Introduction */}
          <div className="mb-8">
            <p className="text-[#4b4b63] leading-relaxed">
              Swift Lore (swift-lore.com) ("we", "us", or "our") is
              committed to protecting your privacy. This Privacy Policy
              outlines the types of personal information we collect,
              how we use and safeguard that information, and your rights
              regarding your data.
            </p>
          </div>

          {/* Section 1 */}
          <section className="mb-8">
            <h2 className="text-xl md:text-2xl font-serif font-semibold text-[#3d3d6b] mb-4">
              1. Information We Collect
            </h2>

            <p className="text-[#4b4b63] leading-relaxed mb-4">
              We may collect the following types of personal information:
            </p>

            <div className="space-y-3 mb-4">

              {/* Identifiers */}
              <div className="bg-[#eef0fb] rounded-lg p-4">
                <h3 className="font-semibold text-[#3d3d6b] mb-2">
                  Identifiers
                </h3>
                <p className="text-[#4b4b63] text-sm mb-3">
                  Personal information that can identify you directly
                  or indirectly.
                </p>
                <div className="flex flex-wrap gap-2">
                  {[
                    "Name",
                    "Email address",
                    "IP address",
                    "Browser type",
                    "Operating system",
                  ].map((item) => (
                    <span
                      key={item}
                      className="bg-[#dce2f4] text-[#3d3d6b] text-xs px-2.5 py-1 rounded-full"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>

              {/* Usage Data */}
              <div className="bg-[#eef0fb] rounded-lg p-4">
                <h3 className="font-semibold text-[#3d3d6b] mb-2">
                  Usage Data
                </h3>
                <p className="text-[#4b4b63] text-sm mb-3">
                  Information about how you interact with our website
                  and services.
                </p>
                <div className="flex flex-wrap gap-2">
                  {[
                    "Pages visited",
                    "Time on site",
                    "Referring/exit pages",
                    "Clicks",
                    "Scroll depth",
                  ].map((item) => (
                    <span
                      key={item}
                      className="bg-[#dce2f4] text-[#3d3d6b] text-xs px-2.5 py-1 rounded-full"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>

              {/* Device Data */}
              <div className="bg-[#eef0fb] rounded-lg p-4">
                <h3 className="font-semibold text-[#3d3d6b] mb-2">
                  Device Data
                </h3>
                <p className="text-[#4b4b63] text-sm mb-3">
                  Technical information about the device you use
                  to access our website.
                </p>
                <div className="flex flex-wrap gap-2">
                  {[
                    "Device type",
                    "Operating system",
                    "Screen resolution",
                    "Geographic region",
                  ].map((item) => (
                    <span
                      key={item}
                      className="bg-[#dce2f4] text-[#3d3d6b] text-xs px-2.5 py-1 rounded-full"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>

              {/* Submission Data */}
              <div className="bg-[#eef0fb] rounded-lg p-4">
                <h3 className="font-semibold text-[#3d3d6b] mb-2">
                  Submission Data
                </h3>
                <p className="text-[#4b4b63] text-sm mb-3">
                  Information you voluntarily provide through forms
                  or interactions.
                </p>
                <div className="flex flex-wrap gap-2">
                  {[
                    "Form submissions",
                    "Suggestions",
                    "Contact inquiries",
                  ].map((item) => (
                    <span
                      key={item}
                      className="bg-[#dce2f4] text-[#3d3d6b] text-xs px-2.5 py-1 rounded-full"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>

            </div>

            <p className="text-[#4b4b63] leading-relaxed">
              We collect this information through form submissions,
              analytics tools (e.g., Google Analytics, Plausible),
              cookies and similar technologies, and embedded content
              (e.g., Instagram and X/Twitter).
            </p>
          </section>

          {/* Section 2 */}
          <section className="mb-8">
            <h2 className="text-xl md:text-2xl font-serif font-semibold text-[#3d3d6b] mb-4">
              2. How We Use Your Information
            </h2>

            <p className="text-[#4b4b63] leading-relaxed mb-4">
              We use your data to:
            </p>

            <ul className="list-disc pl-5 text-[#4b4b63] mb-4 space-y-1.5 marker:text-[#b66b6b]">
              <li>Analyze website usage and performance</li>
              <li>Respond to inquiries or submissions</li>
              <li>Deliver and improve content and user experience</li>
              <li>Comply with legal obligations</li>
              <li>Display ads (non-personalized unless you consent otherwise)</li>
            </ul>

            <div className="bg-[#f8f4fa] border border-[#c5cae9] rounded-lg p-4">
              <p className="text-[#3d3d6b] text-sm leading-relaxed">
                We only process your data when we have a{" "}
                <strong>lawful basis</strong> to do so, such as your
                consent, our legitimate interests, or a legal obligation.
              </p>
            </div>
          </section>

          {/* Section 3 */}
          <section className="mb-8">
            <h2 className="text-xl md:text-2xl font-serif font-semibold text-[#3d3d6b] mb-4">
              3. Cookies and Tracking Technologies
            </h2>

            <p className="text-[#4b4b63] leading-relaxed mb-4">
              We use cookies to:
            </p>

            <ul className="list-disc pl-5 text-[#4b4b63] mb-4 space-y-1.5 marker:text-[#b66b6b]">
              <li>Store user preferences</li>
              <li>Analyze traffic patterns</li>
              <li>Serve contextual or personalized advertisements</li>
            </ul>

            <p className="text-[#4b4b63] leading-relaxed mb-4">
              You can manage your cookie preferences via our cookie
              consent banner. Non-essential cookies are only set with
              your prior consent (required in the EU and other regions).
              You can change or withdraw your consent at any time by
              clicking "Cookie Settings" in the site footer.
            </p>

            <div className="bg-[#eef0fb] rounded-lg p-4 text-center">
              <p className="text-[#3d3d6b] text-sm">
                For more information, refer to our{" "}
                <Link
                  to="/cookie-policy"
                  className="underline font-semibold hover:text-[#8e3e3e]"
                >
                  Cookie Policy
                </Link>.
              </p>
            </div>

            {/* Google AdSense Disclosure */}
            <div className="bg-[#f8f4fa] border border-[#c5cae9] rounded-xl p-4 md:p-5 mt-4">

              <h3 className="font-semibold text-[#3d3d6b] mb-3">
                Google AdSense &amp; Advertising Partners
              </h3>

              <p className="text-[#4b4b63] text-sm leading-relaxed mb-3">
                Third-party vendors, including Google, use cookies to
                serve ads based on a user's previous visits to this
                and other websites. Google and its advertising partners
                may use cookies, web beacons, or similar technologies
                to serve ads based on your prior visits to this or
                other sites.
              </p>

              <p className="text-[#4b4b63] text-sm leading-relaxed mb-3">
                Google's use of advertising cookies enables it and its
                partners to deliver personalized or non-personalized
                ads depending on your preferences and consent.
              </p>

              <p className="text-[#4b4b63] text-sm leading-relaxed mb-3">
                You can opt out of personalized advertising by visiting{" "}
                <a
                  href="https://www.google.com/settings/ads"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#3d3d6b] underline font-medium hover:text-[#8e3e3e]"
                >
                  Google's Ads Settings
                </a>.
              </p>

              <p className="text-[#4b4b63] text-sm leading-relaxed">
                Learn more about{" "}
                <a
                  href="https://policies.google.com/technologies/partner-sites"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#3d3d6b] underline font-medium hover:text-[#8e3e3e]"
                >
                  how Google uses information from sites and apps
                  that use its services
                </a>.
              </p>

            </div>
          </section>

          {/* Section 4 */}
          <section className="mb-8">
            <h2 className="text-xl md:text-2xl font-serif font-semibold text-[#3d3d6b] mb-4">
              4. Sharing of Information
            </h2>

            <p className="text-[#4b4b63] leading-relaxed mb-4">
              We may share your data with:
            </p>

            <ul className="list-disc pl-5 text-[#4b4b63] mb-4 space-y-1.5 marker:text-[#b66b6b]">
              <li>Analytics providers (e.g., Google, Plausible)</li>
              <li>Advertising networks (e.g., Google AdSense)</li>
              <li>Service providers (e.g., form handling, hosting platforms)</li>
            </ul>

            <div className="bg-[#f8f4fa] border border-[#c5cae9] rounded-lg p-4 mb-4">
              <p className="text-[#3d3d6b] text-sm leading-relaxed">
                We <strong>do not sell</strong> your personal data.
                Please refer to Section 8 for additional information
                about advertising-related data sharing.
              </p>
            </div>

            <p className="text-[#4b4b63] leading-relaxed">
              Where required, we enter into Data Processing Agreements
              (DPAs) with our third-party vendors to ensure GDPR compliance.
            </p>
          </section>

          {/* Section 5 */}
          <section className="mb-8">
            <h2 className="text-xl md:text-2xl font-serif font-semibold text-[#3d3d6b] mb-4">
              5. Data Retention
            </h2>

            <p className="text-[#4b4b63] leading-relaxed">
              We retain your personal data only for as long as necessary
              to fulfill the purposes described in this policy or to
              comply with legal obligations. After that, we either
              securely delete or anonymize the data.
            </p>
          </section>

          {/* Section 6 */}
          <section className="mb-8">
            <h2 className="text-xl md:text-2xl font-serif font-semibold text-[#3d3d6b] mb-4">
              6. International Data Transfers
            </h2>

            <p className="text-[#4b4b63] leading-relaxed">
              Our servers may be located in the United States or other
              countries outside your own. If you are located in the EU
              or UK, we ensure that your data is protected through
              appropriate safeguards, such as Standard Contractual Clauses.
            </p>
          </section>

          {/* Section 7 */}
          <section className="mb-8">
            <h2 className="text-xl md:text-2xl font-serif font-semibold text-[#3d3d6b] mb-4">
              7. Your Rights
            </h2>

            <p className="text-[#4b4b63] leading-relaxed mb-4">
              Depending on your location, you have the right to:
            </p>

            <ul className="list-disc pl-5 text-[#4b4b63] mb-4 space-y-1.5 marker:text-[#b66b6b]">
              <li>Access the personal data we hold about you</li>
              <li>Request correction or deletion of your data</li>
              <li>Object to or restrict processing</li>
              <li>Withdraw consent (where applicable)</li>
              <li>Lodge a complaint with a supervisory authority</li>
            </ul>

            <div className="bg-[#eef0fb] rounded-lg p-4 text-center">
              <p className="text-[#3d3d6b] text-sm leading-relaxed">
                To exercise any of these rights, please contact us at{" "}
                <a
                  href="mailto:info@swift-lore.com"
                  className="underline font-semibold hover:text-[#8e3e3e]"
                >
                  info@swift-lore.com
                </a>.
              </p>
            </div>
          </section>

          {/* Section 8 */}
          <section className="mb-8">
            <h2 className="text-xl md:text-2xl font-serif font-semibold text-[#3d3d6b] mb-4">
              8. Do Not Sell or Share My Information (California Residents)
            </h2>

            <p className="text-[#4b4b63] leading-relaxed mb-4">
              If you are a California resident, you have the right to
              opt out of the sale or sharing of your personal information.
              Although we do not sell your data, we may share certain
              information with ad networks that could be considered
              "sharing" under CPRA.
            </p>

            <p className="text-[#4b4b63] leading-relaxed">
              To opt out, click on the "Do Not Sell or Share My Personal
              Information" link in the footer or email us at{" "}
              <a
                href="mailto:info@swift-lore.com"
                className="underline font-medium text-[#3d3d6b] hover:text-[#8e3e3e]"
              >
                info@swift-lore.com
              </a>.
            </p>
          </section>

          {/* Section 9 */}
          <section className="mb-8">
            <h2 className="text-xl md:text-2xl font-serif font-semibold text-[#3d3d6b] mb-4">
              9. Children's Privacy
            </h2>

            <div className="bg-[#f8f4fa] border border-[#c5cae9] rounded-lg p-4">
              <p className="text-[#4b4b63] leading-relaxed">
                Swift Lore is not intended for children under the age
                of 13 (or 16 in the EU). We do not knowingly collect
                data from children. If you believe we have collected
                such data, please contact us immediately.
              </p>
            </div>
          </section>

          {/* Section 10 */}
          <section className="mb-8">
            <h2 className="text-xl md:text-2xl font-serif font-semibold text-[#3d3d6b] mb-4">
              10. Updates to This Privacy Policy
            </h2>

            <p className="text-[#4b4b63] leading-relaxed">
              We may update this policy periodically. Any changes will
              be posted on this page with a new effective date. We
              encourage you to review this page regularly to stay
              informed about how we protect your data.
            </p>
          </section>

          {/* Section 11 */}
          <section>
            <h2 className="text-xl md:text-2xl font-serif font-semibold text-[#3d3d6b] mb-4">
              11. Contact Us
            </h2>

            <p className="text-[#4b4b63] leading-relaxed mb-4">
              If you have questions or concerns about this policy
              or your data, contact us at:
            </p>

            <div className="bg-[#eef0fb] rounded-lg p-4 text-center">
              <a
                href="mailto:info@swift-lore.com"
                className="text-[#3d3d6b] font-semibold underline hover:text-[#8e3e3e]"
              >
                info@swift-lore.com
              </a>
            </div>
          </section>

        </div>
      </div>
    </div>
  );
}
