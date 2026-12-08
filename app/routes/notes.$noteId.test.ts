import type { ActionFunctionArgs } from "@remix-run/node";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { action } from "./notes.$noteId";

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    note: {
      updateMany: vi.fn(),
      deleteMany: vi.fn(),
    },
  },
}));

vi.mock("~/db.server", () => ({ prisma: prismaMock }));
vi.mock("~/session.server", () => ({
  requireUserId: vi.fn(async () => "user-1"),
}));

function call(fields: Record<string, string>, noteId = "note-1") {
  const request = new Request("http://localhost/notes/" + noteId, {
    method: "POST",
    body: new URLSearchParams(fields),
  });
  return action({
    request,
    params: { noteId },
    context: {},
  } as ActionFunctionArgs);
}

async function caught(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (e) {
    return e as Response;
  }
  throw new Error("expected a thrown Response");
}

beforeEach(() => {
  vi.clearAllMocks();
  prismaMock.note.updateMany.mockResolvedValue({ count: 1 });
  prismaMock.note.deleteMany.mockResolvedValue({ count: 1 });
});

describe("note detail action", () => {
  it("updates title and body scoped to note id and user id", async () => {
    const res = (await call({
      intent: "update",
      title: "New title",
      body: "New body",
    })) as Response;

    expect(res.status).toBe(200);
    expect(prismaMock.note.updateMany).toHaveBeenCalledWith({
      data: { title: "New title", body: "New body" },
      where: { id: "note-1", userId: "user-1" },
    });
    expect(prismaMock.note.deleteMany).not.toHaveBeenCalled();
  });

  it("rejects an empty title", async () => {
    const res = (await call({
      intent: "update",
      title: "",
      body: "b",
    })) as Response;

    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      errors: { body: null, title: "Title is required" },
    });
    expect(prismaMock.note.updateMany).not.toHaveBeenCalled();
  });

  it("rejects an empty or missing body", async () => {
    const cases: Record<string, string>[] = [
      { intent: "update", title: "t", body: "" },
      { intent: "update", title: "t" },
    ];
    for (const fields of cases) {
      const res = (await call(fields)) as Response;
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({
        errors: { body: "Body is required", title: null },
      });
    }
    expect(prismaMock.note.updateMany).not.toHaveBeenCalled();
    expect(prismaMock.note.deleteMany).not.toHaveBeenCalled();
  });

  it("returns 404 when the note does not belong to the user", async () => {
    prismaMock.note.updateMany.mockResolvedValue({ count: 0 });

    const res = await caught(
      call({ intent: "update", title: "t", body: "b" }, "someone-elses"),
    );

    expect(res.status).toBe(404);
    expect(prismaMock.note.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "someone-elses", userId: "user-1" },
      }),
    );
  });

  it("still deletes with the delete intent, scoped to the owner", async () => {
    const res = (await call({ intent: "delete" })) as Response;

    expect(res.status).toBe(302);
    expect(res.headers.get("Location")).toBe("/notes");
    expect(prismaMock.note.deleteMany).toHaveBeenCalledWith({
      where: { id: "note-1", userId: "user-1" },
    });
    expect(prismaMock.note.updateMany).not.toHaveBeenCalled();
  });

  it("never deletes without an explicit delete intent", async () => {
    const cases: Record<string, string>[] = [
      {},
      { intent: "bogus" },
      { title: "t", body: "b" },
    ];
    for (const fields of cases) {
      const res = await caught(call(fields));
      expect(res.status).toBe(400);
    }
    expect(prismaMock.note.deleteMany).not.toHaveBeenCalled();
    expect(prismaMock.note.updateMany).not.toHaveBeenCalled();
  });
});
