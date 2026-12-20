import { Menu } from "lucide-react";
import { Link } from "react-router-dom";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { ThemeToggle } from "./ThemeToggle";
import { useLanguage } from "../i18n/useLanguage";
import { ROLE_META, ROLES } from "../utils/constants";

export function Header({ title, subtitle, role, isSignedIn = true, actions, onOpenMenu }) {
  const { t } = useLanguage();
  const roleMeta = ROLE_META[role] || ROLE_META[ROLES.DONOR];

  return (
    <header className="sticky top-0 z-20 flex h-[68px] shrink-0 items-center justify-between gap-4 border-b border-border bg-frame/95 px-4 backdrop-blur sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMenu}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border text-ink transition-colors hover:bg-muted lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold tracking-tight text-ink sm:text-xl">
            {title}
          </h1>
          {subtitle && (
            <p className="hidden truncate text-xs text-ink-muted sm:block">{subtitle}</p>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
        <LanguageSwitcher className="hidden sm:inline-flex" />
        <ThemeToggle className="hidden sm:inline-flex" />
        {isSignedIn && (
          <span className="hidden rounded-full bg-card-secondary px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wide text-card-fg md:inline-flex">
            {t(`role.${roleMeta.key}`)}
          </span>
        )}
        {actions}
        <Link to="/" className="btn-ghost hidden text-xs sm:inline-flex">
          {t("common.home")}
        </Link>
      </div>
    </header>
  );
}
