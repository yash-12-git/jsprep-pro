/**
 * DownloadPDFButton
 *
 * Links straight to the cheat sheet's PDF in /public, so one tap saves a real
 * file on any device (the old print dialog route didn't, on phones), and search
 * engines can find the PDF itself. The PDFs are rendered from the pages' print
 * styles by scripts/render-cheatsheet-pdfs.sh; re-run it after editing a sheet.
 */

const DownloadIcon = () => (
  <svg
    aria-hidden="true"
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" y1="15" x2="12" y2="3" />
  </svg>
);

export default function DownloadPDFButton({ href }: { href: string }) {
  return (
    <a href={href} download className="no-print btn btn--primary">
      <DownloadIcon /> Download PDF
    </a>
  );
}
