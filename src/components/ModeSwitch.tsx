"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Mode = "light" | "dark";

const apply = (mode: Mode) => { document.documentElement.dataset.mode = mode; };

export function ModeSwitch() {
  const button = useRef<HTMLButtonElement>(null);
  const [mode, setMode] = useState<Mode | null>(null);

  useEffect(() => {
    setMode(document.documentElement.dataset.mode as Mode);
    // Follow the system until the reader makes a choice.
    const system = matchMedia("(prefers-color-scheme: dark)");
    const follow = () => {
      try {
        if (localStorage.getItem("mode")) return;
      } catch { /* no stored choice to respect */ }
      const next = system.matches ? "dark" : "light";
      apply(next);
      setMode(next);
    };
    system.addEventListener("change", follow);
    return () => system.removeEventListener("change", follow);
  }, []);

  const toggle = useCallback(() => {
    const next: Mode = document.documentElement.dataset.mode === "dark" ? "light" : "dark";
    try {
      localStorage.setItem("mode", next);
    } catch { /* the choice still holds for this visit */ }
    const change = () => { apply(next); setMode(next); };

    const box = button.current?.getBoundingClientRect();
    if (!box || !document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      change();
      return;
    }
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const root = document.documentElement;
    root.style.setProperty("--spread-x", `${x}px`);
    root.style.setProperty("--spread-y", `${y}px`);
    root.style.setProperty("--spread-r", `${reach}px`);
    document.startViewTransition(change);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "t" || e.metaKey || e.ctrlKey || e.altKey) return;
      if ((e.target as HTMLElement).closest?.("input, textarea, [contenteditable]")) return;
      toggle();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [toggle]);

  return (
    <button ref={button} type="button" className="icon-button mode-switch" onClick={toggle}
      aria-label={mode === "dark" ? "Switch to bright mode" : "Switch to dark mode"} title="Bright or dark (T)">
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <mask id="mode-moon">
          <rect width="24" height="24" fill="#fff" />
          <circle className="bite" cx="17" cy="7" r="7" fill="#000" />
        </mask>
        <circle className="disc" cx="12" cy="12" r="8" mask="url(#mode-moon)" />
        <g className="rays">
          {Array.from({ length: 8 }, (_, i) => (
            <line key={i} x1="12" y1="1.5" x2="12" y2="4" transform={`rotate(${i * 45} 12 12)`} />
          ))}
        </g>
      </svg>
    </button>
  );
}
