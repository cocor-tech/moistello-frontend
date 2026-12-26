import type { Meta, StoryObj } from "@storybook/react";
import { AuthErrorBoundary } from "./auth-error-boundary";

const meta: Meta<typeof AuthErrorBoundary> = {
  title: "Auth/AuthErrorBoundary",
  component: AuthErrorBoundary,
  parameters: {
    docs: {
      description: {
        component:
          "Error boundary banner for authentication flows, supporting retry and back actions.",
      },
    },
  },
  args: {
    error: {
      code: "connection_timeout",
      message: "The relay did not answer within the allowed time.",
    },
    onRetry: () => {},
    onBack: () => {},
  },
  argTypes: {
    error: { control: "object" },
  },
};

export default meta;
type Story = StoryObj<typeof AuthErrorBoundary>;

export const Default: Story = {};

export const RetryOnly: Story = {
  args: {
    error: { code: "relay_down", message: "Service is temporarily unavailable." },
    onBack: undefined,
  },
};

export const BackOnly: Story = {
  args: {
    error: { code: "validation_error", message: "Please verify your input fields." },
    onRetry: undefined,
  },
};
