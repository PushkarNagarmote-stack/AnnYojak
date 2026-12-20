import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { StatusBadge } from "../components/StatusBadge";
import { UrgencyBadge } from "../components/UrgencyBadge";
import { LanguageProvider } from "../i18n/LanguageProvider";

describe("StatusBadge", () => {
  it("renders English status labels by default", () => {
    render(
      <LanguageProvider>
        <StatusBadge status="AVAILABLE" />
        <StatusBadge status="EXPIRED" />
        <StatusBadge status="DELIVERED" />
      </LanguageProvider>,
    );

    expect(screen.getByText("Available")).toBeInTheDocument();
    expect(screen.getByText("Expired")).toBeInTheDocument();
    expect(screen.getByText("Delivered")).toBeInTheDocument();
  });

  it("falls back safely for unknown statuses", () => {
    render(
      <LanguageProvider>
        <StatusBadge status="CUSTOM_STATE" />
      </LanguageProvider>,
    );

    expect(screen.getByText("CUSTOM_STATE")).toBeInTheDocument();
  });

  it("renders translated labels when Hindi or Marathi is persisted", () => {
    window.localStorage.setItem("annyojak_lang", "hi");
    const { unmount } = render(
      <LanguageProvider>
        <StatusBadge status="ACCEPTED" />
      </LanguageProvider>,
    );
    expect(screen.getByText("स्वीकृत")).toBeInTheDocument();
    unmount();

    window.localStorage.setItem("annyojak_lang", "mr");
    render(
      <LanguageProvider>
        <StatusBadge status="DELIVERED" />
      </LanguageProvider>,
    );
    expect(screen.getByText("वितरित")).toBeInTheDocument();
  });
});

describe("UrgencyBadge", () => {
  it("rounds numeric urgency score and shows non-certification disclaimer tooltip", () => {
    render(
      <LanguageProvider>
        <UrgencyBadge level="HIGH" score={67.6} />
      </LanguageProvider>,
    );

    expect(screen.getByText("High")).toBeInTheDocument();
    expect(screen.getByText("(68)")).toBeInTheDocument();
    expect(screen.getByText("High").parentElement).toHaveAttribute(
      "title",
      expect.stringContaining("not food-safety certification"),
    );
  });

  it("omits score parentheses when score is null", () => {
    render(
      <LanguageProvider>
        <UrgencyBadge level="LOW" score={null} />
      </LanguageProvider>,
    );

    expect(screen.getByText("Low")).toBeInTheDocument();
    expect(screen.queryByText(/\(\d+\)/)).not.toBeInTheDocument();
  });

  it("renders Hindi urgency label and translated disclaimer tooltip", () => {
    window.localStorage.setItem("annyojak_lang", "hi");
    render(
      <LanguageProvider>
        <UrgencyBadge level="CRITICAL" score={92} />
      </LanguageProvider>,
    );

    const badgeText = screen.getByText("अत्यावश्यक");
    expect(badgeText).toBeInTheDocument();
    expect(badgeText.parentElement).toHaveAttribute(
      "title",
      expect.stringContaining("खाद्य-सुरक्षा प्रमाणन नहीं"),
    );
  });
});
