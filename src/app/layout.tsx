import ProgressSync from "@/components/ProgressSync";
import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/hooks/useAuth";
import { SITE, websiteSchema, organizationSchema, KEYWORDS } from "@/lib/seo/seo";
import Navbar from "@/components/layout/Navbar";
import SiteFooter from "@/components/layout/SiteFooter";
import InviteBanner from "@/components/ui/InviteBanner";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { TrackProvider } from "@/contexts/TrackContext";
import Script from "next/script";
import ClickTracker from "@/components/analytics/ClickTracker";

const TRACK = process.env.NODE_ENV === "production";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.domain),
  title: {
    default: "JavaScript Interview Questions & Practice — JSPrep Pro",
    template: "%s — JSPrep Pro",
  },
  description: SITE.description,
  keywords: [...KEYWORDS.primary, ...KEYWORDS.platform].join(", "),
  authors: [{ name: "JSPrep Pro Team" }],
  creator: SITE.name,
  publisher: SITE.name,
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE.domain,
    siteName: SITE.name,
    title: "Frontend Interview Questions & Practice — JSPrep Pro",
    description: SITE.description,
    images: [
      {
        url: `${SITE.domain}/og-default.png`,
        width: 1200,
        height: 630,
        alt: "JSPrep Pro — Frontend Interview Preparation",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: SITE.twitterHandle,
    creator: SITE.twitterHandle,
    title: "Frontend Interview Questions — JSPrep Pro",
    description: SITE.description,
    images: [`${SITE.domain}/og-default.png`],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("jsprep-theme");document.documentElement.setAttribute("data-theme",t||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"))}catch(e){}`,
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* The App Router root layout covers every page. This rule assumes the Pages Router. */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Host+Grotesk:wght@400;500&family=Atkinson+Hyperlegible+Mono:wght@400;500&display=swap"
        />
        <script
          type="application/ld+json"
          key="website-schema"
          dangerouslySetInnerHTML={{ __html: websiteSchema() }}
        />
        <script
          type="application/ld+json"
          key="org-schema"
          dangerouslySetInnerHTML={{ __html: organizationSchema() }}
        />
        <meta name="application-name" content="JSPrep Pro" />
        <meta name="apple-mobile-web-app-title" content="JSPrep Pro" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
      </head>
      <body className="antialiased">
        {/* Analytics only in production builds, so `yarn dev` sessions don't
            show up as localhost referrals in GA and Clarity. */}
        {TRACK && (
        <>
        <Script id="microsoft-clarity" strategy="afterInteractive">
          {`(function(c,l,a,r,i,t,y){
    if (location.hostname !== "jsprep.pro") return;
    c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
    t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
    y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
  })(window, document, "clarity", "script", "w7h3v1974q");`}
        </Script>
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-E8BZDJRH43"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());
        // A production build run locally (yarn start) would still report
        // as localhost, so only the live site sends data.
        if (location.hostname === 'jsprep.pro') gtag('config', 'G-E8BZDJRH43');
      `}
        </Script>
        </>
        )}
        <ClickTracker />
        <TrackProvider>
          <ThemeProvider>
            <AuthProvider>
              <div className="site-shell">
                <Navbar />
                <ProgressSync />
                <InviteBanner />
                <div className="site-main">{children}</div>
                <SiteFooter />
              </div>
            </AuthProvider>
          </ThemeProvider>
        </TrackProvider>
      </body>
    </html>
  );
}
