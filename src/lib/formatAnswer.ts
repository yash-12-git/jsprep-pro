import { parseFragment, type DefaultTreeAdapterMap } from "parse5";
import { escapeCodeTags } from "./escapeCodeTags";
import { demoteH1 } from "./seo/seo";

const blocks = new Set([
  "br",
  "p",
  "pre",
  "li",
  "div",
  "tr",
  "td",
  "th",
  "h2",
  "h3",
  "h4",
]);

function readerText(node: DefaultTreeAdapterMap["node"]): string {
  if ("value" in node) return node.value;
  if (!("childNodes" in node)) return "";
  if ("tagName" in node && ["style", "script"].includes(node.tagName))
    return "";
  const text = node.childNodes.map(readerText).join("");
  return "tagName" in node && blocks.has(node.tagName)
    ? "\n" + text + "\n"
    : text;
}

// Protect literal JSX before demoting document headings. Parse the exact HTML
// shown to readers so comparison operators and entities survive in FAQ text.
export function formatAnswer(source: string) {
  const html = demoteH1(escapeCodeTags(source));
  const text = readerText(parseFragment(html)).trim();
  return { html, text };
}
