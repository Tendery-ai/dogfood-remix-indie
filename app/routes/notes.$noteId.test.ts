import { beforeEach, describe, expect, test, vi } from "vitest";

import { deleteNote, getNote, updateNote } from "~/models/note.server";
import { requireUserId } from "~/session.server";

import { action } from "./notes.$noteId";

vi.mock("~/models/note.server", () => ({
  getNote: vi.fn(),
  deleteNote: vi.fn(),
  updateNote: vi.fn(),
}));

vi.mock("~/session.server", () => ({
  requireUserId: vi.fn(),
}));

function run(fields?: Record<string, string | File>) {
  const body = new FormData();
  for (const [key, value] of Object.entries(fields ?? {})) {
    body.set(key, value);
  }
  return action({
    request: new Request("http://localhost/notes/note-1", {
      method: "POST",
      body,
    }),
    params: { noteId: "note-1" },
    context: {},
  });
}

async function thrown(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error("expected the action to throw");
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(requireUserId).mockResolvedValue("user-1");
  vi.mocked(getNote).mockResolvedValue({
    id: "note-1",
    title: "Old",
    body: "Old body",
  });
  vi.mocked(updateNote).mockResolvedValue({ count: 1 });
  vi.mocked(deleteNote).mockResolvedValue({ count: 1 });
});

describe("note action: update", () => {
  test("saves trimmed values scoped to the user and redirects to the note", async () => {
    const response = (await run({
      intent: "update",
      title: "  New title  ",
      body: "\n New body \n",
    })) as Response;

    expect(updateNote).toHaveBeenCalledWith({
      id: "note-1",
      userId: "user-1",
      title: "New title",
      body: "New body",
    });
    expect(deleteNote).not.toHaveBeenCalled();
    expect(response.status).toBe(302);
    expect(response.headers.get("Location")).toBe("/notes/note-1");
  });

  test.each([
    ["empty title", { title: "", body: "ok" }, "title", "Title is required"],
    [
      "whitespace title",
      { title: "   ", body: "ok" },
      "title",
      "Title is required",
    ],
    ["missing title", { body: "ok" }, "title", "Title is required"],
    ["empty body", { title: "ok", body: "" }, "body", "Body is required"],
    [
      "whitespace body",
      { title: "ok", body: " \n\t " },
      "body",
      "Body is required",
    ],
    [
      "file title",
      { title: new File(["x"], "x.txt"), body: "ok" },
      "title",
      "Title is required",
    ],
  ])(
    "%s returns 400 with a field error",
    async (_name, fields, field, message) => {
      const response = (await run({ intent: "update", ...fields })) as Response;

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.errors[field]).toBe(message);
      const other = field === "title" ? "body" : "title";
      expect(data.errors[other]).toBeNull();
      expect(updateNote).not.toHaveBeenCalled();
    },
  );

  test("404 when the note is missing or belongs to another user", async () => {
    vi.mocked(getNote).mockResolvedValue(null);

    const error = (await thrown(
      run({ intent: "update", title: "t", body: "b" }),
    )) as Response;

    expect(getNote).toHaveBeenCalledWith({ id: "note-1", userId: "user-1" });
    expect(error.status).toBe(404);
    expect(updateNote).not.toHaveBeenCalled();
  });

  test("404 takes precedence over validation errors", async () => {
    vi.mocked(getNote).mockResolvedValue(null);

    const error = (await thrown(
      run({ intent: "update", title: " ", body: " " }),
    )) as Response;

    expect(error.status).toBe(404);
  });

  test("404 when the note disappears before the write", async () => {
    vi.mocked(updateNote).mockResolvedValue({ count: 0 });

    const error = (await thrown(
      run({ intent: "update", title: "t", body: "b" }),
    )) as Response;

    expect(error.status).toBe(404);
  });
});

describe("note action: delete", () => {
  test("intent=delete deletes scoped to the user and redirects to the list", async () => {
    const response = (await run({ intent: "delete" })) as Response;

    expect(deleteNote).toHaveBeenCalledWith({ id: "note-1", userId: "user-1" });
    expect(updateNote).not.toHaveBeenCalled();
    expect(response.status).toBe(302);
    expect(response.headers.get("Location")).toBe("/notes");
  });

  test("legacy request with no intent still deletes", async () => {
    const response = (await run()) as Response;

    expect(deleteNote).toHaveBeenCalledWith({ id: "note-1", userId: "user-1" });
    expect(updateNote).not.toHaveBeenCalled();
    expect(response.status).toBe(302);
    expect(response.headers.get("Location")).toBe("/notes");
  });

  test("404 and no delete when the note is missing or another user's", async () => {
    vi.mocked(getNote).mockResolvedValue(null);

    const error = (await thrown(run({ intent: "delete" }))) as Response;

    expect(error.status).toBe(404);
    expect(deleteNote).not.toHaveBeenCalled();
  });

  test("404 when nothing was deleted", async () => {
    vi.mocked(deleteNote).mockResolvedValue({ count: 0 });

    const error = (await thrown(run())) as Response;

    expect(error.status).toBe(404);
  });

  test("an unknown intent neither deletes nor updates", async () => {
    const response = (await run({ intent: "bogus" })) as Response;

    expect(response.status).toBe(400);
    expect(deleteNote).not.toHaveBeenCalled();
    expect(updateNote).not.toHaveBeenCalled();
  });
});
