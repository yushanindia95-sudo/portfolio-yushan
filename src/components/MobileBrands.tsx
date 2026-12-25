import { useEffect, useState } from "react";
import { brands, recolorBarfootLogo } from "./utils/brandData";

const MobileBrands = () => {
  const [barfootSrc, setBarfootSrc] = useState<string | null>(null);

  // Recolor the Barfoot & Thompson logo to crisp white background on mobile too (matches desktop spheres!)
  useEffect(() => {
    const barfoot = brands.find((b) => b.recolorBarfootToWhite);
    if (!barfoot) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const canvas = recolorBarfootLogo(img);
        setBarfootSrc(canvas.toDataURL("image/png"));
      } catch {
        setBarfootSrc(barfoot.src);
      }
    };
    img.src = barfoot.src;
  }, []);

  return (
    <section className="mobile-brands" id="brands">
      <h2>Brands I Worked With</h2>
      <div className="mobile-brands-grid">
        {brands.map((brand) => {
          const src =
            brand.recolorBarfootToWhite && barfootSrc ? barfootSrc : brand.src;
          return (
            <div className="mobile-brand-card" key={brand.name}>
              <img src={src} alt={brand.name} loading="lazy" />
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default MobileBrands;
