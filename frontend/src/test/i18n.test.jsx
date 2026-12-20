import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LanguageSwitcher } from "../components/LanguageSwitcher";
import { LanguageProvider } from "../i18n/LanguageProvider";
import { TRANSLATIONS } from "../i18n/translations";
import { useLanguage } from "../i18n/useLanguage";

function Probe() {
  const { lang, t } = useLanguage();
  return (
    <div>
      <span data-testid="lang">{lang}</span>
      <span data-testid="title">{t("pages.donorTitle")}</span>
      <span data-testid="interp">{t("role.workspace", { role: t("role.DONOR") })}</span>
      <span data-testid="missing">{t("nonexistent.key")}</span>
    </div>
  );
}

describe("i18n & LanguageSwitcher", () => {
  it("maintains exact translation key parity across EN, HI, and MR", () => {
    const enKeys = Object.keys(TRANSLATIONS.en).sort();
    expect(Object.keys(TRANSLATIONS.hi).sort()).toEqual(enKeys);
    expect(Object.keys(TRANSLATIONS.mr).sort()).toEqual(enKeys);
  });

  it("switches languages, updates document.lang, and persists to localStorage", async () => {
    const user = userEvent.setup();

    const { unmount } = render(
      <LanguageProvider>
        <LanguageSwitcher />
        <Probe />
      </LanguageProvider>,
    );

    const enBtn = screen.getByRole("button", { name: "EN" });
    const hiBtn = screen.getByRole("button", { name: "हिं" });
    const mrBtn = screen.getByRole("button", { name: "मरा" });

    expect(enBtn).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("title")).toHaveTextContent("Donor Dashboard");
    expect(screen.getByTestId("missing")).toHaveTextContent("nonexistent.key");

    await user.click(hiBtn);
    expect(hiBtn).toHaveAttribute("aria-pressed", "true");
    expect(document.documentElement.lang).toBe("hi");
    expect(window.localStorage.getItem("annyojak_lang")).toBe("hi");
    expect(screen.getByTestId("title")).toHaveTextContent("दाता डैशबोर्ड");
    expect(screen.getByTestId("interp")).toHaveTextContent("दाता वर्कस्पेस");

    await user.click(mrBtn);
    expect(mrBtn).toHaveAttribute("aria-pressed", "true");
    expect(document.documentElement.lang).toBe("mr");
    expect(window.localStorage.getItem("annyojak_lang")).toBe("mr");
    expect(screen.getByTestId("title")).toHaveTextContent("दाता डॅशबोर्ड");

    unmount();

    // Verify persistence on remount.
    render(
      <LanguageProvider>
        <Probe />
      </LanguageProvider>,
    );
    expect(screen.getByTestId("lang")).toHaveTextContent("mr");
    expect(screen.getByTestId("title")).toHaveTextContent("दाता डॅशबोर्ड");
  });
});
