export interface PrintSize {
  label: string;
  price: number;
}

export interface PrintFamily {
  id: string;
  name: string;
  tagline: string;
  description: string;
  sizes: PrintSize[];
  note: string;
}

// Retail prices are set to a 60% margin over the Bay Photo Lab wholesale
// cost plus $9.99 standard shipping: retail = (wholesale + 9.99) / 0.4,
// rounded up to a friendly number. Wall-art shipping runs higher than
// $9.99, so canvas / metal / framed margins land a few points under 60%
// until real shipping is confirmed on a test order.
export const PRINT_FAMILIES: PrintFamily[] = [
  {
    id: "paper",
    name: "Archival Paper Print",
    tagline: "The classic — museum-grade lustre",
    description:
      "Your restored photo printed on archival photographic paper, with the same lustre finish museums use. Rated to last 100+ years on display.",
    sizes: [
      { label: '8" wide × 10" high', price: 35 },
      { label: '8" wide × 12" high', price: 35 },
      { label: '11" wide × 14" high', price: 45 },
      { label: '12" wide × 12" high', price: 40 },
      { label: '12" wide × 18" high', price: 55 },
      { label: '16" wide × 16" high', price: 80 },
      { label: '16" wide × 20" high', price: 80 },
      { label: '18" wide × 24" high', price: 75 },
      { label: '20" wide × 20" high', price: 100 },
      { label: '20" wide × 24" high', price: 100 },
      { label: '20" wide × 30" high', price: 125 },
      { label: '24" wide × 24" high', price: 125 },
      { label: '24" wide × 32" high', price: 150 },
      { label: '24" wide × 36" high', price: 175 },
      { label: '30" wide × 40" high', price: 200 },
    ],
    note: "Ships in 2–3 business days after restoration.",
  },
  {
    id: "canvas",
    name: "Canvas Gallery Wrap",
    tagline: "Ready to hang, no frame needed",
    description:
      "Printed on museum-quality canvas, hand-stretched over a wooden frame and ready to hang the day it arrives. The gallery look, without the gallery trip.",
    sizes: [
      { label: '8" wide × 8" high', price: 175 },
      { label: '8" wide × 10" high', price: 175 },
      { label: '8" wide × 12" high', price: 185 },
      { label: '10" wide × 10" high', price: 185 },
      { label: '10" wide × 14" high', price: 215 },
      { label: '10" wide × 20" high', price: 240 },
      { label: '11" wide × 14" high', price: 210 },
      { label: '12" wide × 12" high', price: 210 },
      { label: '12" wide × 18" high', price: 245 },
      { label: '12" wide × 24" high', price: 315 },
      { label: '14" wide × 14" high', price: 230 },
      { label: '16" wide × 16" high', price: 245 },
      { label: '16" wide × 20" high', price: 265 },
      { label: '20" wide × 30" high', price: 370 },
      { label: '24" wide × 36" high', price: 485 },
    ],
    note: "Ships in 4–5 business days after restoration.",
  },
  {
    id: "metal",
    name: "MetalPrint",
    tagline: "Luminous, waterproof, unforgettable",
    description:
      "Your photo infused directly into coated aluminum — colors glow like the image is lit from within. Scratch-resistant, waterproof, and made to outlive us all.",
    sizes: [
      { label: '5" wide × 7" high', price: 75 },
      { label: '8" wide × 8" high', price: 85 },
      { label: '8" wide × 10" high', price: 90 },
      { label: '8" wide × 12" high', price: 105 },
      { label: '10" wide × 14" high', price: 150 },
      { label: '11" wide × 14" high', price: 145 },
      { label: '16" wide × 16" high', price: 205 },
      { label: '16" wide × 20" high', price: 250 },
      { label: '16" wide × 24" high', price: 300 },
      { label: '18" wide × 24" high', price: 340 },
      { label: '20" wide × 30" high', price: 325 },
      { label: '24" wide × 36" high', price: 625 },
    ],
    note: "Ships in 3–5 business days after restoration.",
  },
  {
    id: "framed",
    name: "Framed Print",
    tagline: "Gallery-ready, straight out of the box",
    description:
      "Your restored photo matted and set in a handcrafted wood or metal frame with protective acrylic. Hang it the day it arrives — no framing shop needed.",
    sizes: [
      { label: '8" wide × 10" high', price: 165 },
      { label: '11" wide × 14" high', price: 180 },
      { label: '16" wide × 20" high', price: 260 },
      { label: '24" wide × 36" high', price: 475 },
    ],
    note: "Ships in 6–7 business days after restoration.",
  },
];

export function formatPrice(price: number): string {
  return `$${price.toLocaleString("en-US")}`;
}
