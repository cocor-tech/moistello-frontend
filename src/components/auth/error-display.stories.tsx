import type { Meta, StoryObj } from "@storybook/react";
import { ErrorDisplay } from "./error-display";

const meta: Meta<typeof ErrorDisplay> = {
  title: "Auth/ErrorDisplay",
  component: ErrorDisplay,
  parameters: {
    docs: {
      description: {
        component:
          "Displays structured error codes and messages with an optional retry action.",
      },
    },
  },
  args: {
    code: "connection_timeout",
    message: "Connection to the verification server timed out.",
    canRetry: true,
    onRetry: () => {},
  },
  argTypes: {
    code: {
      control: "select",
      options: [
        "connection_timeout",
        "connection_rejected",
        "relay_down",
        "network_mismatch",
        "auth_server_error",
        "validation_error",
        "internal_error",
      ],
    },
  },
};

export default meta;
type Story = StoryObj<typeof ErrorDisplay>;

export const Default: Story = {};

export const WithoutRetry: Story = {
  args: {
    canRetry: false,
    onRetry: undefined,
  },
};

export const UnknownCode: Story = {
  args: {
    code: "unknown_error" as any,
    message: "An unexpected error occurred in the flow.",
  },
};
