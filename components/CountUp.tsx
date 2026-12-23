"use client";

import { useEffect, useRef, useState } from "react";

const DURATION = 900;

/** A number that glides to its new value. Screen readers get only the result. */
export function CountUp({ value }: { value: number }) {
  const [shown, setShown] = useState(0);
  const current = useRef(0);

  useEffect(() => {
    const from = current.current;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let start: number | undefined;
    let frame = requestAnimationFrame(function tick(now) {
      start ??= now;
      const t = still ? 1 : Math.min((now - start) / DURATION, 1);
      current.current = Math.round(from + (value - from) * (1 - (1 - t) ** 4));
      setShown(current.current);
      if (t < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return (
    <>
      <span aria-hidden>{shown.toLocaleString("en")}</span>
      <span className="sr-only">{value.toLocaleString("en")}</span>
    </>
  );
}
