import { useEffect } from "react";
import { NavLink } from "react-router-dom";
import { X } from "lucide-react";
import { Sidebar } from "./Sidebar";
import { getNavIcon } from "./navIcons";
import { useLanguage } from "../i18n/useLanguage";
import { NAV_ITEMS_BY_ROLE, ROLES } from "../utils/constants";

export function MobileDrawer({
  open,
  onClose,
  role,
  session,
  health,
  onRefreshHealth,
  onSwitchRole,
  onRequestSignOut,
}) {
  useEffect(() => {
    if (!open) return;
    function onKeyDown(event) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Mobile navigation">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-4 z-20 rounded-full p-1.5 text-ink-muted transition-colors hover:bg-muted hover:text-ink"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
        <Sidebar
          role={role}
          session={session}
          health={health}
          onRefreshHealth={onRefreshHealth}
          onSwitchRole={(nextRole) => {
            onSwitchRole(nextRole);
            onClose();
          }}
          onRequestSignOut={() => {
            onClose();
            onRequestSignOut();
          }}
          onNavigate={onClose}
          className="w-full"
        />
      </div>
    </div>
  );
}

export function MobileBottomNav({ role }) {
  const { t } = useLanguage();
  const items = (NAV_ITEMS_BY_ROLE[role] || NAV_ITEMS_BY_ROLE[ROLES.DONOR]).slice(0, 4);

  return (
    <nav
      aria-label="Quick mobile navigation"
      className="fixed inset-x-0 bottom-0 z-20 grid border-t border-border bg-frame/95 backdrop-blur lg:hidden"
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
    >
      {items.map((item) => {
        const Icon = getNavIcon(item.icon);
        const label = item.shortLabelKey
          ? t(item.shortLabelKey)
          : item.labelKey
            ? t(item.labelKey)
            : item.label.replace("New Surplus ", "New ");
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 px-1 py-2.5 text-[11px] font-medium transition-colors ${
                isActive ? "text-ink" : "text-ink-muted hover:text-ink"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                    isActive ? "bg-accent-lime text-neutral-950" : ""
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="max-w-full truncate">{label}</span>
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );
}
