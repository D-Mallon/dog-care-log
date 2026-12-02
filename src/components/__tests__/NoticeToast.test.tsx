import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import NoticeToast from "../NoticeToast.tsx";

describe("NoticeToast", () => {
  it("renders an optional action button and calls it when clicked", () => {
    const onAction = vi.fn();
    const onDismiss = vi.fn();

    render(
      <NoticeToast
        message="Logged Fed for Milo."
        actionLabel="Undo"
        onAction={onAction}
        onDismiss={onDismiss}
      />,
    );

    expect(screen.getByText("Logged Fed for Milo.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });
});
