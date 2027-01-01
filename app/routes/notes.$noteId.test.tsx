// The React wrapper isn't installed; the DOM library is enough here.
// eslint-disable-next-line testing-library/no-dom-import
import { fireEvent, screen } from "@testing-library/dom";
import { createRoot, type Root } from "react-dom/client";
import { createMemoryRouter, RouterProvider } from "react-router-dom";

import { deleteNote } from "~/models/note.server";

import NoteDetailsPage, { action } from "./notes.$noteId";

// Outside a Remix build, React Router provides the same components and hooks.
vi.mock("@remix-run/react", () => import("react-router-dom"));
vi.mock("~/models/note.server", () => ({
  deleteNote: vi.fn(),
  getNote: vi.fn(),
}));
vi.mock("~/session.server", () => ({
  requireUserId: vi.fn().mockResolvedValue("user-1"),
}));

let root: Root;
let container: HTMLElement;
let router: ReturnType<typeof createMemoryRouter>;

beforeEach(() => {
  vi.mocked(deleteNote).mockClear();
});

afterEach(() => {
  root.unmount();
  container.remove();
});

const clickDelete = async () => {
  container = document.body.appendChild(document.createElement("div"));
  router = createMemoryRouter(
    [
      { path: "/notes", element: <p>Notes list</p> },
      {
        path: "/notes/:noteId",
        loader: () => ({ note: { title: "Groceries", body: "Milk" } }),
        action: ({ params, request }) =>
          action({ params, request, context: {} }),
        element: <NoteDetailsPage />,
      },
    ],
    { initialEntries: ["/notes/note-1"] },
  );
  root = createRoot(container);
  root.render(<RouterProvider router={router} />);

  fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
  await screen.findByText(/delete this note\?/i);
};

test("Delete asks for confirmation without deleting", async () => {
  await clickDelete();

  expect(screen.getByRole("link", { name: "Cancel" })).toHaveFocus();
  expect(deleteNote).not.toHaveBeenCalled();
  expect(router.state.location.pathname).toBe("/notes/note-1");
});

test("Cancel stays on the note and keeps it", async () => {
  await clickDelete();

  fireEvent.click(screen.getByRole("link", { name: "Cancel" }));

  expect(
    await screen.findByRole("button", { name: "Delete" }),
  ).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Groceries" })).toBeVisible();
  expect(router.state.location.pathname).toBe("/notes/note-1");
  expect(deleteNote).not.toHaveBeenCalled();
});

test("confirming deletes the note and returns to the list", async () => {
  await clickDelete();

  fireEvent.click(screen.getByRole("button", { name: "Yes, delete" }));

  expect(await screen.findByText("Notes list")).toBeInTheDocument();
  expect(deleteNote).toHaveBeenCalledTimes(1);
  expect(deleteNote).toHaveBeenCalledWith({ id: "note-1", userId: "user-1" });
});
