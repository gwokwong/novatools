/**
 * Marketplace product-image rules used by the compliance checker and the
 * auto-fix pipeline. Sources: Amazon/Ebay/Etsy/Shopify seller documentation
 * (summary-level; always verify against current official specs).
 */

export interface MarketplaceSpec {
  id: string;
  name: string;
  rules: string[];
  fix: {
    canvasSize: number; // square canvas px
    contentScale: number; // fraction of canvas the product should fill
    background: "#ffffff";
    minPx: number; // minimum longest-side for uploads
  };
}

export const MARKETPLACES: MarketplaceSpec[] = [
  {
    id: "amazon",
    name: "Amazon",
    rules: [
      "Main image must have a pure white background (RGB 255,255,255)",
      "Product must fill at least 85% of the image frame",
      "Image must be at least 1000px on the longest side (1600px+ for zoom)",
      "No watermarks, logos, or text overlays",
      "No additional props or accessories not included in the sale",
      "Product must be in focus and professionally lit, no mannequins for apparel main images",
    ],
    fix: { canvasSize: 2000, contentScale: 0.85, background: "#ffffff", minPx: 1000 },
  },
  {
    id: "ebay",
    name: "eBay",
    rules: [
      "Recommended minimum 500px on the longest side, 1600px+ for best quality",
      "Clean background (white recommended) with the product clearly visible",
      "No watermarks, borders, or promotional text",
      "No collages or multiple products in the main image",
    ],
    fix: { canvasSize: 1600, contentScale: 0.9, background: "#ffffff", minPx: 500 },
  },
  {
    id: "etsy",
    name: "Etsy",
    rules: [
      "Recommended at least 2000px wide for zoom",
      "First image should show the product clearly, uncluttered background",
      "No watermarks or text overlays (may reduce visibility in search)",
      "Lifestyle context is allowed but the product should dominate the frame",
    ],
    fix: { canvasSize: 2000, contentScale: 0.85, background: "#ffffff", minPx: 2000 },
  },
  {
    id: "shopify",
    name: "Shopify",
    rules: [
      "Square 2048x2048 recommended for consistent grids",
      "Consistent background across product catalog (white recommended)",
      "No watermarks or text overlays",
      "Product centered with even margins",
    ],
    fix: { canvasSize: 2048, contentScale: 0.85, background: "#ffffff", minPx: 1000 },
  },
];

export function getMarketplace(id: string): MarketplaceSpec | undefined {
  return MARKETPLACES.find((m) => m.id === id);
}
