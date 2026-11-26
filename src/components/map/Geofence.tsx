"use client";

import { useMap } from "@vis.gl/react-google-maps";
import { useEffect, useRef } from "react";
import type { Boundary } from "@/types/models";

/**
 * Editable geofence circle. Like MapActivity, any drag of the centre or edge is
 * saved one second after the user stops moving it.
 */
export function Geofence({
  boundary,
  onChange,
}: {
  boundary: Boundary;
  onChange: (b: Boundary) => void;
}) {
  const map = useMap();
  const circle = useRef<google.maps.Circle | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  // Only the first boundary seeds the circle; later edits come from the circle itself.
  const seed = useRef(boundary);

  useEffect(() => {
    if (!map) return;
    const b = seed.current;
    const c = new google.maps.Circle({
      map,
      center: { lat: b.lat, lng: b.lng },
      radius: b.radius,
      strokeColor: "#2563eb",
      strokeWeight: 2,
      strokeOpacity: 0.9,
      fillColor: "#2563eb",
      fillOpacity: 0.1,
      editable: true,
      draggable: true,
      zIndex: 1,
    });
    circle.current = c;

    const schedule = () => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        const center = c.getCenter();
        if (!center) return;
        onChangeRef.current({
          lat: center.lat(),
          lng: center.lng(),
          radius: Math.round(c.getRadius()),
          active: true,
        });
      }, 1000);
    };
    const l1 = c.addListener("center_changed", schedule);
    const l2 = c.addListener("radius_changed", schedule);

    return () => {
      l1.remove();
      l2.remove();
      if (timer.current) clearTimeout(timer.current);
      c.setMap(null);
      circle.current = null;
    };
  }, [map]);

  return null;
}
