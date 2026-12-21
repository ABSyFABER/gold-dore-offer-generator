"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Globe, Search, X } from "lucide-react";
import {
  filterCountries,
  getCountryFlag,
  resolveCountry,
} from "@/lib/countries";

interface CountrySelectProps {
  id: string;
  value: string;
  onChange: (countryName: string) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}

export function CountrySelect({
  id,
  value,
  onChange,
  placeholder = "Select your country...",
  required = false,
  disabled = false,
  className = "",
}: CountrySelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const resolvedSelected = useMemo(() => resolveCountry(value), [value]);
  const filtered = useMemo(() => filterCountries(query), [query]);

  useEffect(() => {
    if (!open) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [open]);

  useEffect(() => {
    if (open) {
      setHighlightedIndex(0);
      requestAnimationFrame(() => {
        searchInputRef.current?.focus();
      });
    } else {
      setQuery("");
    }
  }, [open]);

  useEffect(() => {
    setHighlightedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open || !listRef.current) return;
    const activeEl = listRef.current.querySelector<HTMLElement>(
      `[data-country-index="${highlightedIndex}"]`
    );
    activeEl?.scrollIntoView({ block: "nearest" });
  }, [highlightedIndex, open]);

  const selectCountry = (countryName: string) => {
    onChange(countryName);
    setOpen(false);
    setQuery("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open) {
      if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (!disabled) setOpen(true);
      }
      return;
    }

    if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        filtered.length === 0 ? 0 : (prev + 1) % filtered.length
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        filtered.length === 0
          ? 0
          : (prev - 1 + filtered.length) % filtered.length
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = filtered[highlightedIndex];
      if (target) {
        selectCountry(target.name);
      }
    }
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={`${id}-listbox`}
        aria-required={required}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
        className="faber-input flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-sm disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span className="flex min-w-0 items-center gap-2 truncate">
          {resolvedSelected ? (
            <>
              <span aria-hidden="true" className="shrink-0 text-base leading-none">
                {getCountryFlag(resolvedSelected.code)}
              </span>
              <span className="truncate text-[#F5EDD8]">
                {resolvedSelected.name}
              </span>
            </>
          ) : value.trim() ? (
            <>
              <Globe className="h-4 w-4 shrink-0 text-[#C5A059]" />
              <span className="truncate text-[#F5EDD8]">{value}</span>
            </>
          ) : (
            <>
              <Globe className="h-4 w-4 shrink-0 text-[#C5A059]/65" />
              <span className="truncate text-[#F5EDD8]/45">{placeholder}</span>
            </>
          )}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#C5A059] transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1.5 overflow-hidden rounded-xl border border-[#C5A059]/50 bg-[#081326] shadow-2xl">
          <div className="border-b border-[#C5A059]/25 p-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#C5A059]/75" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Search country (e.g., UAE, Switzerland, Senegal)..."
                aria-label="Search country"
                className="w-full rounded-lg border border-[#C5A059]/30 bg-[#0A192F] py-2 pl-8 pr-8 text-xs text-[#F5EDD8] placeholder:text-[#F5EDD8]/40 focus:border-[#D4AF37] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#F5EDD8]/55 hover:text-[#E6C888]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div
            ref={listRef}
            id={`${id}-listbox`}
            role="listbox"
            className="max-h-60 overflow-y-auto py-1"
          >
            {filtered.length === 0 ? (
              <div className="px-3.5 py-4 text-center text-xs text-[#F5EDD8]/55">
                No matching countries found.
              </div>
            ) : (
              filtered.map((country, idx) => {
                const isSelected = resolvedSelected?.code === country.code;
                const isHighlighted = idx === highlightedIndex;
                return (
                  <button
                    key={country.code}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    data-country-index={idx}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    onClick={() => selectCountry(country.name)}
                    className={`flex w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-xs transition-colors ${
                      isSelected
                        ? "bg-[#C5A059]/20 text-[#FFF7E4]"
                        : isHighlighted
                          ? "bg-[#0F2342] text-[#F5EDD8]"
                          : "text-[#F5EDD8]/85 hover:bg-[#0F2342]"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className="shrink-0 text-sm leading-none"
                      >
                        {getCountryFlag(country.code)}
                      </span>
                      <span className="truncate font-medium">
                        {country.name}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      <span className="text-[10px] text-[#E6C888]/60">
                        {country.region}
                      </span>
                      {isSelected && (
                        <Check className="h-3.5 w-3.5 text-[#D4AF37]" />
                      )}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
