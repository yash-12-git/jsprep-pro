import { createElement as h } from "react";
import { ImageResponse } from "next/og";
import { getBlogPostBySlug } from "@/lib/cachedQueries";

export const revalidate = 3600;

export async function GET(
  _: Request,
  { params }: { params: Promise<{ kind: string; slug: string }> },
) {
  const { kind, slug } = await params;
  const page =
    kind === "blog"
      ? await getBlogPostBySlug(slug)
      : kind === "roadmap" && slug === "frontend"
        ? { title: "Frontend Developer Roadmap", status: "published" }
        : null;
  if (!page || page.status !== "published")
    return new Response(null, { status: 404 });
  const label = kind === "blog" ? "Article" : "16 weeks / 112 days";
  return new ImageResponse(
    h(
      "div",
      {
        style: {
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#101419",
          color: "#fff",
          width: "100%",
          height: "100%",
          padding: 74,
          borderLeft: "20px solid #f7b83d",
          fontSize: 38,
        },
      },
      h("div", { style: { color: "#f7b83d" } }, "JSPrep Pro"),
      h(
        "div",
        {
          style: {
            fontSize: page.title.length > 75 ? 60 : 76,
            lineHeight: 1.1,
            fontWeight: 700,
          },
        },
        page.title,
      ),
      h("div", { style: { color: "#c3ced9" } }, label),
    ),
    { width: 1200, height: 630 },
  );
}
