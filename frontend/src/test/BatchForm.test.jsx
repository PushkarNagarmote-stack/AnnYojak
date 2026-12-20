import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BatchForm } from "../features/donor/BatchForm";
import * as api from "../services/api";

vi.mock("../services/api", () => ({
  getUrgencyRules: vi.fn(),
  parseListingWithAi: vi.fn(),
}));

vi.mock("../features/map/LocationPickerMap", () => ({
  LocationPickerMap: ({ lat, lng, onChange }) => (
    <button
      type="button"
      data-testid="mock-map-picker"
      onClick={() => onChange({ lat: 18.53, lng: 73.85 })}
    >
      Mock Map ({lat},{lng})
    </button>
  ),
}));

describe("BatchForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.getUrgencyRules.mockResolvedValue({
      category_windows_minutes: { cooked_meals: 360, bakery: 1440, dairy: 720, produce: 2160, packaged_dry: 4320 },
      storage_urgency_multipliers: { ambient: 1.2, hot_held: 1.0, chilled: 0.9, frozen: 0.75 },
    });
  });

  it("blocks invalid submission and shows inline validation errors", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<BatchForm mode="create" onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText(/quantity/i), "-5");
    await user.type(screen.getByLabelText(/optional image url/i), "javascript:alert(1)");
    await user.click(screen.getByRole("button", { name: /publish surplus batch/i }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("Food name is required.")).toBeInTheDocument();
    expect(screen.getByText("Quantity must be a positive number.")).toBeInTheDocument();
    expect(screen.getByText("Pickup address label is required.")).toBeInTheDocument();
    expect(screen.getByText("Latitude must be between -90 and 90.")).toBeInTheDocument();
    expect(screen.getByText("Longitude must be between -180 and 180.")).toBeInTheDocument();
    expect(
      screen.getByText("Image URL must start with http:// or https://."),
    ).toBeInTheDocument();
  });

  it("submits normalized payload when form fields are valid", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <BatchForm
        mode="create"
        defaultLocation={{
          address_label: "FC Road, Pune",
          lat: 18.5284,
          lng: 73.8412,
        }}
        onSubmit={onSubmit}
      />,
    );

    await user.type(screen.getByLabelText(/food name/i), "  Veg Biryani Trays  ");
    await user.type(screen.getByLabelText(/quantity/i), "80");
    await user.click(screen.getByRole("button", { name: /publish surplus batch/i }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    const payload = onSubmit.mock.calls[0][0];
    expect(payload.food_name).toBe("Veg Biryani Trays");
    expect(payload.quantity).toBe(80);
    expect(payload.unit).toBe("meals");
    expect(payload.category).toBe("cooked_meals");
    expect(payload.pickup_location).toEqual({
      address_label: "FC Road, Pune",
      lat: 18.5284,
      lng: 73.8412,
    });
    expect(payload.prepared_at).toMatch(/Z$/);
    expect(payload.safe_until).toMatch(/Z$/);
    expect(payload.image_url).toBeNull();
  });

  it("renders server errors and field errors", () => {
    render(
      <BatchForm
        mode="create"
        serverError="Validation failed on server."
        serverFields={{ quantity: "Exceeds limit." }}
        onSubmit={vi.fn()}
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Validation failed on server.");
    expect(screen.getByText("Exceeds limit.")).toBeInTheDocument();
  });

  it("parses AI note into draft fields without auto-submitting", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    api.parseListingWithAi.mockResolvedValue({
      provider: "gemini",
      fallback: false,
      disclaimer: "Please verify all parsed fields before publishing.",
      warnings: [],
      draft: {
        food_name: "Chilled Veg Sandwiches",
        category: "bakery",
        quantity: 45,
        unit: "packs",
        storage_condition: "chilled",
        storage_temperature_c: 4,
      },
    });

    render(<BatchForm mode="create" onSubmit={onSubmit} />);

    await user.click(screen.getByRole("button", { name: /parse into draft/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/at least a short sentence/i);
    expect(api.parseListingWithAi).not.toHaveBeenCalled();

    await user.type(
      screen.getByLabelText(/describe surplus food/i),
      "45 packs chilled veg sandwiches at 4C",
    );
    await user.click(screen.getByRole("button", { name: /parse into draft/i }));

    await waitFor(() =>
      expect(screen.getByLabelText(/food name/i)).toHaveValue("Chilled Veg Sandwiches"),
    );
    expect(screen.getByLabelText(/quantity/i)).toHaveValue(45);
    expect(screen.getByLabelText(/unit/i)).toHaveValue("packs");
    expect(screen.getByLabelText(/storage condition/i)).toHaveValue("chilled");
    expect(screen.getByText("AI draft (gemini)")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
