import { NavLink, Link } from "react-router-dom";
import { LogIn, LogOut, RefreshCw, Repeat } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { ThemeToggle } from "./ThemeToggle";
import { getNavIcon } from "./navIcons";
import { useLanguage } from "../i18n/useLanguage";
import { IS_DEMO_MODE, NAV_ITEMS_BY_ROLE, ROLE_META, ROLES } from "../utils/constants";

export function Sidebar({
  role,
  session,
  health,
  onRefreshHealth,
  onSwitchRole,
  onRequestSignOut,
  onNavigate,
  className = "",
}) {
  const { t } = useLanguage();
  const navItems = NAV_ITEMS_BY_ROLE[role] || NAV_ITEMS_BY_ROLE[ROLES.DONOR];
  const roleMeta = ROLE_META[role] || ROLE_META[ROLES.DONOR];
  const isSignedIn = Boolean(session?.id || session?.role);

  return (
    <aside
      className={`flex h-full flex-col border-r border-border bg-frame ${className}`}
      aria-label="Primary navigation"
    >
      <div className="flex h-[68px] shrink-0 items-center border-b border-border px-5">
        <Link to="/" onClick={onNavigate} className="rounded-lg">
          <BrandLogo size="sm" />
        </Link>
      </div>

      <div className="border-b border-border px-4 py-4">
        {isSignedIn ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center rounded-full bg-accent-lime px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-950">
                {t("role.workspace", { role: t(`role.${roleMeta.key}`) })}
              </span>
              {session?.is_demo && (
                <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  {t("common.demo")}
                </span>
              )}
            </div>
            <p className="mt-2 truncate text-sm font-semibold text-ink">
              {session?.organization_name || "—"}
            </p>
            <p className="truncate text-xs text-ink-muted">{session?.name || "—"}</p>
          </>
        ) : (
          <>
            <span className="inline-flex items-center rounded-full border border-border bg-canvas px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
              Signed Out
            </span>
            <p className="mt-2 text-sm font-semibold text-ink">Guest Preview</p>
            <p className="text-xs text-ink-muted">Sign in to access your workspace</p>
          </>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navItems.map((item) => {
          const Icon = getNavIcon(item.icon);
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-ink text-frame shadow-sm"
                    : "text-ink-muted hover:bg-muted hover:text-ink"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`h-4 w-4 shrink-0 ${isActive ? "text-accent-lime" : ""}`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.labelKey ? t(item.labelKey) : item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="space-y-3 border-t border-border p-3.5">
        <div className="flex items-center justify-center gap-2 sm:hidden">
          <LanguageSwitcher />
          <ThemeToggle />
        </div>

        <div className="flex items-center justify-between rounded-xl border border-border bg-canvas px-3 py-2">
          <div className="min-w-0">
            <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-ink-muted">
              {t("common.apiMongo")}
            </p>
            <div className="mt-0.5 flex items-center gap-1.5">
              <span
                className={`h-2 w-2 rounded-full ${
                  health.loading
                    ? "bg-neutral-400"
                    : health.status === "ok"
                      ? "bg-accent-lime"
                      : health.status === "degraded"
                        ? "bg-urgency-amber"
                        : "bg-urgency-red"
                }`}
                aria-hidden="true"
              />
              <span className="truncate text-xs font-medium text-ink">
                {health.loading
                  ? t("common.checking")
                  : health.status === "ok"
                    ? t("common.online")
                    : health.status === "degraded"
                      ? t("common.dbDisconnected")
                      : t("common.apiOffline")}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onRefreshHealth}
            className="rounded-full p-1.5 text-ink-muted transition-colors hover:bg-muted hover:text-ink"
            aria-label="Refresh API status"
            title="Refresh API status"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${health.loading ? "animate-spin" : ""}`} />
          </button>
        </div>

        {IS_DEMO_MODE && isSignedIn && (
          <div className="rounded-xl border border-border bg-canvas p-2.5">
            <div className="mb-1.5 flex items-center gap-1.5 px-1 font-mono text-[10px] font-medium uppercase tracking-wider text-ink-muted">
              <Repeat className="h-3 w-3" aria-hidden="true" />
              <span>{t("common.demoRoleSwitch")}</span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              {Object.values(ROLES).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => onSwitchRole(r)}
                  className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors ${
                    role === r
                      ? "bg-accent-lime text-neutral-950"
                      : "border border-border bg-frame text-ink-muted hover:text-ink"
                  }`}
                >
                  {t(`role.${r}`)}
                </button>
              ))}
            </div>
          </div>
        )}

        {isSignedIn ? (
          <button
            type="button"
            onClick={onRequestSignOut}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-frame px-3 py-2 text-xs font-semibold text-ink-muted transition-colors hover:bg-muted hover:text-ink"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            {t("common.exitWorkspace")}
          </button>
        ) : (
          <Link
            to="/login"
            onClick={onNavigate}
            className="btn-primary w-full py-2 text-xs"
          >
            <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
            {t("common.signIn")}
          </Link>
        )}
      </div>
    </aside>
  );
}
