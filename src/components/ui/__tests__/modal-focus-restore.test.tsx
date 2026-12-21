import { useState } from "react"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it } from "vitest"
import { Modal } from "../modal"

afterEach(cleanup)

function ModalHarness() {
  const [isOpen, setIsOpen] = useState(false)
  return (
    <>
      <button onClick={() => setIsOpen(true)}>Open modal</button>
      <Modal isOpen={isOpen} onClose={() => setIsOpen(false)} title="Example">
        <button onClick={() => setIsOpen(false)}>Done</button>
      </Modal>
    </>
  )
}

describe("Modal focus restoration", () => {
  it("moves focus into the modal when it opens", async () => {
    const user = userEvent.setup()
    render(<ModalHarness />)

    await user.click(screen.getByRole("button", { name: "Open modal" }))

    const dialog = await screen.findByRole("dialog", { name: "Example" })
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true))
  })

  it("returns focus to the trigger after Escape", async () => {
    const user = userEvent.setup()
    render(<ModalHarness />)
    const trigger = screen.getByRole("button", { name: "Open modal" })

    await user.click(trigger)
    await screen.findByRole("dialog")
    await user.keyboard("{Escape}")

    await waitFor(() => expect(document.activeElement).toBe(trigger))
  })

  it("returns focus to the trigger after the close button is used", async () => {
    const user = userEvent.setup()
    render(<ModalHarness />)
    const trigger = screen.getByRole("button", { name: "Open modal" })

    await user.click(trigger)
    await user.click(await screen.findByRole("button", { name: "Close dialog" }))

    await waitFor(() => expect(document.activeElement).toBe(trigger))
  })

  it("returns focus to the trigger after an in-modal action closes it", async () => {
    const user = userEvent.setup()
    render(<ModalHarness />)
    const trigger = screen.getByRole("button", { name: "Open modal" })

    await user.click(trigger)
    await user.click(await screen.findByRole("button", { name: "Done" }))

    await waitFor(() => expect(document.activeElement).toBe(trigger))
  })
})
