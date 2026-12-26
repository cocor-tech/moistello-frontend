import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CommandPalette } from "../CommandPalette";
import { useUIStore } from "@/stores/ui-store";

const runCommand = vi.fn();

vi.mock("@/hooks/use-command-commands", () => ({
  COMMAND_GROUPS: [{ id: "page", label: "Pages" }],
  useCommandCommands: () => ({
    commands: [
      { id: "p1", label: "P1", group: "page", run: runCommand },
      { id: "p2", label: "P2", group: "page", run: runCommand },
    ],
    recentCommands: [],
    runCommand,
    isLoadingCircles: false,
  }),
}));

describe("CommandPalette Keyboard Navigation", () => {
  afterEach(cleanup);

  it("navigates and selects commands with keyboard", () => {
    useUIStore.setState({ commandPaletteOpen: true });
    render(<CommandPalette />);
    const combobox = screen.getByRole("combobox");

    // Test Arrow keys
    fireEvent.keyDown(combobox, { key: "ArrowDown" });
    expect(combobox).toHaveAttribute("aria-activedescendant", "command-p1");
    fireEvent.keyDown(combobox, { key: "ArrowDown" });
    expect(combobox).toHaveAttribute("aria-activedescendant", "command-p2");
    fireEvent.keyDown(combobox, { key: "ArrowUp" });
    expect(combobox).toHaveAttribute("aria-activedescendant", "command-p1");

    // Test Enter
    fireEvent.keyDown(combobox, { key: "Enter" });
    expect(runCommand).toHaveBeenCalled();

    // Test Escape
    fireEvent.keyDown(combobox, { key: "Escape" });
    expect(useUIStore.getState().commandPaletteOpen).toBe(false);
  });

  it("navigates to start and end with Home/End keys", () => {
    useUIStore.setState({ commandPaletteOpen: true });
    render(<CommandPalette />);
    const combobox = screen.getByRole("combobox");

    fireEvent.keyDown(combobox, { key: "End" });
    expect(combobox).toHaveAttribute("aria-activedescendant", "command-p2");

    fireEvent.keyDown(combobox, { key: "Home" });
    expect(combobox).toHaveAttribute("aria-activedescendant", "command-p1");
  });
});