import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AlarmModal from "./AlarmModal";

describe("AlarmModal", () => {
    it("renders nothing when alarm is null or undefined", () => {
        const { container } = render(<AlarmModal alarm={null} onDismiss={vi.fn()} />);

        expect(container).toBeEmptyDOMElement();
    });

    it("displays alarm time, title, description and invokes onDismiss", async () => {
        const user = userEvent.setup();
        const onDismiss = vi.fn();
        const alarm = {
            id: 1,
            title: "Project Review",
            description: "Prepare slides for Q4",
            time: "10:30 AM"
        };

        render(<AlarmModal alarm={alarm} onDismiss={onDismiss} />);

        const dialog = screen.getByRole("dialog");
        expect(dialog).toHaveAttribute("aria-modal", "true");
        expect(screen.getByText("Reminder Alert!")).toBeInTheDocument();
        expect(screen.getByText("10:30 AM")).toBeInTheDocument();
        expect(screen.getByText("Project Review")).toBeInTheDocument();
        expect(screen.getByText("Prepare slides for Q4")).toBeInTheDocument();

        const dismissBtn = screen.getByRole("button", { name: "Dismiss Alarm" });
        await user.click(dismissBtn);

        expect(onDismiss).toHaveBeenCalledTimes(1);
    });

    it("omits description paragraph when alarm has no description", () => {
        const alarm = {
            id: 2,
            title: "Quick Note",
            description: "",
            time: "09:00 AM"
        };

        const { container } = render(<AlarmModal alarm={alarm} onDismiss={vi.fn()} />);

        expect(screen.getByText("Quick Note")).toBeInTheDocument();
        expect(container.querySelector(".alarm-body p")).toBeNull();
    });
});
