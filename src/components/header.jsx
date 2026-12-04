"use client";

import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  Menu,
  X,
  Search,
  CalendarDays,
  History,
  Music2,
  Heart,
  Info,
} from "lucide-react";

const NAV_ITEMS = [
  { label: "On This Day", path: "/", icon: CalendarDays },
  { label: "Full Timeline", path: "/posts", icon: History },
  { label: "Eras Tour Shows", path: "/eras-tour-shows", icon: Music2 },
  { label: "T&T's Wedding", path: "/wedding", icon: Heart },
  { label: "About & Contact", path: "/about", icon: Info },
];

export default function Header() {
  const navigate = useNavigate();
  const location = useLocation();
  const menuRef = useRef(null);
const closeButtonRef = useRef(null);

  const urlQuery =
    new URLSearchParams(location.search).get("q") || "";

  const [searchQuery, setSearchQuery] = useState(urlQuery);

  useEffect(() => {
    setSearchQuery(urlQuery);
  }, [urlQuery, location.pathname]);

  useEffect(() => {
    menuRef.current?.close();
  }, [location.pathname, location.search]);

  const handleSearch = (e) => {
    e.preventDefault();

    const query = searchQuery.trim();

    if (!query) return;

    navigate(`/?q=${encodeURIComponent(query)}`);
  };

  const isActive = (path) => {
    if (path === "/") {
      return (
        (location.pathname === "/" ||
          location.pathname === "/timeline") &&
        !urlQuery
      );
    }

    return location.pathname === path;
  };

  const openMenu = () => {
  menuRef.current?.showModal();
  closeButtonRef.current?.focus();
};

  const closeMenu = () => {
    menuRef.current?.close();
  };

  return (
    <header className="relative w-full bg-gradient-to-b from-[#9fa8f5] via-[#b6c1e3] to-[#e6edf7] shadow-sm">

      {/* Main header */}
      <div className="max-w-6xl mx-auto px-3 md:px-6 py-2">

        <div className="grid grid-cols-[44px_minmax(0,1fr)_44px] md:grid-cols-[auto_minmax(0,1fr)] items-center gap-2 md:gap-6">

          {/* Mobile menu button */}
          <button
            type="button"
            onClick={openMenu}
            aria-label="Open navigation menu"
            aria-haspopup="dialog"
            className="md:hidden w-11 h-11 flex items-center justify-center rounded-full text-[#3d3d6b] hover:bg-white/50 transition-colors"
          >
            <Menu size={24} />
          </button>

          {/* Swift Lore logo */}
          <Link
            to="/"
            className="flex justify-center md:justify-start"
            aria-label="Swift Lore home"
          >
            <img
              src="/images/swift_lore.png"
              alt="Swift Lore"
              className="w-auto max-w-full h-[60px] md:h-[85px] object-contain" style={{ filter: "drop-shadow(0 2px 4px rgba(61, 61, 107, 0.45))" }}
            />
          </Link>

          {/* Keeps mobile logo centered */}
          <div className="md:hidden" />

          {/* Global search */}
          <form
            onSubmit={handleSearch}
            role="search"
            className="relative col-span-3 md:col-span-1 w-full md:max-w-sm md:justify-self-end"
          >
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6b7db3]"
              aria-hidden="true"
            />

            <input
              type="search"
              aria-label="Search the Swift Lore archive"
              placeholder="Search the archive..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-full bg-white/90 border border-white/70 py-2 pl-10 pr-20 text-sm text-[#3d3d6b] shadow-sm focus:outline-none focus:ring-2 focus:ring-[#b66b6b]"
            />

            <button
              type="submit"
              className="absolute right-1 top-1/2 -translate-y-1/2 rounded-full bg-[#b66b6b] text-white px-3 py-1 text-xs font-medium hover:bg-[#a55e5e] transition-colors"
            >
              Search
            </button>
          </form>

        </div>

        {/* Desktop navigation */}
        <nav
          aria-label="Main navigation"
          className="hidden md:flex items-center justify-center flex-wrap gap-2 lg:gap-6 mt-2 px-3 py-1.5 rounded-xl bg-[#eef0fb]/90 border border-[#c5cae9] shadow-sm"
        >
          {NAV_ITEMS.map(({ label, path, icon: Icon }) => (
            <Link
              key={path}
              to={path}
              aria-current={isActive(path) ? "page" : undefined}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                isActive(path)
                  ? "bg-[#f8d7da] text-[#8e3e3e] shadow-sm font-semibold"
                  : "text-[#3d3d6b] hover:bg-white/70"
              }`}
            >
              <Icon size={14} />
              {label}
            </Link>
          ))}
        </nav>

      </div>

      {/* Mobile slide-out navigation */}
      <dialog
        ref={menuRef}
        aria-labelledby="mobile-menu-heading"
        onClick={(e) => {
          if (e.target === e.currentTarget) closeMenu();
        }}
        className="fixed inset-y-0 left-0 right-auto m-0 h-full max-h-none w-[85vw] max-w-[320px] p-0 bg-[#f6f3fb] shadow-2xl backdrop:bg-[#3d3d6b]/40"
      >
        <div className="flex flex-col min-h-full p-4">

          {/* Drawer header */}
          <div className="flex items-center justify-between mb-6">

            <Link
  to="/"
  onClick={closeMenu}
  className="rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9fa8f5]"
>
  <img
    src="/images/swift_lore.png"
    alt="Swift Lore home"
    className="w-[160px] h-auto object-contain"
    style={{
      filter: "saturate(1.5) contrast(1.15) brightness(0.95) drop-shadow(0 1px 2px rgba(61, 61, 107, 0.25))",
    }}
  />
</Link>

            <button
  ref={closeButtonRef}
  type="button"
  onClick={closeMenu}
  aria-label="Close navigation menu"
  className="w-10 h-10 rounded-full flex items-center justify-center text-[#3d3d6b] hover:bg-[#e6eaf7] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9fa8f5]"
>
              <X size={22} />
            </button>

          </div>

          <h2
            id="mobile-menu-heading"
            className="text-xs uppercase tracking-widest text-[#6b7db3] px-3 mb-3"
          >
            Explore Swift Lore
          </h2>

          <nav
            aria-label="Mobile navigation"
            className="flex flex-col gap-1"
          >
            {NAV_ITEMS.map(({ label, path, icon: Icon }) => (
              <Link
                key={path}
                to={path}
                onClick={closeMenu}
                aria-current={isActive(path) ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors ${
                  isActive(path)
                    ? "bg-[#f9e4ec] text-[#8e3e3e]"
                    : "text-[#3d3d6b] hover:bg-[#e6eaf7]"
                }`}
              >
                <Icon size={19} />
                {label}
              </Link>
            ))}
          </nav>

          <div className="mt-auto pt-8 text-center text-xs text-[#6b7db3]">
            No era left behind. ✦
          </div>

        </div>
      </dialog>

    </header>
  );
}