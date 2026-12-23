import { renderToStaticMarkup } from "react-dom/server";

import { Markdown } from "./markdown";

function renderToDom(source: string) {
  const container = document.createElement("div");
  container.innerHTML = renderToStaticMarkup(<Markdown>{source}</Markdown>);
  return container;
}

test("renders headings, lists and code", () => {
  const view = renderToDom(
    "# Title\n\n- one\n- two\n\n```\nconst a = 1;\n```\n\n`x`",
  );
  expect(view.querySelector("h1")?.textContent).toBe("Title");
  expect(view.querySelectorAll("li")).toHaveLength(2);
  expect(view.querySelector("pre code")?.textContent).toContain("const a = 1;");
  expect(view.querySelectorAll("code")).toHaveLength(2);
});

test("plain text still renders as a paragraph", () => {
  const view = renderToDom("just some text");
  expect(view.querySelector("p")?.textContent).toBe("just some text");
});

test("raw HTML is not rendered", () => {
  const view = renderToDom(
    'hi <script>alert(1)</script> <img src=x onerror="alert(1)"> <b>bold</b>',
  );
  expect(view.querySelector("script")).toBeNull();
  expect(view.querySelector("img")).toBeNull();
  expect(view.querySelector("b")).toBeNull();
});

test("javascript: links are neutralised", () => {
  const view = renderToDom("[x](javascript:alert(1))");
  const href = view.querySelector("a")?.getAttribute("href") ?? "";
  expect(href).not.toMatch(/^javascript:/i);
});
