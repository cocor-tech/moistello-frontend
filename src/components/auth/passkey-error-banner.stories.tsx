import type { Meta, StoryObj } from "@storybook/react";
import { PasskeyErrorBanner } from "./passkey-error-banner";

const meta: Meta<typeof PasskeyErrorBanner> = {
  title: "Auth/PasskeyErrorBanner",
  component: PasskeyErrorBanner,
  parameters: {
    docs: {
      description: {
        component:
          "Error banner specifically tailored for passkey authentication failures with retry and fallback actions.",
      },
    },
  },
  args: {
    title: "Passkey Authentication Failed",
    description: "The device biometric prompt timed out or was cancelled.",
    kind: "timeout",
    canRetry: true,
    onRetry: () => {},
    onSwitchMethod: () => {},
  },
  argTypes: {
    kind: {
      control: "select",
      options: [
        "cancelled",
        "unsupported_device",
        "security_error",
        "invalid_state",
        "not_readable",
        "constraint",
        "network",
        "timeout",
        "unknown",
      ],
    },
  },
};

export default meta;
type Story = StoryObj<typeof PasskeyErrorBanner>;

export const Default: Story = {};

export const NetworkError: Story = {
  args: {
    title: "Network Error",
    description: "Could not reach the authentication relay server.",
    kind: "network",
    canRetry: true,
  },
};

export const UnsupportedDevice: Story = {
  args: {
    title: "Device Unsupported",
    description: "This browser or device does not support WebAuthn passkeys.",
    kind: "unsupported_device",
    canRetry: false,
    onRetry: undefined,
  },
};
