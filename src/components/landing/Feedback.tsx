"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const feedbackPages = [
  [
    { occasion: "Wedding", message: "One invitation link made it easy to share the venue and schedule with our families." },
    { occasion: "Birthday", message: "We could match the colors to the party and share the invite right away." },
  ],
  [
    { occasion: "Engagement", message: "Having the event details and RSVP in one place made planning simpler." },
    { occasion: "Celebration", message: "It was easy to open the invitation and find the directions on a phone." },
  ],
];

const control = "inline-flex min-h-10 min-w-10 items-center justify-center rounded-full border border-violet-200 bg-white px-3 text-sm font-medium text-violet-800 hover:bg-violet-100";
const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

function scrollFeedback(viewport: HTMLDivElement, direction: number, animate: boolean) {
  const width = viewport.clientWidth;
  const current = Math.round(viewport.scrollLeft / width);
  const target = (current + direction + feedbackPages.length) % feedbackPages.length;
  viewport.scrollTo({ left: target * width, behavior: animate ? "smooth" : "instant" });
}

export default function Feedback() {
  const viewport = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (paused || hovered) return;

    const reducedMotion = window.matchMedia(reducedMotionQuery);
    const timer = window.setInterval(() => {
      const element = viewport.current;
      if (element && !reducedMotion.matches && !document.hidden && !element.contains(document.activeElement)) {
        scrollFeedback(element, 1, true);
      }
    }, 2000);

    return () => window.clearInterval(timer);
  }, [paused, hovered]);

  function navigate(direction: number) {
    if (viewport.current) scrollFeedback(viewport.current, direction, !window.matchMedia(reducedMotionQuery).matches);
  }

  return (
    <section id="feedback" aria-labelledby="feedback-heading" className="scroll-mt-20 bg-violet-50 py-16">
      <div className="section-container">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="feedback-heading" className="text-4xl text-neutral-950">Feedback</h2>
            <p className="mt-2 text-sm text-neutral-600">Illustrative feedback for different occasions.</p>
          </div>
          <div className="flex gap-2">
            <button type="button" className={control} aria-label="Previous feedback" onClick={() => navigate(-1)}>
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <button type="button" className={control} aria-label="Next feedback" onClick={() => navigate(1)}>
              <ChevronRight size={18} aria-hidden="true" />
            </button>
            <button type="button" className={`${control} motion-reduce:hidden`} onClick={() => setPaused(!paused)}>
              {paused ? "Play" : "Pause"}
            </button>
          </div>
        </div>
        <div
          ref={viewport}
          tabIndex={0}
          role="region"
          aria-label="Scrollable feedback cards"
          className="flex snap-x snap-mandatory overflow-x-auto"
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
        >
          {feedbackPages.map((pair) => (
            <ul key={pair[0].occasion} className="grid w-full shrink-0 snap-start gap-4 px-1 pb-3 sm:grid-cols-2">
              {pair.map(({ occasion, message }) => (
                <li key={occasion} className="rounded-2xl border border-violet-100 bg-white p-5 sm:p-6">
                  <h3 className="font-semibold text-violet-800">{occasion}</h3>
                  <p className="mt-2 leading-relaxed text-neutral-900">{message}</p>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
}
