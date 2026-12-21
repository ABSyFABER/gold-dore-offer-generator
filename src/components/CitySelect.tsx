"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Building2, Check, ChevronDown, MapPin, X } from "lucide-react";
import {
  filterMajorCities,
  findExactMajorCity,
  getMajorCitiesForCountry,
} from "@/lib/cities";
import { resolveCountry } from "@/lib/countries";

interface CitySelectProps {
  id: string;
  country: string;
  value: string;
  onChange: (city: string) => void;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}

export function CitySelect({
  id,
  country,
  value,
  onChange,
  required = false,
  disabled = false,
  className = "",
}: CitySelectProps) {
  const [open, setOpen] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const resolvedCountry = useMemo(() => resolveCountry(country), [country]);
  const countryCode = resolvedCountry?.code ?? null;
  const isDisabled = disabled || !resolvedCountry;

  const allMajorCities = useMemo(
    () => getMajorCitiesForCountry(countryCode),
    [countryCode]
  );

  // When the user opens the menu without actively filtering, show all major cities
  // so they can easily switch from an existing major city to another.
  const filteredCities = useMemo(() => {
    if (!isTyping) return [...allMajorCities];
    return filterMajorCities(countryCode, value);
  }, [allMajorCities, countryCode, isTyping, value]);

  const trimmedValue = value.trim();
  const exactMajorMatch = useMemo(
    () => findExactMajorCity(countryCode, trimmedValue),
    [countryCode, trimmedValue]
  );
  const showCustomEntryRow =
    trimmedValue.length >= 2 && exactMajorMatch === null;

  const totalOptions = filteredCities.length + (showCustomEntryRow ? 1 : 0);

  useEffect(() => {
    if (!open) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
        setIsTyping(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [open]);

  useEffect(() => {
    setHighlightedIndex(0);
  }, [value, countryCode, open]);

  useEffect(() => {
    if (!open || !listRef.current) return;
    const activeEl = listRef.current.querySelector<HTMLElement>(
      `[data-city-index="${highlightedIndex}"]`
    );
    activeEl?.scrollIntoView({ block: "nearest" });
  }, [highlightedIndex, open]);

  const commitCity = (cityName: string) => {
    onChange(cityName);
    setOpen(false);
    setIsTyping(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setOpen(false);
      setIsTyping(false);
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      if (totalOptions > 0) {
        setHighlightedIndex((prev) => (prev + 1) % totalOptions);
      }
      return;
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      if (totalOptions > 0) {
        setHighlightedIndex((prev) => (prev - 1 + totalOptions) % totalOptions);
      }
      return;
    }

    if (e.key === "Enter" && open) {
      e.preventDefault();
      if (highlightedIndex < filteredCities.length) {
        commitCity(filteredCities[highlightedIndex]);
      } else if (showCustomEntryRow) {
        commitCity(trimmedValue);
      } else {
        setOpen(false);
      }
    }
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div className="relative flex items-center">
        <Building2
          className={`pointer-events-none absolute left-3 h-4 w-4 shrink-0 ${
            isDisabled ? "text-[#C5A059]/35" : "text-[#C5A059]/80"
          }`}
        />
        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          autoComplete="off"
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-controls={`${id}-listbox`}
          aria-autocomplete="list"
          required={required}
          disabled={isDisabled}
          value={value}
          onFocus={() => {
            if (!isDisabled) {
              setOpen(true);
              setIsTyping(false);
            }
          }}
          onChange={(e) => {
            onChange(e.target.value);
            setIsTyping(true);
            if (!open && !isDisabled) setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={
            resolvedCountry
              ? `Select a major city or type your city...`
              : "Select a country first..."
          }
          className="faber-input w-full py-2.5 pl-9 pr-14 text-sm disabled:cursor-not-allowed disabled:opacity-55"
        />

        <div className="absolute right-2 flex items-center gap-1">
          {!isDisabled && value && (
            <button
              type="button"
              tabIndex={-1}
              aria-label="Clear city"
              onClick={() => {
                onChange("");
                setIsTyping(false);
                setOpen(true);
                inputRef.current?.focus();
              }}
              className="rounded p-1 text-[#F5EDD8]/55 hover:text-[#E6C888]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            disabled={isDisabled}
            aria-label="Toggle major cities list"
            onClick={() => {
              if (isDisabled) return;
              setOpen((prev) => {
                const next = !prev;
                if (next) {
                  setIsTyping(false);
                  inputRef.current?.focus();
                }
                return next;
              });
            }}
            className="rounded p-1 text-[#C5A059] disabled:opacity-40"
          >
            <ChevronDown
              className={`h-4 w-4 transition-transform ${
                open ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>
      </div>

      {open && resolvedCountry && (
        <div className="absolute left-0 right-0 z-50 mt-1.5 overflow-hidden rounded-xl border border-[#C5A059]/50 bg-[#081326] shadow-2xl">
          <div className="flex items-center justify-between border-b border-[#C5A059]/20 bg-[#0A192F]/90 px-3 py-1.5">
            <span className="font-label text-[9px] text-[#C5A059]">
              Major Cities in {resolvedCountry.name}
            </span>
            <span className="text-[10px] text-[#F5EDD8]/55">
              Or type any city name
            </span>
          </div>

          <div
            ref={listRef}
            id={`${id}-listbox`}
            role="listbox"
            className="max-h-56 overflow-y-auto py-1"
          >
            {filteredCities.map((cityName, idx) => {
              const isSelected = exactMajorMatch === cityName;
              const isHighlighted = idx === highlightedIndex;
              return (
                <button
                  key={cityName}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  data-city-index={idx}
                  onMouseEnter={() => setHighlightedIndex(idx)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    commitCity(cityName);
                  }}
                  className={`flex w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-xs transition-colors ${
                    isSelected
                      ? "bg-[#C5A059]/20 text-[#FFF7E4]"
                      : isHighlighted
                        ? "bg-[#0F2342] text-[#F5EDD8]"
                        : "text-[#F5EDD8]/85 hover:bg-[#0F2342]"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#C5A059]/75" />
                    <span className="truncate font-medium">{cityName}</span>
                  </span>
                  {isSelected && (
                    <Check className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
                  )}
                </button>
              );
            })}

            {showCustomEntryRow && (
              <button
                type="button"
                role="option"
                aria-selected={false}
                data-city-index={filteredCities.length}
                onMouseEnter={() => setHighlightedIndex(filteredCities.length)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  commitCity(trimmedValue);
                }}
                className={`flex w-full items-center justify-between gap-2 border-t border-[#C5A059]/20 px-3.5 py-2.5 text-left text-xs transition-colors ${
                  highlightedIndex === filteredCities.length
                    ? "bg-[#C5A059]/20 text-[#FFF7E4]"
                    : "text-[#E6C888] hover:bg-[#0F2342]"
                }`}
              >
                <span className="truncate">
                  Use &ldquo;<strong className="text-[#FFF7E4]">{trimmedValue}</strong>&rdquo; as your city
                </span>
                <span className="shrink-0 rounded border border-[#C5A059]/35 bg-[#0A192F] px-1.5 py-0.5 text-[9px] text-[#E6C888]/85">
                  Custom city
                </span>
              </button>
            )}

            {filteredCities.length === 0 && !showCustomEntryRow && (
              <div className="px-3.5 py-3 text-center text-xs text-[#F5EDD8]/60">
                Type your city name directly above.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
