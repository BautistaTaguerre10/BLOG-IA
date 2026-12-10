import type { Metadata } from "next";
import { headers } from "next/headers";
import { StudyAssistant } from "@/features/study-assistant/components/study-assistant";
import "./globals.css";

const themeScript = `
  (() => {
    try {
      const savedTheme = localStorage.getItem("blog-ia-theme");
      const useNightMode =
        savedTheme === "night" ||
        (!savedTheme && matchMedia("(prefers-color-scheme: dark)").matches);
      document.documentElement.dataset.theme = useNightMode ? "night" : "day";
    } catch {}
  })();
`;

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("host") ?? "localhost:3000";
  const protocol = host.includes("localhost") ? "http" : "https";
  const origin = `${protocol}://${host}`;

  return {
    title: "Blog IA",
    description: "Cursos, videos y documentos de inteligencia artificial en un solo lugar.",
    icons: {
      icon: "/favicon.png",
      shortcut: "/favicon.png",
    },
    openGraph: {
      title: "Blog IA",
      description: "Cursos, videos y documentos en un solo lugar.",
      images: [{ url: `${origin}/og.png`, width: 1200, height: 630 }],
      locale: "es_AR",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: "Blog IA",
      description: "Cursos, videos y documentos en un solo lugar.",
      images: [`${origin}/og.png`],
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        {children}
        <StudyAssistant />
      </body>
    </html>
  );
}
