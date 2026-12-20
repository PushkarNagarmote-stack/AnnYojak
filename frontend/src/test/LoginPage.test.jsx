import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { ToastProvider } from "../context/ToastContext";
import { LanguageProvider } from "../i18n/LanguageProvider";
import { LoginPage } from "../pages/LoginPage";

const mockLogin = vi.fn();
const mockRegister = vi.fn();
const mockLoginDemo = vi.fn();

vi.mock("../context/useAuth", () => ({
  useAuth: () => ({
    login: mockLogin,
    register: mockRegister,
    loginDemo: mockLoginDemo,
  }),
}));

vi.mock("../features/map/LocationPickerMap", () => ({
  LocationPickerMap: () => <div data-testid="mock-signup-map">Mock Map</div>,
}));

function renderLogin(initialEntry = "/login") {
  return render(
    <LanguageProvider>
      <ToastProvider>
        <MemoryRouter initialEntries={[initialEntry]}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/donor" element={<div>Donor Home</div>} />
            <Route path="/recipient" element={<div>Recipient Home</div>} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    </LanguageProvider>,
  );
}

describe("LoginPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("switches between Sign In and Sign Up tabs and never offers ADMIN self-registration", async () => {
    const user = userEvent.setup();
    renderLogin("/login");

    expect(screen.getByRole("heading", { name: /sign in to annyojak/i })).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /sign up/i }));
    expect(
      screen.getByRole("heading", { name: /create your organization account/i }),
    ).toBeInTheDocument();

    const roleRadios = screen.getAllByRole("radio");
    expect(roleRadios).toHaveLength(2);
    expect(screen.getByRole("radio", { name: /donor/i })).toBeChecked();
    expect(screen.getByRole("radio", { name: /recipient/i })).not.toBeChecked();
    expect(screen.queryByRole("radio", { name: /admin/i })).not.toBeInTheDocument();
  });

  it("opens directly in register mode and validates password & capacity rules", async () => {
    const user = userEvent.setup();
    renderLogin("/login?mode=register&role=RECIPIENT");

    expect(screen.getByRole("radio", { name: /recipient/i })).toBeChecked();

    await user.type(screen.getByLabelText(/contact person name/i), "Asha Rao");
    await user.type(screen.getByLabelText(/organization name/i), "Care Kitchen");
    await user.type(screen.getByLabelText(/work email/i), "asha@care.org");
    await user.type(screen.getByLabelText(/^password \(min 8 chars\)/i), "short");
    await user.type(screen.getByLabelText(/confirm password/i), "mismatch");
    await user.type(screen.getByLabelText(/address \/ area label/i), "Kothrud, Pune");

    const availInput = screen.getByLabelText(/^available now/i);
    await user.clear(availInput);
    await user.type(availInput, "250");

    await user.click(screen.getByRole("button", { name: /create recipient ngo account/i }));

    expect(mockRegister).not.toHaveBeenCalled();
    expect(screen.getByText("Password must be at least 8 characters.")).toBeInTheDocument();
    expect(screen.getByText("Passwords do not match.")).toBeInTheDocument();
    expect(
      screen.getByText("Available capacity cannot exceed total capacity."),
    ).toBeInTheDocument();
  });

  it("submits valid donor registration and navigates to /donor", async () => {
    const user = userEvent.setup();
    mockRegister.mockResolvedValue({
      ok: true,
      user: {
        role: "DONOR",
        organization_name: "Green Plate Kitchen",
        name: "Anjali Kulkarni",
      },
    });

    renderLogin("/login?mode=register");

    await user.type(screen.getByLabelText(/contact person name/i), "Anjali Kulkarni");
    await user.type(screen.getByLabelText(/organization name/i), "Green Plate Kitchen");
    await user.type(screen.getByLabelText(/work email/i), "  Anjali@GreenPlate.org ");
    await user.type(screen.getByLabelText(/^password \(min 8 chars\)/i), "SafePass123!");
    await user.type(screen.getByLabelText(/confirm password/i), "SafePass123!");
    await user.type(screen.getByLabelText(/address \/ area label/i), "Erandwane, Pune");

    await user.click(screen.getByRole("button", { name: /create donor account/i }));

    await waitFor(() => expect(mockRegister).toHaveBeenCalledTimes(1));
    expect(mockRegister).toHaveBeenCalledWith(
      expect.objectContaining({
        role: "DONOR",
        name: "Anjali Kulkarni",
        organization_name: "Green Plate Kitchen",
        email: "anjali@greenplate.org",
        location: {
          address_label: "Erandwane, Pune",
          lat: 18.5284,
          lng: 73.8567,
        },
      }),
    );
    expect(await screen.findByText("Donor Home")).toBeInTheDocument();
  });
});
