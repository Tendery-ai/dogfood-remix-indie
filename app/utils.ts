import { useMatches } from "@remix-run/react";
import { useMemo } from "react";

import type { User } from "~/models/user.server";

const DEFAULT_REDIRECT = "/";

// Fixed origin used only to resolve a candidate path the way a browser would.
const REDIRECT_CHECK_ORIGIN = "http://safe-redirect.invalid";

// Browsers drop tab, newline and carriage return anywhere in a URL, trim
// leading C0 controls and spaces, and read "\" as "/" in http(s) URLs, so
// "/\evil.com" or "/\t/evil.com" become "//evil.com", a link to another site.
// A real same-site path never contains raw whitespace, control characters or
// backslashes (they arrive percent-encoded), so reject them outright.
// eslint-disable-next-line no-control-regex
const UNSAFE_REDIRECT_CHARS = /[\s\u0000-\u001F\u007F-\u009F\\]/;

/**
 * This should be used any time the redirect path is user-provided
 * (Like the query string on our login/signup pages). This avoids
 * open-redirect vulnerabilities.
 * @param {string} to The redirect destination
 * @param {string} defaultRedirect The redirect to use if the to is unsafe.
 */
export function safeRedirect(
  to: FormDataEntryValue | string | null | undefined,
  defaultRedirect: string = DEFAULT_REDIRECT,
) {
  if (!to || typeof to !== "string") {
    return defaultRedirect;
  }

  if (!to.startsWith("/") || to.startsWith("//")) {
    return defaultRedirect;
  }

  if (UNSAFE_REDIRECT_CHARS.test(to)) {
    return defaultRedirect;
  }

  // Defense in depth: resolve the path with the same URL parser browsers use
  // and make sure it still points at our own origin.
  let resolved: URL;
  try {
    resolved = new URL(to, REDIRECT_CHECK_ORIGIN);
  } catch {
    return defaultRedirect;
  }
  if (resolved.origin !== REDIRECT_CHECK_ORIGIN) {
    return defaultRedirect;
  }

  return to;
}

/**
 * This base hook is used in other hooks to quickly search for specific data
 * across all loader data using useMatches.
 * @param {string} id The route id
 * @returns {JSON|undefined} The router data or undefined if not found
 */
export function useMatchesData(
  id: string,
): Record<string, unknown> | undefined {
  const matchingRoutes = useMatches();
  const route = useMemo(
    () => matchingRoutes.find((route) => route.id === id),
    [matchingRoutes, id],
  );
  return route?.data as Record<string, unknown>;
}

function isUser(user: unknown): user is User {
  return (
    user != null &&
    typeof user === "object" &&
    "email" in user &&
    typeof user.email === "string"
  );
}

export function useOptionalUser(): User | undefined {
  const data = useMatchesData("root");
  if (!data || !isUser(data.user)) {
    return undefined;
  }
  return data.user;
}

export function useUser(): User {
  const maybeUser = useOptionalUser();
  if (!maybeUser) {
    throw new Error(
      "No user found in root loader, but user is required by useUser. If user is optional, try useOptionalUser instead.",
    );
  }
  return maybeUser;
}

export function validateEmail(email: unknown): email is string {
  return typeof email === "string" && email.length > 3 && email.includes("@");
}
