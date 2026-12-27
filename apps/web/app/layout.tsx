import type { Metadata } from "next";
import { IBM_Plex_Mono, Public_Sans, Syne } from "next/font/google";
import "./globals.css";
import "./site.css";

import { OverlayPositionEngineInstaller } from "../components/site/overlay-position-engine";
import { SiteThemeProvider } from "../components/site/site-theme";

const syne = Syne({
  subsets: ["latin"],
  variable: "--font-site-display",
  display: "swap",
});

const publicSans = Public_Sans({
  subsets: ["latin"],
  variable: "--font-site-sans",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  weight: ["400", "500"],
  subsets: ["latin"],
  variable: "--font-site-mono",
  display: "swap",
});

const THEME_INIT_SCRIPT = `(function(){
  var root = document.documentElement, scheme, radius;
  try {
    scheme = localStorage.getItem('unikit-color-scheme');
    radius = localStorage.getItem('unikit-theme-radius');
  } catch {}
  root.classList.toggle('dark', scheme === 'dark' || (scheme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches));
  if (['0rem','0.3rem','0.5rem','0.75rem','1rem'].includes(radius)) root.style.setProperty('--radius', radius);
})();`;

export const metadata: Metadata = {
  title: "UniKit UI",
  description:
    "한 import로 React(웹)와 React Native에서 같은 UI — UniKit UI 소개와 컴포넌트 카탈로그",
  metadataBase: new URL("https://ui.ll3.kr"),
  openGraph: {
    title: "UniKit UI",
    description:
      "한 import로 React(웹)와 React Native에서 같은 UI — UniKit UI 소개와 컴포넌트 카탈로그",
    url: "https://ui.ll3.kr",
    siteName: "UniKit UI",
    images: [{ url: "/brand/og.png", width: 2400, height: 1350, alt: "UniKit UI" }],
    locale: "ko_KR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "UniKit UI",
    description:
      "한 import로 React(웹)와 React Native에서 같은 UI",
    images: ["/brand/og.png"],
  },
  icons: {
    icon: [{ url: "/brand/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/brand/icon-512.png", sizes: "512x512", type: "image/png" }],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      suppressHydrationWarning
      className={`${syne.variable} ${publicSans.variable} ${ibmPlexMono.variable}`}
    >
      <body className="site-body antialiased">
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <OverlayPositionEngineInstaller />
        <SiteThemeProvider>{children}</SiteThemeProvider>
      </body>
    </html>
  );
}
