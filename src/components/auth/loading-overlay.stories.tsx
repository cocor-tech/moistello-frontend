import type { Meta, StoryObj } from "@storybook/react";
import { LoadingOverlay } from "./loading-overlay";

const meta: Meta<typeof LoadingOverlay> = {
  title: "Auth/LoadingOverlay",
  component: LoadingOverlay,
  parameters: {
    docs: {
      description: {
        component:
          "Full-container or absolute loading spinner overlay with accessible status announcement.",
      },
    },
  },
  args: {
    message: "Loading...",
  },
};

export default meta;
type Story = StoryObj<typeof LoadingOverlay>;

export const Default: Story = {};

export const CustomMessage: Story = {
  args: {
    message: "Signing Stellar transaction...",
  },
};

export const VerifyingPasskey: Story = {
  args: {
    message: "Waiting for biometric confirmation...",
  },
};
