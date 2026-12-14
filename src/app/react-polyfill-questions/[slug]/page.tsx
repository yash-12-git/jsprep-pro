import type { Metadata } from "next";
import PolyfillQuestionPage, {
  polyfillQuestionMetadata,
  polyfillStaticParams,
} from "@/components/polyfill/PolyfillQuestionPage";

interface Props {
  params: Promise<{ slug: string }>;
}

export const revalidate = 3600;
export const dynamicParams = false;

export function generateStaticParams() {
  return polyfillStaticParams("react");
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return polyfillQuestionMetadata("react", slug);
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  return <PolyfillQuestionPage track="react" slug={slug} />;
}
