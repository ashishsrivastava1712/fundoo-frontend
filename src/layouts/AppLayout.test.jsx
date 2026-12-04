import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useOutletContext } from "react-router-dom";

const mocks = vi.hoisted(() => ({
    getAllLabels: vi.fn(),
    createLabel: vi.fn(),
    updateLabel: vi.fn(),
    deleteLabel: vi.fn(),
    getCurrentUser: vi.fn(),
    logoutUser: vi.fn(),
    removeToken: vi.fn(),
    useReminderAlarm: vi.fn()
}));

vi.mock("../services/labelService", () => ({
    getAllLabels: mocks.getAllLabels,
    createLabel: mocks.createLabel,
    updateLabel: mocks.updateLabel,
    deleteLabel: mocks.deleteLabel
}));

vi.mock("../services/authService", () => ({
    getCurrentUser: mocks.getCurrentUser,
    logoutUser: mocks.logoutUser
}));

vi.mock("../utils/token", () => ({
    removeToken: mocks.removeToken
}));

vi.mock("../hooks/useReminderAlarm", () => ({
    useReminderAlarm: mocks.useReminderAlarm
}));

import AppLayout from "./AppLayout";

function ContextProbe() {
    const { searchQuery, selectedLabel, labels, notify } = useOutletContext();
    return (
        <div>
            <span data-testid="probe-search">{searchQuery}</span>
            <span data-testid="probe-selected">{String(selectedLabel)}</span>
            <span data-testid="probe-labels">{labels.map((l) => l.name).join(",")}</span>
            <button type="button" onClick={() => notify("Custom toast", "success")}>
                Trigger Toast
            </button>
        </div>
    );
}

function renderAppLayout() {
    return render(
        <MemoryRouter initialEntries={["/dashboard"]}>
            <Routes>
                <Route path="/login" element={<div>Login Page</div>} />
                <Route path="/" element={<AppLayout />}>
                    <Route path="dashboard" element={<ContextProbe />} />
                </Route>
            </Routes>
        </MemoryRouter>
    );
}

describe("AppLayout", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.getAllLabels.mockResolvedValue([
            { id: 1, name: "Work" },
            { id: 2, name: "Personal" }
        ]);
        mocks.getCurrentUser.mockResolvedValue({
            firstName: "Ashish",
            email: "ashish@example.com"
        });
        mocks.logoutUser.mockResolvedValue({ message: "Logged out" });
        mocks.deleteLabel.mockResolvedValue(undefined);
        mocks.useReminderAlarm.mockReturnValue({
            activeAlarm: null,
            dismissAlarm: vi.fn()
        });
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("loads user profile and labels, passes search query through outlet context", async () => {
        const user = userEvent.setup();
        renderAppLayout();

        expect(await screen.findByTestId("probe-labels")).toHaveTextContent("Work,Personal");
        expect(screen.getByRole("button", { name: "Account menu" })).toHaveTextContent("A");

        await user.type(screen.getByLabelText("Search notes"), "meeting");
        expect(screen.getByTestId("probe-search")).toHaveTextContent("meeting");
    });

    it("opens account menu, displays user details, and logs out cleanly", async () => {
        const user = userEvent.setup();
        renderAppLayout();

        const avatarBtn = await screen.findByRole("button", { name: "Account menu" });
        await waitFor(() => expect(avatarBtn).toHaveTextContent("A"));

        await user.click(avatarBtn);
        expect(screen.getByRole("menu")).toBeInTheDocument();
        expect(screen.getByText("Ashish")).toBeInTheDocument();
        expect(screen.getByText("ashish@example.com")).toBeInTheDocument();

        const menuLogout = screen.getByRole("menu").querySelector("button");
        await user.click(menuLogout);

        await waitFor(() => {
            expect(mocks.logoutUser).toHaveBeenCalledTimes(1);
            expect(mocks.removeToken).toHaveBeenCalledTimes(1);
            expect(screen.getByText("Login Page")).toBeInTheDocument();
        });
    });

    it("clears token and redirects to /login even if logout API fails", async () => {
        mocks.logoutUser.mockRejectedValueOnce(new Error("Network error"));
        const user = userEvent.setup();
        renderAppLayout();

        await screen.findByTestId("probe-labels");
        await user.click(screen.getByRole("button", { name: /Logout/ }));

        await waitFor(() => {
            expect(mocks.removeToken).toHaveBeenCalledTimes(1);
            expect(screen.getByText("Login Page")).toBeInTheDocument();
        });
    });

    it("deletes a selected label, clears selectedLabel, and shows toast", async () => {
        const user = userEvent.setup();
        renderAppLayout();

        await screen.findByTestId("probe-labels");
        await user.click(screen.getByRole("button", { name: /🏷️\s*Work/ }));
        expect(screen.getByTestId("probe-selected")).toHaveTextContent("1");

        mocks.getAllLabels.mockResolvedValueOnce([{ id: 2, name: "Personal" }]);
        await user.click(screen.getByRole("button", { name: "Delete Work" }));

        await waitFor(() => {
            expect(mocks.deleteLabel).toHaveBeenCalledWith(1);
            expect(screen.getByTestId("probe-selected")).toHaveTextContent("null");
            expect(screen.getByRole("status")).toHaveTextContent("Label deleted successfully!");
        });
    });

    it("shows error toast if profile loading fails", async () => {
        mocks.getCurrentUser.mockRejectedValueOnce(new Error("Unauthorized"));
        renderAppLayout();

        expect(await screen.findByRole("status")).toHaveTextContent(
            "Failed to load your profile."
        );
    });

    it("toggles mobile sidebar and scrim, and renders AlarmModal when alarm is active", async () => {
        const dismissAlarm = vi.fn();
        mocks.useReminderAlarm.mockReturnValue({
            activeAlarm: {
                id: 9,
                title: "Doctor Appointment",
                description: "Clinic visit",
                time: "03:00 PM"
            },
            dismissAlarm
        });

        const user = userEvent.setup();
        const { container } = renderAppLayout();

        expect(screen.getByRole("dialog")).toBeInTheDocument();
        expect(screen.getByText("Doctor Appointment")).toBeInTheDocument();

        await user.click(screen.getByRole("button", { name: "Dismiss Alarm" }));
        expect(dismissAlarm).toHaveBeenCalledTimes(1);

        await user.click(screen.getByRole("button", { name: "Open navigation" }));
        expect(container.querySelector(".scrim.visible")).toBeInTheDocument();

        await user.click(container.querySelector(".scrim.visible"));
        expect(container.querySelector(".scrim.visible")).toBeNull();
    });
});
