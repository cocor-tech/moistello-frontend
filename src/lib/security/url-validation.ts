/**
 * External link and redirect validation utility.
 */

const ALLOWED_REDIRECT_DOMAINS = [
  "moistello.com",
  "stellar.org",
  "soroban.stellar.org",
  "github.com",
  "discord.gg",
  "localhost",
];

export function isValidRedirectUrl(urlStr: string): boolean {
  if (!urlStr || typeof urlStr !== "string") return false;

  // Relative paths starting with a single slash (but not protocol-relative //)
  if (urlStr.startsWith("/") && !urlStr.startsWith("//")) {
    return true;
  }

  try {
    const parsed = new URL(urlStr);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return false;
    }

    const hostname = parsed.hostname.toLowerCase();
    return ALLOWED_REDIRECT_DOMAINS.some(
      (domain) => hostname === domain || hostname.endsWith(`.${domain}`)
    );
  } catch {
    return false;
  }
}

export function isExternalUrl(urlStr: string): boolean {
  if (!urlStr || typeof urlStr !== "string") return false;
  if (urlStr.startsWith("/") && !urlStr.startsWith("//")) return false;

  try {
    const parsed = new URL(urlStr);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function getSafeLinkProps(urlStr: string) {
  const external = isExternalUrl(urlStr);
  return {
    href: urlStr,
    ...(external
      ? {
          target: "_blank",
          rel: "noopener noreferrer",
        }
      : {}),
  };
}
