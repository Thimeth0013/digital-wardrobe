"use client";

import { useSyncExternalStore } from "react";

/** Per-device display preferences (localStorage), shared live across components and tabs. */

const SHOW_PHOTOS_KEY = "wardrobe-show-photos";
const EVENT = "wardrobe-prefs";

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange); // other tabs
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function readShowPhotos(): boolean {
  try {
    return localStorage.getItem(SHOW_PHOTOS_KEY) === "1";
  } catch {
    return false;
  }
}

/** Show the real photo for items that have one, instead of the icon. Off by default. */
export function useShowPhotos(): boolean {
  return useSyncExternalStore(subscribe, readShowPhotos, () => false);
}

export function setShowPhotos(on: boolean) {
  try {
    localStorage.setItem(SHOW_PHOTOS_KEY, on ? "1" : "0");
  } catch {
    // private mode: nothing to save
  }
  window.dispatchEvent(new Event(EVENT));
}
