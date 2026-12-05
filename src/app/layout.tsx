import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Hardik Sonawane | AI/ML Engineer",
  description: "3D portfolio of Hardik Sonawane, AI/ML and Deep Learning Engineer.",
  openGraph: {
    title: "Hardik Sonawane | AI/ML Engineer",
    description: "The Neural Verse: a 3D portfolio of AI/ML projects, skills and experience.",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("hs-theme");if(t===null)t="black";if(t&&/^(cherry|emerald|ice|gold|rose|lime|pistachio|lavender|sand|white|black)$/.test(t))document.documentElement.dataset.theme=t}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
