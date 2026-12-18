import type { ReactNode } from "react";
import { faqSchema, type FAQItem } from "@/lib/seo/seo";

// Keep the marked-up text and the reader's copy together. Longer answers
// remain available through native disclosures without hydration.
export function Answers({
  items,
  title = "Common questions",
  lead = false,
  children,
}: {
  items?: FAQItem[];
  title?: string;
  lead?: boolean;
  children?: ReactNode;
}) {
  if (!items?.length) return null;
  return (
    <section className="doc-block" id="answers" aria-label={title}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: faqSchema(items) }}
      />
      <h2 className="doc-h2" id={lead ? "answer-1" : undefined}>
        {lead ? items[0].question : title}
      </h2>
      {lead && <p className="doc-lede">{items[0].answer}</p>}
      {children}
      <div className="doc-details">
        {items.map(({ question, answer }, i) =>
          lead && !i ? null : (
            <details key={question} id={"answer-" + (i + 1)}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ),
        )}
      </div>
    </section>
  );
}
