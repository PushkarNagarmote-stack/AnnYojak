import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Package } from "lucide-react";
import { EmptyState } from "../components/EmptyState";
import { ErrorPanel } from "../components/ErrorPanel";

describe("ErrorPanel", () => {
  it("renders accessible alert with title, message, and retry handler", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();

    render(
      <ErrorPanel
        title="Unable to load batches"
        message="Network request failed."
        onRetry={onRetry}
      />,
    );

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByText("Unable to load batches")).toBeInTheDocument();
    expect(screen.getByText("Network request failed.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /retry/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("omits Retry button when onRetry is not supplied", () => {
    render(<ErrorPanel message="Forbidden" />);

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByText("Something went wrong")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /retry/i })).not.toBeInTheDocument();
  });
});

describe("EmptyState", () => {
  it("renders heading, description, icon wrapper, and action button", async () => {
    const user = userEvent.setup();
    const onCreate = vi.fn();

    render(
      <EmptyState
        icon={Package}
        title="No surplus batches yet"
        description="Create your first listing."
        action={
          <button type="button" onClick={onCreate}>
            Create First Batch
          </button>
        }
      />,
    );

    expect(screen.getByText("No surplus batches yet")).toBeInTheDocument();
    expect(screen.getByText("Create your first listing.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Create First Batch" }));
    expect(onCreate).toHaveBeenCalledTimes(1);
  });
});
