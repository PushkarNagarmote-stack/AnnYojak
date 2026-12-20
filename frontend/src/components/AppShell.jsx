import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { MobileBottomNav, MobileDrawer } from "./MobileNav";
import { ConfirmDialog } from "./ConfirmDialog";
import { useAuth } from "../context/useAuth";
import { useToast } from "../context/useToast";
import { getHealthStatus } from "../services/api";
import { ROLE_META, ROLES } from "../utils/constants";

export function AppShell({ title, subtitle, defaultRole = ROLES.DONOR, actions, children }) {
  const navigate = useNavigate();
  const { session, loginDemo, signOut } = useAuth();
  const { showToast } = useToast();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [health, setHealth] = useState({ loading: true, status: "loading" });

  const activeRole = session?.role || defaultRole;

  const refreshHealth = useCallback(async () => {
    setHealth((prev) => ({ ...prev, loading: true }));
    try {
      const data = await getHealthStatus();
      setHealth({
        loading: false,
        status: data?.status === "ok" ? "ok" : "degraded",
        database: data?.database?.database,
      });
    } catch {
      setHealth({ loading: false, status: "offline" });
    }
  }, []);

  useEffect(() => {
    refreshHealth();
  }, [refreshHealth]);

  const handleSwitchRole = useCallback(
    async (nextRole) => {
      const result = await loginDemo(nextRole);
      if (result.ok) {
        showToast({
          title: `Switched to ${result.user.organization_name}`,
          message: `Active role: ${ROLE_META[nextRole].label} (demo JWT).`,
          tone: "info",
        });
        navigate(ROLE_META[nextRole].homePath);
      } else {
        showToast({ title: "Role switch unavailable", message: result.error, tone: "error" });
      }
    },
    [loginDemo, navigate, showToast],
  );

  const handleConfirmSignOut = useCallback(() => {
    setSignOutOpen(false);
    signOut();
    showToast({ title: "Exited workspace", message: "Preview session cleared.", tone: "success" });
    navigate("/");
  }, [navigate, showToast, signOut]);

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-forest-900 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <div className="flex min-h-screen">
        <div className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-[256px] lg:flex-col">
          <Sidebar
            role={activeRole}
            session={session}
            health={health}
            onRefreshHealth={refreshHealth}
            onSwitchRole={handleSwitchRole}
            onRequestSignOut={() => setSignOutOpen(true)}
            className="w-full"
          />
        </div>

        <MobileDrawer
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          role={activeRole}
          session={session}
          health={health}
          onRefreshHealth={refreshHealth}
          onSwitchRole={handleSwitchRole}
          onRequestSignOut={() => setSignOutOpen(true)}
        />

        <div className="flex min-w-0 flex-1 flex-col lg:pl-[256px]">
          <Header
            title={title}
            subtitle={subtitle}
            role={activeRole}
            isSignedIn={Boolean(session?.id || session?.role)}
            actions={actions}
            onOpenMenu={() => setDrawerOpen(true)}
          />
          <main
            id="main-content"
            className="flex-1 px-4 pb-24 pt-6 sm:px-6 lg:px-8 lg:pb-10"
          >
            <div className="mx-auto w-full max-w-6xl space-y-6">{children}</div>
          </main>
        </div>
      </div>

      <MobileBottomNav role={activeRole} />

      <ConfirmDialog
        open={signOutOpen}
        title="Exit workspace?"
        description="This clears your current AnnYojak session token and returns you to the home page."
        confirmLabel="Exit Workspace"
        cancelLabel="Stay Here"
        tone="danger"
        onConfirm={handleConfirmSignOut}
        onCancel={() => setSignOutOpen(false)}
      />
    </div>
  );
}
