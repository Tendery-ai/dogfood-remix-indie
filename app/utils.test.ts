import { formatCreatedAgo, validateEmail } from "./utils";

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

describe("formatCreatedAgo", () => {
  const now = new Date("2024-06-15T12:00:00Z");
  const ago = (ms: number) =>
    formatCreatedAgo(new Date(now.getTime() - ms), now);
  const day = 24 * 60 * 60 * 1000;

  test("describes how long ago a note was created", () => {
    expect(ago(3 * day)).toBe("3 days ago");
    expect(ago(60 * 60 * 1000)).toBe("about 1 hour ago");
    expect(ago(40 * day)).toBe("about 1 month ago");
  });

  test("handles notes created just now", () => {
    expect(ago(0)).toBe("less than a minute ago");
  });

  test("is deterministic for the same inputs", () => {
    expect(ago(3 * day)).toBe(ago(3 * day));
  });
});
