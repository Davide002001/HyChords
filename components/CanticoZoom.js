import React, { createContext, useCallback, useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

const STORAGE_KEY = "canticoTextZoom";
export const DEFAULT_TEXT_ZOOM = { closed: 100, open: 110 };
export const MIN_TEXT_ZOOM = 70;
export const MAX_TEXT_ZOOM = 170;
const ZOOM_STEP = 10;

export const CanticoZoomContext = createContext(null);

function readZoom(value, fallback) {
  return Number.isInteger(value) && value >= MIN_TEXT_ZOOM && value <= MAX_TEXT_ZOOM
    ? value
    : fallback;
}

export function CanticoZoomProvider({ children }) {
  const [preferences, setPreferences] = useState(null);
  const latestPreferences = useRef(null);
  const pendingWrite = useRef(Promise.resolve());

  useEffect(() => {
    let active = true;

    async function loadPreferences() {
      let saved;
      try {
        saved = JSON.parse(await AsyncStorage.getItem(STORAGE_KEY));
      } catch (error) {
        console.warn("Impossibile leggere lo zoom dei cantici", error);
      }

      if (active) {
        const loaded = {
          closed: readZoom(saved?.closed, DEFAULT_TEXT_ZOOM.closed),
          open: readZoom(saved?.open, DEFAULT_TEXT_ZOOM.open),
        };
        latestPreferences.current = loaded;
        setPreferences(loaded);
      }
    }

    loadPreferences();
    return () => { active = false; };
  }, []);

  const adjustZoom = useCallback((display, direction) => {
    const current = latestPreferences.current;
    if (!current) return;

    const zoom = Math.max(MIN_TEXT_ZOOM, Math.min(MAX_TEXT_ZOOM, current[display] + direction * ZOOM_STEP));
    if (zoom === current[display]) return;

    const next = { ...current, [display]: zoom };
    latestPreferences.current = next;
    setPreferences(next);
    pendingWrite.current = pendingWrite.current
      .then(() => AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)))
      .catch(error => console.warn("Impossibile salvare lo zoom dei cantici", error));
  }, []);

  return (
    <CanticoZoomContext.Provider
      value={{ zoom: preferences ?? DEFAULT_TEXT_ZOOM, loaded: preferences !== null, adjustZoom }}
    >
      {children}
    </CanticoZoomContext.Provider>
  );
}
