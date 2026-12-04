import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("./router/AppRoutes", () => ({
    default: () => <div data-testid="app-routes">App Routes Loaded</div>
}));

import App from "./App";

describe("App", () => {
    it("renders AppRoutes as the root view", () => {
        render(<App />);

        expect(screen.getByTestId("app-routes")).toHaveTextContent("App Routes Loaded");
    });
});
