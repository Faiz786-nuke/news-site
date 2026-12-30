"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** Reads text aloud with the device's own voice. One paragraph at a time, as long passages get cut off. */
export function useSpeech(key: string | undefined) {
  const [able, setAble] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const run = useRef(0);

  const stop = useCallback(() => {
    run.current += 1;
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  useEffect(() => setAble("speechSynthesis" in window), []);
  // Another story, or none, means silence.
  useEffect(() => stop, [key, stop]);

  const start = (parts: string[]) => {
    stop();
    const mine = run.current;
    setSpeaking(true);
    parts.forEach((text, i) => {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "en-IN";
      if (i === parts.length - 1) u.onend = () => { if (run.current === mine) setSpeaking(false); };
      speechSynthesis.speak(u);
    });
  };
  return { able, speaking, start, stop };
}
