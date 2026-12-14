import PolyfillHub, { polyfillHubMetadata } from "@/components/polyfill/PolyfillHub";

export const revalidate = 3600;

export const metadata = polyfillHubMetadata("react");

export default function Page() {
  return <PolyfillHub track="react" />;
}
