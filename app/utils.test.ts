import { safeRedirect, validateEmail } from "./utils";

test("validateEmail returns false for non-emails", () => {
  expect(validateEmail(undefined)).toBe(false);
  expect(validateEmail(null)).toBe(false);
  expect(validateEmail("")).toBe(false);
  expect(validateEmail("not-an-email")).toBe(false);
  expect(validateEmail("n@")).toBe(false);
});

test("validateEmail returns true for emails", () => {
  expect(validateEmail("kody@example.com")).toBe(true);
});

describe("safeRedirect", () => {
  const fallback = "/fallback";

  test.each([
    "/",
    "/notes",
    "/notes/123",
    "/notes/new?from=login",
    "/notes/123#comments",
    "/notes/a%20b",
    "/notes/%2F%2Fevil.com",
    "/notes/%5Cevil.com",
    "/notes//123",
    "/@evil.com",
  ])("keeps the same-site path %j", (to) => {
    expect(safeRedirect(to, fallback)).toBe(to);
  });

  test.each([
    ["undefined", undefined],
    ["null", null],
    ["an empty string", ""],
    ["a File upload", new File(["/notes"], "redirect.txt")],
  ])("falls back for %s", (_label, to) => {
    expect(safeRedirect(to, fallback)).toBe(fallback);
  });

  test("uses / as the default fallback", () => {
    expect(safeRedirect("//evil.com")).toBe("/");
  });

  test.each([
    // Absolute and scheme URLs
    "https://evil.com",
    "http:evil.com",
    "javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "evil.com",
    // Protocol-relative
    "//evil.com",
    "///evil.com",
    // Backslashes: browsers read "\" as "/" in http(s) URLs
    "/\\evil.com",
    "\\/evil.com",
    "\\\\evil.com",
    "/\\/evil.com",
    "/notes\\..\\..\\\\evil.com",
    // Tab, newline and carriage return: browsers strip them anywhere in a URL
    "/\t/evil.com",
    "/\n/evil.com",
    "/\r/evil.com",
    "/\r\n/evil.com",
    "/notes\r\nSet-Cookie: session=evil",
    // Leading whitespace and C0 controls: browsers trim them from a URL
    " //evil.com",
    "\t//evil.com",
    "\n//evil.com",
    "\u0000//evil.com",
    "\u001F//evil.com",
    // Whitespace and control characters inside the path
    "/ /evil.com",
    "/notes ",
    "/\u0000/evil.com",
    "/\u000B/evil.com",
    "/\u000C/evil.com",
    "/notes\u007F",
    "/notes\u0085",
    "/\u00A0/evil.com",
    "/\u2028/evil.com",
    "/\uFEFF/evil.com",
  ])("falls back for the unsafe target %j", (to) => {
    expect(safeRedirect(to, fallback)).toBe(fallback);
  });
});
