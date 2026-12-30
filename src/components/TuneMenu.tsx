"use client";

import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react";
import { EllipsisVertical, EyeOff, RotateCcw, SlidersHorizontal, ThumbsUp } from "lucide-react";
import Link from "next/link";
import { outletKey, topicKey, wishName } from "@/lib/taste";
import type { Story } from "@/lib/types";
import { useShell } from "./context";

/** More or less like this story, by its outlet and its topic. */
export function TuneMenu({ story, className = "tune" }: { story: Story; className?: string }) {
  const { taste, wish } = useShell();
  const keys = [topicKey(story), outletKey(story)];
  return (
    <Menu>
      <MenuButton className={`icon-button ${className}`} aria-label={`More or less like: ${story.title}`} title="More or less like this"><EllipsisVertical size={18} aria-hidden="true" /></MenuButton>
      <MenuItems anchor={{ to: "bottom end", gap: 4, padding: 12 }} transition className="menu">
        {keys.map((k) => (
          <MenuItem key={`more-${k}`}>
            {taste[k] === "more"
              ? <button type="button" onClick={() => wish(k, null)}><RotateCcw size={17} aria-hidden="true" />Stop favouring {wishName(k)}</button>
              : <button type="button" onClick={() => wish(k, "more")}><ThumbsUp size={17} aria-hidden="true" />More: {wishName(k)}</button>}
          </MenuItem>
        ))}
        {keys.map((k) => (
          <MenuItem key={`hide-${k}`}><button type="button" onClick={() => wish(k, "hide")}><EyeOff size={17} aria-hidden="true" />Hide: {wishName(k)}</button></MenuItem>
        ))}
        <MenuItem><Link href="/your-news"><SlidersHorizontal size={17} aria-hidden="true" />All your choices</Link></MenuItem>
      </MenuItems>
    </Menu>
  );
}
