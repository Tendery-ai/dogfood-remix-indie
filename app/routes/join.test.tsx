// @testing-library/react is not a dependency; the DOM queries are what we need.
// eslint-disable-next-line testing-library/no-dom-import
import { screen } from "@testing-library/dom";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { createMemoryRouter, RouterProvider } from "react-router-dom";

import Join from "~/routes/join";

// Lets React know it is running inside a test so `act` works without warnings.
(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

async function renderJoin(actionData?: {
  errors: { email: string | null; password: string | null };
}) {
  const router = createMemoryRouter(
    [{ path: "/join", element: <Join />, action: () => actionData ?? null }],
    { initialEntries: ["/join"] },
  );
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  // eslint-disable-next-line testing-library/no-unnecessary-act
  await act(async () => {
    root.render(<RouterProvider router={router} />);
  });
  if (actionData) {
    // Simulates a failed submit: the action returns the errors.
    await act(async () => {
      await router.navigate("/join", {
        formMethod: "post",
        formData: new FormData(),
      });
    });
  }
  return {
    unmount: async () => {
      await act(async () => root.unmount());
      container.remove();
    },
  };
}

describe("join page password hint", () => {
  it("always shows the hint and links it to the password input", async () => {
    const { unmount } = await renderJoin();
    const input = screen.getByLabelText("Password");
    const hint = screen.getByText("At least 8 characters");

    expect(hint).toHaveAttribute("id", "password-hint");
    expect(hint).toHaveClass("text-sm", "text-gray-500");
    expect(input.getAttribute("aria-describedby")?.split(" ")).toContain(
      "password-hint",
    );
    expect(screen.queryByText("Password is too short")).not.toBeInTheDocument();
    await unmount();
  });

  it("keeps the hint and still shows the error after a failed submit", async () => {
    const { unmount } = await renderJoin({
      errors: { email: null, password: "Password is too short" },
    });
    const input = screen.getByLabelText("Password");

    const error = await screen.findByText("Password is too short");
    expect(error).toHaveAttribute("id", "password-error");
    expect(error).toHaveClass("text-red-700");
    expect(screen.getByText("At least 8 characters")).toBeInTheDocument();
    expect(input.getAttribute("aria-describedby")?.split(" ")).toEqual([
      "password-hint",
      "password-error",
    ]);
    await unmount();
  });
});
