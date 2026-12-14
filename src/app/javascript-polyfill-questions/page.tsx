import PolyfillHub, { polyfillHubMetadata } from "@/components/polyfill/PolyfillHub";

export const revalidate = 3600;

export const metadata = polyfillHubMetadata("javascript");

export default function Page() {
  return <PolyfillHub track="javascript" />;
}
