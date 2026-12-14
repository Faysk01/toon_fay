"use client";

import React, { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import type { Map as LeafletMap, TileLayer, Circle } from "leaflet";
import { GeoPoint, round6 } from "@/lib/geo";

// ==============================================================================
// CARTE DU LIEU DE LIVRAISON (Leaflet + OpenStreetMap / Satellite)
// L'épingle reste au centre : le client fait glisser la carte pour la poser sur sa porte.
// ==============================================================================

interface DeliveryMapProps {
  point: GeoPoint;
  onMove: (p: GeoPoint) => void;
  height?: number;
}

export default function DeliveryMap({ point, onMove, height = 280 }: DeliveryMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const layers = useRef<{ plan: TileLayer; sat: TileLayer } | null>(null);
  const circle = useRef<Circle | null>(null);
  const last = useRef(point);
  const programmatic = useRef(false);
  const onMoveRef = useRef(onMove);
  const [satellite, setSatellite] = useState(false);

  useEffect(() => {
    onMoveRef.current = onMove;
  }, [onMove]);

  // 1. Création de la carte (une seule fois, côté navigateur)
  useEffect(() => {
    let cancelled = false;
    import("leaflet").then((L) => {
      if (cancelled || !container.current || map.current) return;
      const m = L.map(container.current, {
        zoomControl: false,
        scrollWheelZoom: "center",
        touchZoom: "center",
        doubleClickZoom: "center",
      }).setView([point.latitude, point.longitude], 17);

      const plan = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "© OpenStreetMap",
      }).addTo(m);
      const sat = L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        { maxZoom: 19, attribution: "© Esri" }
      );
      layers.current = { plan, sat };
      L.control.zoom({ position: "bottomright" }).addTo(m);

      const showAccuracy = (p: GeoPoint) => {
        circle.current?.remove();
        circle.current = null;
        if (p.accuracy && p.accuracy > 0 && p.accuracy < 500) {
          circle.current = L.circle([p.latitude, p.longitude], {
            radius: p.accuracy,
            color: "#059669",
            weight: 1,
            fillOpacity: 0.12,
            interactive: false,
          }).addTo(m);
        }
      };
      showAccuracy(point);

      m.on("movestart", () => {
        if (!programmatic.current && circle.current) {
          circle.current.remove();
          circle.current = null;
        }
      });
      m.on("moveend", () => {
        if (programmatic.current) {
          programmatic.current = false;
          return;
        }
        const c = m.getCenter();
        last.current = { latitude: round6(c.lat), longitude: round6(c.lng), accuracy: null };
        onMoveRef.current(last.current);
      });

      // stocke la fonction pour les mises à jour GPS
      (m as LeafletMap & { _toonShowAccuracy?: (p: GeoPoint) => void })._toonShowAccuracy = showAccuracy;
      map.current = m;
    });
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2. Nouvelle position venue du GPS ("Me localiser") : on recentre la carte
  useEffect(() => {
    const m = map.current as (LeafletMap & { _toonShowAccuracy?: (p: GeoPoint) => void }) | null;
    if (!m) return;
    if (point.latitude === last.current.latitude && point.longitude === last.current.longitude) return;
    last.current = point;
    programmatic.current = true;
    m.setView([point.latitude, point.longitude], Math.max(m.getZoom(), 17));
    m._toonShowAccuracy?.(point);
  }, [point]);

  // 3. Plan / Satellite
  const toggleLayer = (sat: boolean) => {
    const m = map.current;
    const l = layers.current;
    if (!m || !l) return;
    if (sat) {
      m.removeLayer(l.plan);
      l.sat.addTo(m);
    } else {
      m.removeLayer(l.sat);
      l.plan.addTo(m);
    }
    setSatellite(sat);
  };

  return (
    <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 isolate" style={{ height }}>
      <div ref={container} className="absolute inset-0 z-0" />

      {/* Épingle fixe au centre */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 z-[500] -translate-x-1/2 -translate-y-full drop-shadow-[0_3px_3px_rgba(0,0,0,0.35)]">
        <svg width="34" height="44" viewBox="0 0 34 44" aria-hidden>
          <path d="M17 0C7.6 0 0 7.5 0 16.8 0 29.4 17 44 17 44s17-14.6 17-27.2C34 7.5 26.4 0 17 0z" fill="#059669" />
          <circle cx="17" cy="16.5" r="6.5" fill="#fff" />
        </svg>
      </div>
      <div className="pointer-events-none absolute left-1/2 top-1/2 z-[499] w-2 h-2 -ml-1 -mt-1 rounded-full bg-black/35" />

      {/* Plan / Satellite */}
      <div className="absolute right-2 top-2 z-[600] flex rounded-xl overflow-hidden bg-white shadow text-xs font-bold">
        <button type="button" onClick={() => toggleLayer(false)} className={`px-3 py-1.5 ${!satellite ? "bg-slate-900 text-white" : "text-slate-600"}`}>
          Plan
        </button>
        <button type="button" onClick={() => toggleLayer(true)} className={`px-3 py-1.5 ${satellite ? "bg-slate-900 text-white" : "text-slate-600"}`}>
          Satellite
        </button>
      </div>
    </div>
  );
}
