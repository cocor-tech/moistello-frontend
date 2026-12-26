import { describe, it, expect } from "vitest";
import { isValidRedirectUrl, isExternalUrl, getSafeLinkProps } from "../url-validation";

describe("url-validation", () => {
  describe("isValidRedirectUrl", () => {
    it("allows safe relative paths", () => {
      expect(isValidRedirectUrl("/dashboard")).toBe(true);
      expect(isValidRedirectUrl("/circles/123")).toBe(true);
    });

    it("rejects protocol-relative or dangerous relative paths", () => {
      expect(isValidRedirectUrl("//evil.com")).toBe(false);
      expect(isValidRedirectUrl("\\evil.com")).toBe(false);
    });

    it(
      "allows allowed external domains",
      () => {
        expect(isValidRedirectUrl("https://stellar.org/docs")).toBe(true);
        expect(isValidRedirectUrl("https://github.com/moistello")).toBe(true);
      }
    );

    it("rejects unallowed external domains (phishing risk)", () => {
      expect(isValidRedirectUrl("https://evil.com/phish")).toBe(false);
      expect(isValidRedirectUrl("https://stellar.org.evil.com")).toBe(false);
      expect(isValidRedirectUrl("javascript:alert(1)")).toBe(false);
    });
  });

  describe("isExternalUrl", () => {
    it("identifies external URLs", () => {
      expect(isExternalUrl("https://stellar.org")).toBe(true);
      expect(isExternalUrl("/dashboard")).toBe(false);
    });
  });

  describe("getSafeLinkProps", () => {
    it("adds noopener noreferrer for external links", () => {
      const props = getSafeLinkProps("https://github.com/moistello");
      expect(props.target).toBe("_blank");
      expect(props.rel).toBe("noopener noreferrer");
    });

    it("does not add target blank for internal links", () => {
      const props = getSafeLinkProps("/settings");
      expect(props.target).toBeUndefined();
      expect(props.rel).toBeUndefined();
    });
  });
});
