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
  const unsafe: [string, unknown][] = [
    ["backslash after leading slash", "/\\evil.com"],
    ["double backslash", "\\\\evil.com"],
    ["leading backslash", "\\evil.com"],
    ["embedded raw backslash", "/a\\b"],
    ["percent-encoded backslash (upper)", "/%5Cevil.com"],
    ["percent-encoded backslash (lower)", "/%5cevil.com"],
    ["percent-encoded backslash later in path", "/a/%5c/b"],
    ["percent-encoded backslash in query", "/a?x=%5C"],
    ["percent-encoded backslash in hash", "/a#%5c"],
    ["leading space", " /a"],
    ["trailing space", "/a "],
    ["embedded space", "/a b"],
    ["unicode whitespace", "/a\u00a0b"],
    ["tab after slash", "/\t/evil.com"],
    ["newline", "/a\nb"],
    ["carriage return", "/a\rb"],
    ["NUL", "/a\u0000b"],
    ["DEL", "/a\u007fb"],
    ["other control character", "/a\u001fb"],
    ["double slash", "//evil.com"],
    ["triple slash", "///evil.com"],
    ["absolute url", "https://evil.com"],
    ["no leading slash", "a/b"],
    ["empty string", ""],
    ["null", null],
    ["undefined", undefined],
    ["number", 42],
    ["object", { to: "/a" }],
    ["File", new File([""], "x")],
  ];

  test.each(unsafe)("falls back to default for %s", (_name, value) => {
    expect(safeRedirect(value as string)).toBe("/");
    expect(safeRedirect(value as string, "/home")).toBe("/home");
  });

  test.each([
    "/",
    "/a",
    "/a/b",
    "/a?x=1",
    "/a?x=1#h",
    "/a?next=/b",
    "/a#section",
    "/notes/new?x=%2Fb",
  ])("returns valid relative path %s unchanged", (value) => {
    expect(safeRedirect(value)).toBe(value);
    expect(safeRedirect(value, "/home")).toBe(value);
  });
});
