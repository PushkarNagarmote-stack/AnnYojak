const LEGEND_ITEMS = [
  { key: "donor", label: "Donor Pickup Point", color: "bg-forest-900", note: "Approximate area only" },
  { key: "recipient", label: "Active Recipient NGO", color: "bg-leaf-600", note: "Accepting compatible units" },
  { key: "batch_active", label: "Active Surplus Batch", color: "bg-urgency-amber", note: "Low / Medium / High urgency" },
  { key: "batch_critical", label: "Critical Priority Batch", color: "bg-urgency-red", note: "Short remaining window" },
];

export function MapLegend() {
  return (
    <div className="card p-5">
      <h3 className="text-sm font-semibold text-ink">Map Legend</h3>
      <ul className="mt-4 space-y-3">
        {LEGEND_ITEMS.map((item) => (
          <li key={item.key} className="flex items-start gap-3">
            <span
              className={`mt-1 h-3 w-3 shrink-0 rounded-full ring-2 ring-white shadow-sm ${item.color}`}
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-medium text-ink">{item.label}</p>
              <p className="text-xs text-ink-subtle">{item.note}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
