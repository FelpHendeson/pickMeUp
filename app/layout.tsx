import type { Metadata, Viewport } from "next";
import { ConfirmDialogProvider, ToastProvider } from "./components/ui";
import { ServiceWorkerRegistrar } from "./components/game/pwa";
import "./styles/game.css";

export const metadata: Metadata = {
  title: "Ascensão dos Ecos",
  description: "Administre sua guilda, cuide dos heróis e escale a Torre dos Ecos.",
  applicationName: "Ascensão dos Ecos",
  appleWebApp: {
    capable: true,
    title: "Ecos",
    statusBarStyle: "black-translucent",
  },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: "/icons/icon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icons/icon-180.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#0c0a0f",
  colorScheme: "dark",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>
        <ServiceWorkerRegistrar />
        <ToastProvider>
          <ConfirmDialogProvider>{children}</ConfirmDialogProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
