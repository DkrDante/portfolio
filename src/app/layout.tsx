import "@/once-ui/styles/index.scss";
import "@/once-ui/tokens/index.scss";
import "@/app/resources/terminal.scss";
import "@/app/resources/editorial.scss";

import { Analytics } from "@vercel/analytics/next";
import classNames from "classnames";

import { Footer, Header } from "@/components";
import { RevealObserver } from "@/components/editorial/Reveal";
import { HoverBars } from "@/components/editorial/HoverBars";
import { Glitch } from "@/components/editorial/Glitch";
import { PageTransition } from "@/components/editorial/PageTransition";
import { Cursor } from "@/components/editorial/Cursor";
import { featuredProject } from "@/components/editorial/data";
import { baseURL, style } from "@/app/resources";

import { IBM_Plex_Sans, IBM_Plex_Mono, Bricolage_Grotesque, VT323, Manrope } from "next/font/google";

import { person, home } from "@/app/resources/content";
import { Flex, ToastProvider } from "@/once-ui/components";

export async function generateMetadata() {
  return {
    metadataBase: new URL(`https://${baseURL}`),
    alternates: {
      types: { "application/rss+xml": "/blog/rss.xml" },
    },
    title: home.title,
    description: home.description,
    keywords: ["AI Engineer", "Machine Learning", "MLOps", "LLM", "RAG", "Robotics", "EEG", "Python", "PyTorch", "Portfolio"],
    authors: [{ name: person.name }],
    creator: person.name,
    publisher: person.name,
    formatDetection: {
      email: false,
      address: false,
      telephone: false,
    },
    openGraph: {
      title: `${person.name}'s Portfolio`,
      description: `Portfolio website showcasing ${person.name}'s work as a ${person.role}`,
      url: `https://${baseURL}`,
      siteName: `${person.name}'s Portfolio`,
      locale: "en_US",
      type: "website",
      images: [
        {
          url: `${person.avatar}`,
          width: 640,
          height: 640,
          alt: `${person.name} - ${person.role}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${person.name}'s Portfolio`,
      description: `Portfolio website showcasing ${person.name}'s work as a ${person.role}`,
      images: [person.avatar],
      creator: "@DkrDante",
    },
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
  };
}

const primary = IBM_Plex_Sans({
  variable: "--font-primary",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

const secondary = Bricolage_Grotesque({
  variable: "--font-secondary",
  subsets: ["latin"],
  display: "swap",
});

const tertiary = IBM_Plex_Mono({
  variable: "--font-tertiary",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

const code = IBM_Plex_Mono({
  variable: "--font-code",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

const display = Manrope({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  display: "swap",
});

const wordmark = VT323({
  variable: "--font-wordmark",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

interface RootLayoutProps {
  children: React.ReactNode;
}

export default async function RootLayout({ children }: RootLayoutProps) {
  const featured = featuredProject();
  return (
    <Flex
      as="html"
      lang="en"
      background="page"
      data-neutral={style.neutral}
      data-brand={style.brand}
      data-accent={style.accent}
      data-solid={style.solid}
      data-solid-style={style.solidStyle}
      data-theme={style.theme}
      data-border={style.border}
      data-surface={style.surface}
      data-transition={style.transition}
      className={classNames(
        primary.variable,
        secondary ? secondary.variable : "",
        tertiary ? tertiary.variable : "",
        code.variable,
        wordmark.variable,
        display.variable,
      )}
    >
      <ToastProvider>
        <body className="e-body">
          <a href="#main" className="e-skip">
            Skip to content
          </a>
          <Header featured={featured} />
          <RevealObserver />
        <HoverBars />
        <Glitch />
        <PageTransition />
        <Cursor />
          <main id="main" className="e-main">
            {children}
          </main>
          <Footer />
          <div className="e-grain" aria-hidden />
          <Analytics />
        </body>
      </ToastProvider>
    </Flex>
  );
}
