import { useState } from "react"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it } from "vitest"
import { RevokeDelegationDialog } from "../revoke-delegation-dialog"

afterEach(cleanup)

function Harness() {
  const [isOpen, setIsOpen] = useState(false)
  return (
    <>
      <button onClick={() => setIsOpen(true)}>Revoke</button>
      <RevokeDelegationDialog
        isOpen={isOpen}
        delegateAddress="GABCDEFGHIJKLMNOPQRSTUVWXYZ234567ABCDEFGHIJKLMNOPQRSTUVW"
        votingPower={42}
        isRevoking={false}
        onClose={() => setIsOpen(false)}
        onConfirm={() => setIsOpen(false)}
      />
    </>
  )
}

describe("RevokeDelegationDialog focus management", () => {
  it("moves focus into the dialog on open", async () => {
    const user = userEvent.setup()
    render(<Harness />)

    await user.click(screen.getByRole("button", { name: "Revoke" }))

    const dialog = screen.getByRole("dialog", { name: "Revoke Voting Power?" })
    expect(dialog.contains(document.activeElement)).toBe(true)
  })

  it("closes on Escape and restores focus to the trigger", async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const trigger = screen.getByRole("button", { name: "Revoke" })

    await user.click(trigger)
    await user.keyboard("{Escape}")

    expect(screen.queryByRole("dialog")).toBeNull()
    expect(document.activeElement).toBe(trigger)
  })

  it("restores focus to the trigger after Cancel", async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const trigger = screen.getByRole("button", { name: "Revoke" })

    await user.click(trigger)
    await user.click(screen.getByRole("button", { name: "Cancel" }))

    expect(document.activeElement).toBe(trigger)
  })
})
