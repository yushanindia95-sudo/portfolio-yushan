export interface BrandItem {
  name: string;
  src: string;
  bg: string;
  scale: number;
  recolorBarfootToWhite: boolean;
}

export const brands: BrandItem[] = [
  {
    name: "Barfoot & Thompson",
    src: "/brands/Barfoot_&_Thompson_Logo_Stacked_Negative.jpg",
    bg: "#ffffff",
    scale: 0.44,
    recolorBarfootToWhite: true,
  },
  {
    name: "Fundmaster",
    src: "/brands/fundmaster-logo.webp",
    bg: "#ffffff",
    scale: 0.42,
    recolorBarfootToWhite: false,
  },
  {
    name: "Hidden Gems Productions",
    src: "/brands/HG_Logo-01.png",
    bg: "#ffffff",
    scale: 0.36,
    recolorBarfootToWhite: false,
  },
  {
    name: "The Indian Weekender",
    src: "/brands/indian-weekender-advertising.webp",
    bg: "#ffffff",
    scale: 0.42,
    recolorBarfootToWhite: false,
  },
  {
    name: "All Seasons Mortgage",
    src: "/brands/Logo_1.png",
    bg: "#ffffff",
    scale: 0.42,
    recolorBarfootToWhite: false,
  },
  {
    name: "Yash Tribe",
    src: "/brands/website.webp",
    bg: "#ffffff",
    scale: 0.34,
    recolorBarfootToWhite: false,
  },
];

// Convert the navy-background Barfoot & Thompson logo to a clean white background
// while turning the white text into crisp navy (#133470) and keeping the yellow '&' gold.
export function recolorBarfootLogo(img: HTMLImageElement): HTMLCanvasElement {
  const off = document.createElement("canvas");
  off.width = img.naturalWidth || img.width;
  off.height = img.naturalHeight || img.height;
  const octx = off.getContext("2d")!;
  octx.drawImage(img, 0, 0);

  const imgData = octx.getImageData(0, 0, off.width, off.height);
  const d = imgData.data;

  const textR = 0x13,
    textG = 0x34,
    textB = 0x70;
  const bgR = 19,
    bgG = 52,
    bgB = 112;
  const maxDist = Math.hypot(255 - bgR, 255 - bgG, 255 - bgB);

  for (let i = 0; i < d.length; i += 4) {
    const r = d[i],
      g = d[i + 1],
      b = d[i + 2];

    const yellowness = Math.min(r, g) - b;
    if (yellowness > 55) {
      const t = Math.min(1, Math.max(0, (yellowness - 55) / 80));
      d[i] = Math.round(255 * (1 - t) + r * t);
      d[i + 1] = Math.round(255 * (1 - t) + g * t);
      d[i + 2] = Math.round(255 * (1 - t) + b * t);
      continue;
    }

    const distToBg = Math.hypot(r - bgR, g - bgG, b - bgB);
    const t = Math.min(1, Math.max(0, distToBg / maxDist));

    d[i] = Math.round(255 + (textR - 255) * t);
    d[i + 1] = Math.round(255 + (textG - 255) * t);
    d[i + 2] = Math.round(255 + (textB - 255) * t);
  }

  octx.putImageData(imgData, 0, 0);
  return off;
}
