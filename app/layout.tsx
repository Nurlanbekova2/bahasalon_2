import type { Metadata, Viewport } from "next";
import { Fira_Sans_Extra_Condensed, Onest } from "next/font/google";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { PreferencesProvider } from "@/components/preferences";
import { SiteOnly } from "@/components/site-only";
import { SkipLink } from "@/components/skip-link";
import { getCars } from "@/lib/cars";
import { pageMetadata } from "@/lib/metadata";
import { getBranches, getRate } from "@/lib/site";
import "./globals.css";

// cyrillic-ext нужен для кыргызских букв ң, ө, ү.
const onest = Onest({ variable: "--font-onest", subsets: ["cyrillic", "cyrillic-ext", "latin"] });
const fira = Fira_Sans_Extra_Condensed({
  variable: "--font-fira",
  subsets: ["cyrillic", "cyrillic-ext", "latin"],
  weight: "700",
});

// Превью ссылки (app/opengraph-image.jpg) мессенджеры загружают по полному адресу: его даёт адрес сайта из .env.
// На Vercel без этих настроек берём основной адрес проекта, который Vercel передаёт сам.
const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
// Без настроек (своя сборка на компьютере) превью ссылается на локальный сервер.
const siteUrl = (process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL || vercelUrl || `http://localhost:${process.env.PORT || 3000}`).replace(/\/$/, "");

export const metadata: Metadata = {
  ...pageMetadata("home"),
  metadataBase: new URL(siteUrl),
};
export const viewport: Viewport = { themeColor: "#08080a" };

// Тема ставится до первой отрисовки, иначе при светлой теме мигнёт тёмная.
const themeScript = `try{if(localStorage.getItem("theme")==="light")document.documentElement.dataset.theme="light"}catch{}`;

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [rate, { isDemo }, branches] = await Promise.all([getRate(), getCars(), getBranches()]);
  return (
    <html lang="ru" data-theme="dark" suppressHydrationWarning className={`${onest.variable} ${fira.variable} antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <PreferencesProvider rate={rate}>
          <SkipLink />
          <SiteOnly>
            <Header phone={branches.find((branch) => branch.phone)?.phone ?? null} />
          </SiteOnly>
          <main id="main" tabIndex={-1} className="outline-none">
            {children}
          </main>
          <SiteOnly>
            <Footer showSamples={isDemo} />
          </SiteOnly>
        </PreferencesProvider>
      </body>
    </html>
  );
}
