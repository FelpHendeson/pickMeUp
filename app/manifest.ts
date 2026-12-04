import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/jogar",
    name: "Ascensão dos Ecos",
    short_name: "Ecos",
    description: "Administre sua guilda, cuide dos heróis e escale a Torre dos Ecos.",
    lang: "pt-BR",
    start_url: "/jogar?source=pwa",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0c0a0f",
    theme_color: "#0c0a0f",
    categories: ["games", "entertainment"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Torre", url: "/jogar?tab=tower", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Enfermaria", url: "/jogar?tab=infirmary", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
