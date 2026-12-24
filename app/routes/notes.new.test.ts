import { action } from "~/routes/notes.new";

vi.mock("~/session.server", () => ({
  requireUserId: vi.fn().mockResolvedValue("user-id"),
}));
vi.mock("~/models/note.server", () => ({ createNote: vi.fn() }));

function submit(fields: Record<string, string>) {
  const request = new Request("http://localhost/notes/new", {
    method: "POST",
    body: new URLSearchParams(fields),
  });
  return action({ request, params: {}, context: {} });
}

test("asks for a title when the note has none", async () => {
  const response = await submit({ title: "", body: "Some body" });

  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({
    errors: { body: null, title: "Please give your note a title" },
  });
});

test("keeps the body message when the body is missing", async () => {
  const response = await submit({ title: "A title", body: "" });

  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({
    errors: { body: "Body is required", title: null },
  });
});
