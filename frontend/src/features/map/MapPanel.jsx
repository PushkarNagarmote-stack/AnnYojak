import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const DEFAULT_CENTER = [18.5284, 73.8567]; // Pune city center fallback

function makeDotIcon(bgColor, size = 16, border = "#ffffff", label = "") {
  return L.divIcon({
    className: "annyojak-map-marker",
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${bgColor};border:2.5px solid ${border};box-shadow:0 2px 6px rgba(0,0,0,0.28);display:flex;align-items:center;justify-content:center;color:#fff;font-size:9px;font-weight:700;">${label}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function MapPanel({ donors = [], recipients = [], batches = [], onSelectItem }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);
  const onSelectRef = useRef(onSelectItem);

  useEffect(() => {
    onSelectRef.current = onSelectItem;
  }, [onSelectItem]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: DEFAULT_CENTER,
      zoom: 12,
      scrollWheelZoom: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 18,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = layerGroupRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();
    const bounds = [];

    donors.forEach((donor) => {
      if (typeof donor.lat !== "number" || typeof donor.lng !== "number") return;
      const marker = L.marker([donor.lat, donor.lng], {
        icon: makeDotIcon("#14532d", 20, "#ffffff", "D"),
      });
      marker.bindTooltip(`${donor.organization_name} (Donor)`, { direction: "top" });
      marker.bindPopup(
        `<strong>${escapeHtml(donor.organization_name)}</strong><br/><span>Donor · ${escapeHtml(donor.address_label || "Pune")}</span>`,
      );
      marker.on("click", () => onSelectRef.current?.({ type: "donor", data: donor }));
      marker.addTo(layerGroup);
      bounds.push([donor.lat, donor.lng]);
    });

    recipients.forEach((rec) => {
      if (typeof rec.lat !== "number" || typeof rec.lng !== "number") return;
      const color = rec.collection_available ? "#16a34a" : "#64748b";
      const marker = L.marker([rec.lat, rec.lng], {
        icon: makeDotIcon(color, 18, "#ffffff", "N"),
      });
      marker.bindTooltip(`${rec.organization_name} (Recipient)`, { direction: "top" });
      marker.bindPopup(
        `<strong>${escapeHtml(rec.organization_name)}</strong><br/><span>NGO · ${escapeHtml(rec.capacity_available ?? "—")} ${escapeHtml(rec.capacity_unit || "")} available</span>`,
      );
      marker.on("click", () => onSelectRef.current?.({ type: "recipient", data: rec }));
      marker.addTo(layerGroup);
      bounds.push([rec.lat, rec.lng]);
    });

    batches.forEach((batch) => {
      const lat = batch.pickup_location?.lat;
      const lng = batch.pickup_location?.lng;
      if (typeof lat !== "number" || typeof lng !== "number") return;
      // Slight deterministic visual offset so batch pins remain clickable over donor HQ pins.
      const offsetLat = lat + 0.00075;
      const offsetLng = lng + 0.00075;
      const isCritical = batch.urgency_level === "CRITICAL";
      const marker = L.marker([offsetLat, offsetLng], {
        icon: makeDotIcon(isCritical ? "#b91c1c" : "#d97706", 20, "#fff8eb", "B"),
      });
      marker.bindTooltip(`${batch.food_name} (${batch.urgency_level || batch.status})`, {
        direction: "top",
      });
      marker.bindPopup(
        `<strong>${escapeHtml(batch.food_name)}</strong><br/><span>${escapeHtml(batch.quantity)} ${escapeHtml(batch.unit)} · ${escapeHtml(batch.urgency_level || "ACTIVE")}</span>`,
      );
      marker.on("click", () => onSelectRef.current?.({ type: "batch", data: batch }));
      marker.addTo(layerGroup);
      bounds.push([offsetLat, offsetLng]);
    });

    if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 13 });
    } else {
      map.setView(DEFAULT_CENTER, 12);
    }
  }, [donors, recipients, batches]);

  return (
    <div
      ref={containerRef}
      className="h-[440px] w-full rounded-2xl border border-border bg-stone-100 shadow-card z-0"
      aria-label="Interactive AnnYojak rescue map showing donors, recipients, and active surplus batches"
    />
  );
}
