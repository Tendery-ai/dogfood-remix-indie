import { act } from "react";
import { createRoot } from "react-dom/client";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, expect, test, vi } from "vitest";

vi.mock("~/models/user.server", () => ({ verifyLogin: vi.fn() }));
vi.mock("~/session.server", () => ({
  createUserSession: vi.fn(),
  getUserId: vi.fn(),
}));
vi.mock("@remix-run/react", async () => {
  const rr = await import("react-router-dom");
  return {
    Form: rr.Form,
    Link: rr.Link,
    useActionData: rr.useActionData,
    useSearchParams: rr.useSearchParams,
  };
});

import Login from "~/routes/login";

let container: HTMLDivElement | undefined;

afterEach(() => {
  container?.remove();
  container = undefined;
});

async function mountLogin(url: string) {
  (
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true;
  const root = document.createElement("div");
  container = root;
  document.body.appendChild(root);
  const router = createMemoryRouter([{ path: "/login", element: <Login /> }], {
    initialEntries: [url],
  });
  // eslint-disable-next-line testing-library/no-unnecessary-act -- react-dom root, not a Testing Library render
  await act(async () => {
    createRoot(root).render(<RouterProvider router={router} />);
  });
  return root;
}

test("login page invites new visitors to sign up with the new copy", async () => {
  const root = await mountLogin("/login?redirectTo=%2Fnotes");

  expect(root).toHaveTextContent("New here?");
  expect(root).not.toHaveTextContent("Don't have an account?");

  const link = Array.from(root.querySelectorAll("a")).find(
    (a) => a.textContent === "Sign up",
  );
  expect(link).toHaveAttribute("href", "/join?redirectTo=%2Fnotes");
});
