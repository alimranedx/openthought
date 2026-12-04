"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import type { Locale } from "@/i18n";
import {
  normalizeWheelDelta,
  wrapScrollOffset,
} from "@/components/thought/category-slider-utils";
import { buildFilteredThoughtsHref } from "@/lib/thought-filters";

export interface CategorySliderItem {
  id: string;
  slug: string;
  icon: string;
  nameEn: string;
  nameBn: string;
  _count: {
    thoughts: number;
  };
}

interface CategorySliderBarProps {
  categories: CategorySliderItem[];
  locale: Locale;
  selectedCategorySlugs?: string[];
  filterContext?: {
    q?: string;
    from?: string;
    to?: string;
    perPage?: number;
  };
}

const SLOW_SLIDE_PX_PER_SEC = 26;
const CLICK_STEP_PX = 260;
const INTERACTION_PAUSE_MS = 1400;
const DRAG_THRESHOLD_PX = 6;

/**
 * Full-width category discovery strip positioned beneath the hero banner.
 * Auto-slides gently and supports left/right navigation via buttons, mouse drag, and wheel scroll.
 */
export function CategorySliderBar({
  categories,
  locale,
  selectedCategorySlugs = [],
  filterContext,
}: CategorySliderBarProps) {
  const firstSelectedSlug = selectedCategorySlugs[0];
  const [copyCount, setCopyCount] = useState(1);
  const [canScroll, setCanScroll] = useState(false);

  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const primaryGroupRef = useRef<HTMLDivElement | null>(null);

  const loopWidthRef = useRef(0);
  const virtualScrollRef = useRef(0);
  const lastWrittenScrollRef = useRef(0);
  const glideRemainingRef = useRef(0);

  const isHoveredRef = useRef(false);
  const isFocusedRef = useRef(false);
  const pauseUntilRef = useRef(0);
  const prefersReducedMotionRef = useRef(false);
  const didInitialCenterRef = useRef(false);

  const dragRef = useRef({
    active: false,
    moved: false,
    pointerId: -1,
    startX: 0,
    lastX: 0,
  });
  const suppressNextClickRef = useRef(false);

  const applyScroll = useCallback(
    (nextOffset: number) => {
      const el = scrollerRef.current;
      if (!el) return;
      const loopWidth = loopWidthRef.current;
      const target =
        copyCount > 1 && loopWidth > 0
          ? wrapScrollOffset(nextOffset, loopWidth)
          : Math.max(0, Math.min(nextOffset, Math.max(0, el.scrollWidth - el.clientWidth)));

      virtualScrollRef.current = target;
      el.scrollLeft = target;
      lastWrittenScrollRef.current = el.scrollLeft;
    },
    [copyCount]
  );

  // Track reduced motion preference.
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    prefersReducedMotionRef.current = mq.matches;
    const onChange = (event: MediaQueryListEvent) => {
      prefersReducedMotionRef.current = event.matches;
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Measure category group width vs container width to enable seamless looping across screen sizes.
  useEffect(() => {
    const scroller = scrollerRef.current;
    const primaryGroup = primaryGroupRef.current;
    if (!scroller || !primaryGroup) return;

    const measure = () => {
      const primaryWidth = primaryGroup.getBoundingClientRect().width;
      const clientWidth = scroller.clientWidth;
      loopWidthRef.current = primaryWidth;

      const overflows = primaryWidth > clientWidth + 4;
      const shouldLoop = primaryWidth > 0 && (overflows || categories.length >= 6);
      const nextCopies = shouldLoop
        ? Math.min(6, Math.max(2, Math.ceil(clientWidth / primaryWidth) + 1))
        : 1;

      setCanScroll(shouldLoop || overflows);
      setCopyCount((prev) => (prev === nextCopies ? prev : nextCopies));

      if (shouldLoop && primaryWidth > 0) {
        if (!didInitialCenterRef.current && firstSelectedSlug) {
          didInitialCenterRef.current = true;
          const activeEl = Array.from(primaryGroup.children).find(
            (child) => (child as HTMLElement).dataset.categorySlug === firstSelectedSlug
          ) as HTMLElement | undefined;

          if (activeEl) {
            const pillCenter = activeEl.offsetLeft + activeEl.offsetWidth / 2;
            const centered = wrapScrollOffset(pillCenter - clientWidth / 2, primaryWidth);
            virtualScrollRef.current = centered;
            scroller.scrollLeft = centered;
            lastWrittenScrollRef.current = scroller.scrollLeft;
            return;
          }
        }
        didInitialCenterRef.current = true;

        const wrapped = wrapScrollOffset(virtualScrollRef.current, primaryWidth);
        virtualScrollRef.current = wrapped;
        scroller.scrollLeft = wrapped;
        lastWrittenScrollRef.current = scroller.scrollLeft;
      }
    };

    const observer = new ResizeObserver(measure);
    observer.observe(scroller);
    observer.observe(primaryGroup);

    const raf = window.requestAnimationFrame(measure);
    return () => {
      window.cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [categories, locale, firstSelectedSlug]);

  // Continuous slow slide + smooth arrow-click glide loop.
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const loopWidth = loopWidthRef.current;
      const isLooping = copyCount > 1 && loopWidth > 0;

      if (Math.abs(glideRemainingRef.current) > 0.35) {
        const factor = prefersReducedMotionRef.current ? 1 : 1 - Math.exp(-14 * dt);
        const step =
          Math.abs(glideRemainingRef.current) < 1
            ? glideRemainingRef.current
            : glideRemainingRef.current * factor;
        glideRemainingRef.current -= step;
        applyScroll(virtualScrollRef.current + step);
      } else {
        glideRemainingRef.current = 0;
        const shouldAutoSlide =
          isLooping &&
          !prefersReducedMotionRef.current &&
          !isHoveredRef.current &&
          !isFocusedRef.current &&
          !dragRef.current.active &&
          now >= pauseUntilRef.current;

        if (shouldAutoSlide) {
          applyScroll(virtualScrollRef.current + SLOW_SLIDE_PX_PER_SEC * dt);
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [applyScroll, copyCount]);

  // Native non-passive wheel listener maps vertical/horizontal wheel directly to horizontal strip scroll.
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;

    const onWheel = (event: WheelEvent) => {
      const delta = normalizeWheelDelta(
        event.deltaX,
        event.deltaY,
        event.deltaMode,
        el.clientWidth
      );
      if (delta === 0) return;

      const isScrollable =
        (copyCount > 1 && loopWidthRef.current > 0) || el.scrollWidth > el.clientWidth + 1;
      if (!isScrollable) return;

      event.preventDefault();
      glideRemainingRef.current = 0;
      pauseUntilRef.current = performance.now() + INTERACTION_PAUSE_MS;
      applyScroll(virtualScrollRef.current + delta);
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [applyScroll, copyCount]);

  // Global mouse drag listeners so panning remains smooth even if cursor leaves the narrow strip.
  useEffect(() => {
    const onPointerMove = (event: globalThis.PointerEvent) => {
      const drag = dragRef.current;
      if (!drag.active || event.pointerId !== drag.pointerId) return;

      if (!drag.moved && Math.abs(event.clientX - drag.startX) > DRAG_THRESHOLD_PX) {
        drag.moved = true;
        suppressNextClickRef.current = true;
      }

      if (drag.moved) {
        const dx = event.clientX - drag.lastX;
        drag.lastX = event.clientX;
        if (dx !== 0) {
          glideRemainingRef.current = 0;
          pauseUntilRef.current = performance.now() + INTERACTION_PAUSE_MS;
          applyScroll(virtualScrollRef.current - dx);
        }
      }
    };

    const endDrag = (event: globalThis.PointerEvent) => {
      const drag = dragRef.current;
      if (!drag.active || event.pointerId !== drag.pointerId) return;
      drag.active = false;
      drag.pointerId = -1;
      if (drag.moved) {
        window.setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 0);
      }
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", endDrag);
      window.removeEventListener("pointercancel", endDrag);
    };
  }, [applyScroll]);

  if (categories.length === 0) {
    return null;
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || event.button !== 0 || !canScroll) return;
    dragRef.current = {
      active: true,
      moved: false,
      pointerId: event.pointerId,
      startX: event.clientX,
      lastX: event.clientX,
    };
  }

  function handleClickCapture(event: MouseEvent<HTMLDivElement>) {
    if (suppressNextClickRef.current) {
      event.preventDefault();
      event.stopPropagation();
      suppressNextClickRef.current = false;
    }
  }

  function handleScroll() {
    const el = scrollerRef.current;
    if (!el) return;
    if (Math.abs(el.scrollLeft - lastWrittenScrollRef.current) <= 2) {
      return;
    }

    const loopWidth = loopWidthRef.current;
    if (copyCount > 1 && loopWidth > 0) {
      const wrapped = wrapScrollOffset(el.scrollLeft, loopWidth);
      virtualScrollRef.current = wrapped;
      if (Math.abs(wrapped - el.scrollLeft) > 1) {
        el.scrollLeft = wrapped;
      }
    } else {
      virtualScrollRef.current = el.scrollLeft;
    }
    lastWrittenScrollRef.current = el.scrollLeft;
    pauseUntilRef.current = performance.now() + INTERACTION_PAUSE_MS;
  }

  function handleTouchStart() {
    const el = scrollerRef.current;
    if (!el) return;
    pauseUntilRef.current = performance.now() + INTERACTION_PAUSE_MS;
    const loopWidth = loopWidthRef.current;
    // Give touch users runway to swipe right (scroll left) when currently near offset 0.
    if (copyCount > 1 && loopWidth > 0 && el.scrollLeft < 24) {
      const shifted = el.scrollLeft + loopWidth;
      if (shifted <= el.scrollWidth - el.clientWidth) {
        virtualScrollRef.current = shifted;
        el.scrollLeft = shifted;
        lastWrittenScrollRef.current = el.scrollLeft;
      }
    }
  }

  function handleStep(direction: "left" | "right") {
    pauseUntilRef.current = performance.now() + INTERACTION_PAUSE_MS;
    glideRemainingRef.current += direction === "left" ? -CLICK_STEP_PX : CLICK_STEP_PX;
  }

  function renderCategoryPill(cat: CategorySliderItem, isClone: boolean) {
    const isSelected = selectedCategorySlugs.includes(cat.slug);
    const nextCategories = isSelected
      ? selectedCategorySlugs.filter((slug) => slug !== cat.slug)
      : [cat.slug];
    const href = buildFilteredThoughtsHref({
      basePath: "/",
      lang: locale,
      q: filterContext?.q,
      from: filterContext?.from,
      to: filterContext?.to,
      perPage: filterContext?.perPage,
      categories: nextCategories,
      page: 1,
    });

    return (
      <Link
        key={isClone ? `${cat.id}-clone` : cat.id}
        href={href}
        scroll={false}
        draggable={false}
        tabIndex={isClone ? -1 : undefined}
        data-category-slug={cat.slug}
        aria-current={isSelected && !isClone ? "page" : undefined}
        className={`inline-flex shrink-0 select-none items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
          isSelected
            ? "border-accent bg-accent text-white"
            : "border-border bg-background text-foreground hover:border-[var(--border-strong)] hover:bg-subtle"
        }`}
      >
        <span>{cat.icon}</span>
        <span>{locale === "bn" ? cat.nameBn : cat.nameEn}</span>
        <span className={isSelected ? "text-white/80" : "text-muted"}>({cat._count.thoughts})</span>
      </Link>
    );
  }

  return (
    <section
      aria-label={
        locale === "bn"
          ? "বিষয়ভিত্তিক ক্যাটাগরি স্লাইডার"
          : "What are you trying to express? Filter thoughts dynamically by category"
      }
      className="w-full border-b border-border bg-surface"
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") {
          isHoveredRef.current = true;
        }
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") {
          isHoveredRef.current = false;
        }
      }}
      onFocusCapture={() => {
        isFocusedRef.current = true;
      }}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          isFocusedRef.current = false;
        }
      }}
    >
      <div className="flex w-full items-center gap-1.5 px-2 py-2.5 sm:px-4">
        {selectedCategorySlugs.length > 0 && (
          <Link
            href={buildFilteredThoughtsHref({
              basePath: "/",
              lang: locale,
              q: filterContext?.q,
              from: filterContext?.from,
              to: filterContext?.to,
              perPage: filterContext?.perPage,
              categories: [],
              page: 1,
            })}
            scroll={false}
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-border bg-subtle px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-[var(--border-strong)] hover:opacity-85"
          >
            <span>{locale === "bn" ? "সব দেখুন" : "Show all"}</span>
            <span aria-hidden="true" className="text-muted">
              ×
            </span>
          </Link>
        )}

        {canScroll && (
          <button
            type="button"
            onClick={() => handleStep("left")}
            aria-label={locale === "bn" ? "বামে সরান" : "Scroll categories left"}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-background text-muted transition-colors hover:border-[var(--border-strong)] hover:bg-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <path
                d="M10 3.5L5.5 8L10 12.5"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )}

        <div className="relative min-w-0 flex-1 overflow-hidden">
          {canScroll && (
            <>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 z-10 w-6 bg-gradient-to-r from-surface to-transparent"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 z-10 w-6 bg-gradient-to-l from-surface to-transparent"
              />
            </>
          )}

          <div
            ref={scrollerRef}
            onPointerDown={handlePointerDown}
            onClickCapture={handleClickCapture}
            onScroll={handleScroll}
            onTouchStart={handleTouchStart}
            className={`no-scrollbar flex w-full items-center overflow-x-auto ${
              canScroll ? "cursor-grab active:cursor-grabbing" : "justify-center"
            }`}
          >
            <div ref={primaryGroupRef} className="flex shrink-0 items-center gap-2.5 pr-2.5">
              {categories.map((cat) => renderCategoryPill(cat, false))}
            </div>

            {Array.from({ length: Math.max(0, copyCount - 1) }, (_, copyIdx) => (
              <div
                key={`copy-${copyIdx + 1}`}
                aria-hidden="true"
                className="flex shrink-0 items-center gap-2.5 pr-2.5"
              >
                {categories.map((cat) => renderCategoryPill(cat, true))}
              </div>
            ))}
          </div>
        </div>

        {canScroll && (
          <button
            type="button"
            onClick={() => handleStep("right")}
            aria-label={locale === "bn" ? "ডানে সরান" : "Scroll categories right"}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-background text-muted transition-colors hover:border-[var(--border-strong)] hover:bg-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <path
                d="M6 3.5L10.5 8L6 12.5"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )}
      </div>
    </section>
  );
}
