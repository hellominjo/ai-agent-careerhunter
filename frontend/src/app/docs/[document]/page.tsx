import fs from "node:fs/promises";
import path from "node:path";
import { notFound } from "next/navigation";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import Link from "next/link";

import Script from "next/script";
import { Children, isValidElement } from "react";
import type { ReactNode } from "react";

const DOCUMENTS = [
  "prd",
  "requirements",
  "architecture",
  "validation",
];

export const dynamicParams = false;

export function generateStaticParams() {
  return DOCUMENTS.map((document) => ({
    document,
  }));
}

export default async function DocumentPage({
  params,
}: {
  params: Promise<{ document: string }>;
}) {
  const { document } = await params;

  if (!DOCUMENTS.includes(document)) {
    notFound();
  }

  const filePath = path.join(
    process.cwd(),
    "src",
    "app",
    "docs",
    `${document}.md`
  );

  const content = await fs.readFile(filePath, "utf-8");

  return (
    <>
      <main className="min-h-screen bg-slate-50 px-6 py-10">        
        <div className="mx-auto max-w-6xl rounded-xl border border-slate-200 bg-white p-10">

        <Link href="/" className="career-brand pb-5">
            <img
            src="/images/icon.svg"
            alt=""
            width={32}
            height={32}
            />
            <span>Career Hunter</span>
        </Link>

        <hr className="pb-8 text-gray-300"/>

          <article
            className="
              prose
              prose-slate
              max-w-none
              prose-h1:text-3xl
              prose-h2:mt-10
              prose-h2:text-2xl
              prose-h3:text-xl
              prose-headings:font-bold
              prose-table:border-collapse
              prose-th:border
              prose-th:border-slate-200
              prose-th:bg-slate-100
              prose-th:p-3
              prose-td:border
              prose-td:border-slate-200
              prose-td:p-3
              prose-a:text-blue-600
            "
          >
            <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
                pre: ({ node, children, ...props }) => {
                const child = Children.toArray(children)[0];

                if (
                    isValidElement<{
                    className?: string;
                    children?: ReactNode;
                    }>(child) &&
                    child.props.className?.includes("language-mermaid")
                ) {
                    return (
                    <div className="mermaid not-prose my-6 overflow-x-auto rounded-lg border border-slate-200 bg-white p-6">
                        {String(child.props.children).trim()}
                    </div>
                    );
                }

                return <pre {...props}>{children}</pre>;
                },
            }}
            >
            {content}
            </ReactMarkdown>
          </article>

        </div>
      </main>
      <Script
        id="mermaid-renderer"
        strategy="afterInteractive"
        >
        {`
            (async function () {
            const { default: mermaid } = await import(
                "https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs"
            );

            mermaid.initialize({
                startOnLoad: false,
                theme: "neutral",
                securityLevel: "strict"
            });

            let rendering = false;

            async function renderDiagrams() {
                if (rendering) return;

                const nodes = document.querySelectorAll(
                ".mermaid:not([data-processed])"
                );

                if (!nodes.length) return;

                rendering = true;

                try {
                await mermaid.run({ nodes });
                } finally {
                rendering = false;
                }
            }

            await renderDiagrams();

            const observer = new MutationObserver(renderDiagrams);

            observer.observe(document.body, {
                childList: true,
                subtree: true
            });
            })().catch(console.error);
        `}
        </Script>
    </>
  );
}