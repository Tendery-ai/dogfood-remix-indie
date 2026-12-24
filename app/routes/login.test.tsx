import { renderToStaticMarkup } from "react-dom/server";
import { vi } from "vitest";

import LoginPage from "./login";

const mocks = vi.hoisted(() => ({ actionData: undefined as unknown }));

vi.mock("@remix-run/react", () => ({
  Form: (props: React.ComponentProps<"form">) => <form {...props} />,
  Link: ({ children }: { children: React.ReactNode }) => (
    <a href="/join">{children}</a>
  ),
  useActionData: () => mocks.actionData,
  useSearchParams: () => [new URLSearchParams()],
}));
vi.mock("~/models/user.server", () => ({ verifyLogin: vi.fn() }));
vi.mock("~/session.server", () => ({
  createUserSession: vi.fn(),
  getUserId: vi.fn(),
}));

function renderLogin(actionData?: unknown) {
  mocks.actionData = actionData;
  document.body.innerHTML = renderToStaticMarkup(<LoginPage />);
}

const HINT = "Use the password you signed up with";

test("shows the password hint without an error and links it to the field", () => {
  renderLogin();

  const hint = document.getElementById("password-hint");
  expect(hint).toHaveTextContent(HINT);
  expect(hint).toHaveClass("text-sm", "text-gray-500");
  expect(document.getElementById("password")).toHaveAttribute(
    "aria-describedby",
    "password-hint",
  );
  expect(document.getElementById("password-error")).toBeNull();
});

test("keeps the hint above the password error and describes the field with both", () => {
  renderLogin({ errors: { email: null, password: "Password is too short" } });

  const password = document.getElementById("password")!;
  const hint = document.getElementById("password-hint")!;
  const error = document.getElementById("password-error")!;

  expect(error).toHaveTextContent("Password is too short");
  expect(error).toHaveClass("text-red-700");
  expect(password).toHaveAttribute(
    "aria-describedby",
    "password-hint password-error",
  );
  expect(password.compareDocumentPosition(hint)).toBe(
    Node.DOCUMENT_POSITION_FOLLOWING,
  );
  expect(hint.compareDocumentPosition(error)).toBe(
    Node.DOCUMENT_POSITION_FOLLOWING,
  );
});
