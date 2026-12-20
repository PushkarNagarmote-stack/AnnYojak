import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Crosshair, MapPin } from "lucide-react";

const DEFAULT_CENTER = [18.5284, 73.8567]; // Pune city center fallback

function parseValidCoords(lat, lng) {
  if (lat === "" || lng === "" || lat === null || lng === null || lat === undefined || lng === undefined) {
    return null;
  }
  const latNum = Number(lat);
  const lngNum = Number(lng);
  if (
    !Number.isFinite(latNum) ||
    !Number.isFinite(lngNum) ||
    latNum < -90 ||
    latNum > 90 ||
    lngNum < -180 ||
    lngNum > 180
  ) {
    return null;
  }
  return [latNum, lngNum];
}

function makePinIcon() {
  return L.divIcon({
    className: "annyojak-pin-marker",
    html: `<div style="width:28px;height:28px;border-radius:9999px 9999px 9999px 0;transform:rotate(-45deg);background:#14532d;border:3px solid #ffffff;box-shadow:0 3px 10px rgba(0,0,0,0.32);display:flex;align-items:center;justify-content:center;"><div style="width:8px;height:8px;border-radius:9999px;background:#4ade80;transform:rotate(45deg);"></div></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 28],
  });
}

export function LocationPickerMap({
  lat,
  lng,
  onChange,
  heightClass = "h-56",
  ariaLabel = "Interactive map to pick location coordinates",
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const onChangeRef = useRef(onChange);
  const initialCoordsRef = useRef(parseValidCoords(lat, lng));

  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState("");

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const startCoords = initialCoordsRef.current;
    const map = L.map(containerRef.current, {
      center: startCoords || DEFAULT_CENTER,
      zoom: startCoords ? 14 : 12,
      scrollWheelZoom: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 18,
    }).addTo(map);

    const placeOrMoveMarker = (latVal, lngVal) => {
      const roundedLat = Number(latVal.toFixed(6));
      const roundedLng = Number(lngVal.toFixed(6));

      if (!markerRef.current) {
        const marker = L.marker([roundedLat, roundedLng], {
          draggable: true,
          icon: makePinIcon(),
        }).addTo(map);

        marker.on("dragend", () => {
          const pos = marker.getLatLng();
          onChangeRef.current?.({
            lat: Number(pos.lat.toFixed(6)),
            lng: Number(pos.lng.toFixed(6)),
          });
        });

        markerRef.current = marker;
      } else {
        markerRef.current.setLatLng([roundedLat, roundedLng]);
      }

      onChangeRef.current?.({ lat: roundedLat, lng: roundedLng });
    };

    if (startCoords) {
      const marker = L.marker(startCoords, {
        draggable: true,
        icon: makePinIcon(),
      }).addTo(map);

      marker.on("dragend", () => {
        const pos = marker.getLatLng();
        onChangeRef.current?.({
          lat: Number(pos.lat.toFixed(6)),
          lng: Number(pos.lng.toFixed(6)),
        });
      });

      markerRef.current = marker;
    }

    map.on("click", (event) => {
      setGeoError("");
      placeOrMoveMarker(event.latlng.lat, event.latlng.lng);
    });

    mapRef.current = map;

    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const valid = parseValidCoords(lat, lng);
    if (!valid) {
      if (markerRef.current) {
        markerRef.current.remove();
        markerRef.current = null;
      }
      return;
    }

    if (!markerRef.current) {
      const marker = L.marker(valid, {
        draggable: true,
        icon: makePinIcon(),
      }).addTo(map);

      marker.on("dragend", () => {
        const pos = marker.getLatLng();
        onChangeRef.current?.({
          lat: Number(pos.lat.toFixed(6)),
          lng: Number(pos.lng.toFixed(6)),
        });
      });

      markerRef.current = marker;
      map.setView(valid, Math.max(map.getZoom(), 13));
    } else {
      const current = markerRef.current.getLatLng();
      const moved =
        Math.abs(current.lat - valid[0]) > 0.00001 ||
        Math.abs(current.lng - valid[1]) > 0.00001;
      if (moved) {
        markerRef.current.setLatLng(valid);
        map.panTo(valid, { animate: true });
      }
    }
  }, [lat, lng]);

  const handleUseCurrentLocation = () => {
    setGeoError("");
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoError("Geolocation is not supported in this browser. Click the map or enter coordinates manually.");
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        const nextLat = Number(position.coords.latitude.toFixed(6));
        const nextLng = Number(position.coords.longitude.toFixed(6));
        onChangeRef.current?.({ lat: nextLat, lng: nextLng });
        if (mapRef.current) {
          mapRef.current.setView([nextLat, nextLng], 15);
        }
      },
      (err) => {
        setLocating(false);
        const msg =
          err.code === 1
            ? "Location permission denied. Click directly on the map or enter coordinates manually."
            : "Could not detect current location. Click directly on the map or enter coordinates manually.";
        setGeoError(msg);
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 },
    );
  };

  const validCoords = parseValidCoords(lat, lng);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
          <MapPin className="h-3.5 w-3.5 text-forest-800" aria-hidden="true" />
          <span>Click anywhere or drag the pin to set exact coordinates.</span>
        </p>
        <button
          type="button"
          onClick={handleUseCurrentLocation}
          disabled={locating}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-1 text-[11px] font-semibold text-forest-900 transition-colors hover:bg-forest-50 disabled:opacity-60"
        >
          <Crosshair className={`h-3.5 w-3.5 ${locating ? "animate-pulse" : ""}`} aria-hidden="true" />
          {locating ? "Locating..." : "Use my current location"}
        </button>
      </div>

      <div
        ref={containerRef}
        className={`${heightClass} w-full rounded-xl border border-border bg-stone-100 z-0`}
        aria-label={ariaLabel}
      />

      {geoError && (
        <p role="alert" className="text-xs text-urgency-red">
          {geoError}
        </p>
      )}

      <p className="text-[11px] tabular-nums text-ink-subtle">
        {validCoords
          ? `Pinned coordinates: ${validCoords[0].toFixed(6)}, ${validCoords[1].toFixed(6)}`
          : "No pin placed yet — click on the map or type latitude and longitude above."}
      </p>
    </div>
  );
}
