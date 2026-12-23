import ReactMarkdown from "react-markdown";

/**
 * Renders user-written Markdown. Raw HTML is never rendered: react-markdown
 * does not parse HTML unless the `rehype-raw` plugin is added (don't), and
 * its default `urlTransform` strips `javascript:` style URLs.
 */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="markdown">
      <ReactMarkdown>{children}</ReactMarkdown>
    </div>
  );
}
