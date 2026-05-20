import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSanitize from "rehype-sanitize";

import { cn } from "@/lib/utils";

// Safe markdown renderer. `rehype-sanitize` strips inline HTML/scripts,
// `remark-gfm` adds tables, strikethrough, task lists and autolinks.
//
// Tailwind component overrides keep styling consistent with the rest of the
// app without depending on @tailwindcss/typography.
export function Markdown({
  source,
  className,
}: {
  source: string;
  className?: string;
}) {
  return (
    <div className={cn("text-sm leading-7 text-foreground/90", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeSanitize]}
        components={{
          h1: ({ children, ...props }) => (
            <h1
              {...props}
              className="mt-6 mb-3 text-2xl font-semibold tracking-tight first:mt-0"
            >
              {children}
            </h1>
          ),
          h2: ({ children, ...props }) => (
            <h2
              {...props}
              className="mt-6 mb-2 text-xl font-semibold tracking-tight first:mt-0"
            >
              {children}
            </h2>
          ),
          h3: ({ children, ...props }) => (
            <h3
              {...props}
              className="mt-5 mb-2 text-base font-semibold tracking-tight first:mt-0"
            >
              {children}
            </h3>
          ),
          p: ({ children, ...props }) => (
            <p {...props} className="my-3 leading-7 first:mt-0 last:mb-0">
              {children}
            </p>
          ),
          a: ({ children, ...props }) => (
            <a
              {...props}
              className="font-medium text-foreground underline underline-offset-4 hover:text-foreground/80"
              target={props.href?.startsWith("http") ? "_blank" : undefined}
              rel={
                props.href?.startsWith("http")
                  ? "noopener noreferrer"
                  : undefined
              }
            >
              {children}
            </a>
          ),
          strong: ({ children, ...props }) => (
            <strong {...props} className="font-semibold text-foreground">
              {children}
            </strong>
          ),
          em: ({ children, ...props }) => (
            <em {...props} className="italic">
              {children}
            </em>
          ),
          ul: ({ children, ...props }) => (
            <ul
              {...props}
              className="my-3 list-disc space-y-1 pl-5 marker:text-muted-foreground"
            >
              {children}
            </ul>
          ),
          ol: ({ children, ...props }) => (
            <ol
              {...props}
              className="my-3 list-decimal space-y-1 pl-5 marker:text-muted-foreground"
            >
              {children}
            </ol>
          ),
          li: ({ children, ...props }) => (
            <li {...props} className="leading-7">
              {children}
            </li>
          ),
          blockquote: ({ children, ...props }) => (
            <blockquote
              {...props}
              className="my-4 border-l-4 border-foreground/15 pl-4 italic text-muted-foreground"
            >
              {children}
            </blockquote>
          ),
          code: ({ children, ...props }) => (
            <code
              {...props}
              className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.85em]"
            >
              {children}
            </code>
          ),
          pre: ({ children, ...props }) => (
            <pre
              {...props}
              className="my-4 overflow-x-auto rounded-md border bg-muted/40 p-3 font-mono text-xs"
            >
              {children}
            </pre>
          ),
          hr: (props) => (
            <hr {...props} className="my-6 border-foreground/10" />
          ),
          table: ({ children, ...props }) => (
            <div className="my-4 overflow-x-auto">
              <table
                {...props}
                className="w-full border-collapse text-sm"
              >
                {children}
              </table>
            </div>
          ),
          th: ({ children, ...props }) => (
            <th
              {...props}
              className="border-b border-foreground/15 px-3 py-2 text-left font-semibold"
            >
              {children}
            </th>
          ),
          td: ({ children, ...props }) => (
            <td
              {...props}
              className="border-b border-foreground/5 px-3 py-2"
            >
              {children}
            </td>
          ),
        }}
      >
        {source}
      </ReactMarkdown>
    </div>
  );
}
