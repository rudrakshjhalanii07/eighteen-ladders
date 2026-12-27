import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Eighteen Ladders",
    short_name: "Ladders",
    description: "Learn 18 scales on piano, guitar and flute, 18 beats on the drums, 18 taals on the tabla and 18 moves on the DJ console.",
    start_url: "/",
    display: "standalone",
    background_color: "#161618",
    theme_color: "#161618",
    icons: [
      { src: "/icons/ladder-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/ladder-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/ladder-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
