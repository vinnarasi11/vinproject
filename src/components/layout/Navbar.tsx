"use client";

import { useState } from "react";
import Link from "next/link";

import {
  Mail,
  Menu,
  X,
  LogIn,
} from "lucide-react";

const navigation = [
  { label: "Home", href: "/" },
  { label: "Templates", href: "/templates" },
  { label: "How It Works", href: "/#how-it-works" },
  { label: "About", href: "/#about" },
  { label: "Contact", href: "/#contact" },
];

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] =
    useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-violet-100 bg-white/95 backdrop-blur-md">

      <div className="section-container flex min-h-20 items-center justify-between gap-5">

        {/* Logo */}

        <Link
          href="/"
          className="flex shrink-0 items-center gap-3"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-100">
            <Mail
              className="text-primary-dark"
              size={23}
            />
          </div>

          <div>
            <span className="font-serif text-2xl font-semibold italic tracking-tight text-violet-950">
              Invite Studio
            </span>

            <p className="text-[10px] tracking-wider text-gray-500">
              CELEBRATE BEAUTIFULLY
            </p>
          </div>
        </Link>

        {/* Desktop Navigation */}

        <nav className="hidden items-center gap-6 xl:flex">
          {navigation.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="whitespace-nowrap font-display text-base font-medium text-gray-600 transition-colors hover:text-violet-700"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Desktop Login Buttons */}

        <div className="hidden shrink-0 items-center gap-3 xl:flex">

          <Link
            href="/login"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-violet-700"
          >
            <LogIn size={17} />
            Sign in to get started
          </Link>

        </div>

        {/* Mobile Menu Button */}

        <button
          type="button"
          aria-label={
            mobileMenuOpen
              ? "Close navigation"
              : "Open navigation"
          }
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-navigation"
          onClick={() =>
            setMobileMenuOpen((previous) => !previous)
          }
          className="rounded-xl p-2 text-violet-900 hover:bg-violet-50 xl:hidden"
        >
          {mobileMenuOpen ? (
            <X size={26} />
          ) : (
            <Menu size={26} />
          )}
        </button>

      </div>

      {/* Mobile Navigation */}

      {mobileMenuOpen && (
        <nav
          id="mobile-navigation"
          className="border-t border-violet-100 bg-white px-5 py-5 xl:hidden"
        >
          <div className="flex flex-col gap-2">

            {navigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() =>
                  setMobileMenuOpen(false)
                }
                className="rounded-xl px-4 py-3 font-display text-base font-medium text-gray-700 hover:bg-violet-50 hover:text-violet-700"
              >
                {item.label}
              </Link>
            ))}

            <div className="my-2 border-t border-gray-100" />

            <Link
              href="/login"
              onClick={() =>
                setMobileMenuOpen(false)
              }
              className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white hover:bg-violet-700"
            >
              <LogIn size={18} />
              Sign in to get started
            </Link>

          </div>
        </nav>
      )}

    </header>
  );
}
