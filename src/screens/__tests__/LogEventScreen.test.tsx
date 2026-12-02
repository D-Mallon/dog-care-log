import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import LogEventScreen from "../LogEventScreen.tsx";

const insertMock = vi.fn();

vi.mock("../../lib/supabase.ts", () => ({
  supabase: {
    from: () => ({
      insert: (...args: unknown[]) => insertMock(...args),
    }),
  },
}));

describe("LogEventScreen", () => {
  beforeEach(() => {
    insertMock.mockReset();
    insertMock.mockResolvedValue({ error: null });
  });

  it("rejects an event dated in the future", async () => {
    const onSubmitEvent = vi.fn();

    render(
      <LogEventScreen
        selectedDogId="dog-1"
        onSubmitEvent={onSubmitEvent}
        userIdInDB="user-1"
      />,
    );

    fireEvent.click(screen.getByText("Fed").closest("label")!);
    const dateInput = screen.getByLabelText(/when did it happen/i);
    fireEvent.change(dateInput, {
      target: { value: "2999-01-01T00:00" },
    });
    expect(dateInput).toHaveValue("2999-01-01T00:00");

    fireEvent.submit(dateInput.closest("form")!);

    expect(
      await screen.findByText(/cannot be logged in the future/i),
    ).toBeInTheDocument();
    expect(onSubmitEvent).not.toHaveBeenCalled();
  });

  it("keeps the submit button disabled until an event type is chosen", () => {
    render(
      <LogEventScreen
        selectedDogId="dog-1"
        onSubmitEvent={vi.fn()}
        userIdInDB="user-1"
      />,
    );

    expect(
      screen.getByRole("button", { name: /save event/i }),
    ).toBeDisabled();
  });

  it("shows an error and keeps Save disabled when no dog is selected", async () => {
    const onSubmitEvent = vi.fn();

    render(
      <LogEventScreen
        selectedDogId={null}
        onSubmitEvent={onSubmitEvent}
        userIdInDB="user-1"
      />,
    );

    fireEvent.click(screen.getByText("Fed").closest("label")!);
    const submitButton = screen.getByRole("button", { name: /save event/i });
    expect(submitButton).toBeDisabled();

    fireEvent.submit(submitButton.closest("form")!);

    expect(
      await screen.findByText(/choose a dog before logging an event/i),
    ).toBeInTheDocument();
    expect(insertMock).not.toHaveBeenCalled();
    expect(onSubmitEvent).not.toHaveBeenCalled();
  });

  it("persists isAccident=true when logging a toilet accident without subtypes", async () => {
    const onSubmitEvent = vi.fn();

    render(
      <LogEventScreen
        selectedDogId="dog-1"
        onSubmitEvent={onSubmitEvent}
        userIdInDB="user-1"
      />,
    );

    fireEvent.click(screen.getByText("Toilet").closest("label")!);
    fireEvent.click(screen.getByRole("button", { name: /accident/i }));
    fireEvent.click(screen.getByRole("button", { name: /save event/i }));

    await waitFor(() => {
      expect(insertMock).toHaveBeenCalledTimes(1);
    });

    expect(insertMock).toHaveBeenCalledWith(
      expect.objectContaining({
        dogId: "dog-1",
        type: "toilet",
        isAccident: true,
        pottyOutcome: "accident",
      }),
    );
    expect(onSubmitEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "toilet",
        isAccident: true,
        pottyOutcome: "accident",
      }),
    );
  });

  it("shows the selected dog name and lets multi-dog households switch dogs", () => {
    const onSelectDog = vi.fn();

    render(
      <LogEventScreen
        selectedDogId="dog-1"
        dogs={[
          { dogId: "dog-1", dogName: "Milo", householdId: "h1", dogImage: "" },
          { dogId: "dog-2", dogName: "Luna", householdId: "h1", dogImage: "" },
        ]}
        onSelectDog={onSelectDog}
        onSubmitEvent={vi.fn()}
        userIdInDB="user-1"
      />,
    );

    expect(
      screen.getByRole("heading", { name: /log care for milo/i }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /luna/i }));
    expect(onSelectDog).toHaveBeenCalledWith("dog-2");
  });
});
