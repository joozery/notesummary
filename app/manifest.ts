import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MoneyFlow", short_name: "MoneyFlow", lang: "th", start_url: "/", display: "standalone",
    background_color: "#ffffff", theme_color: "#ffffff",
    icons: [192, 512].map((size) => ({ src: `/icon-${size}.png`, sizes: `${size}x${size}`, type: "image/png" })),
  };
}
