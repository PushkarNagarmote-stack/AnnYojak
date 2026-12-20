import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { BrandLogo } from "../components/BrandLogo";
import { SplitCtaButton } from "../components/SplitCtaButton";
import { ThemeToggle } from "../components/ThemeToggle";
import { ViewportFrame } from "../components/ViewportFrame";

export function NotFoundPage() {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-12 text-center">
      <ViewportFrame />
      <div className="card max-w-md rounded-3xl p-8 sm:p-10">
        <div className="flex justify-center">
          <BrandLogo size="md" />
        </div>
        <p className="mt-8 inline-flex rounded-full bg-accent-lime px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-widest text-neutral-950">
          404 · Not Found
        </p>
        <h1 className="mt-4 text-3xl font-semibold tracking-[-0.025em] text-ink">
          This rescue route does not exist
        </h1>
        <p className="mt-2.5 text-sm leading-6 text-ink-muted">
          Check the URL or return to the AnnYojak home page to pick a valid workspace.
        </p>
        <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <SplitCtaButton to="/">Back to Home</SplitCtaButton>
          <Link to="/login" className="btn-secondary">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Open Sign-In
          </Link>
        </div>
      </div>
      <ThemeToggle floating />
    </main>
  );
}
