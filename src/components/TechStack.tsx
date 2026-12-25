import * as THREE from "three";
import { useRef, useMemo, useState, useEffect } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment } from "@react-three/drei";
import { EffectComposer, N8AO } from "@react-three/postprocessing";
import {
  BallCollider,
  Physics,
  RigidBody,
  CylinderCollider,
  RapierRigidBody,
} from "@react-three/rapier";

const brands = [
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

// Smoothly convert the navy-background Barfoot & Thompson logo to a clean white background
// while turning the white text into crisp navy (#133470) and keeping the yellow '&' gold.
function recolorBarfootLogo(img: HTMLImageElement): HTMLCanvasElement {
  const off = document.createElement("canvas");
  off.width = img.naturalWidth || img.width;
  off.height = img.naturalHeight || img.height;
  const octx = off.getContext("2d")!;
  octx.drawImage(img, 0, 0);

  const imgData = octx.getImageData(0, 0, off.width, off.height);
  const d = imgData.data;

  // Target brand navy for the text on white ball
  const textR = 0x13, textG = 0x34, textB = 0x70;
  // Approximate original background navy (#133470)
  const bgR = 19, bgG = 52, bgB = 112;

  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];

    // Detect yellow/gold '&' pixels (warm hue: R & G much higher than B)
    const yellowness = Math.min(r, g) - b;
    if (yellowness > 55) {
      // Blend anti-aliased edge cleanly against white
      const t = Math.min(1, Math.max(0, (yellowness - 55) / 80));
      d[i] = Math.round(255 * (1 - t) + r * t);
      d[i + 1] = Math.round(255 * (1 - t) + g * t);
      d[i + 2] = Math.round(255 * (1 - t) + b * t);
      continue;
    }

    // For background->text pixels, compute luminance blend factor (0 = navy bg, 1 = white text)
    const distToBg = Math.hypot(r - bgR, g - bgG, b - bgB);
    const maxDist = Math.hypot(255 - bgR, 255 - bgG, 255 - bgB);
    const t = Math.min(1, Math.max(0, distToBg / maxDist));

    // Map bg (t=0) -> white (255,255,255), text (t=1) -> brand navy (#133470)
    d[i] = Math.round(255 + (textR - 255) * t);
    d[i + 1] = Math.round(255 + (textG - 255) * t);
    d[i + 2] = Math.round(255 + (textB - 255) * t);
  }

  octx.putImageData(imgData, 0, 0);
  return off;
}

// Build a crisp 2:1 equirectangular canvas texture with each logo placed twice side-by-side
// (matching the original sphere UV layout so logos stay legible from every angle)
function createBrandSphereTexture(
  src: string,
  bg: string,
  scale: number,
  recolorBarfootToWhite = false
): THREE.CanvasTexture {
  const width = 1024;
  const height = 512;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    const drawSource: CanvasImageSource = recolorBarfootToWhite
      ? recolorBarfootLogo(img)
      : img;
    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const maxW = width * scale;
    const maxH = height * 0.56;
    const ratio = Math.min(maxW / srcW, maxH / srcH);
    const drawW = srcW * ratio;
    const drawH = srcH * ratio;
    const y = (height - drawH) / 2;

    // Place twice around the equator (25% and 75%) so the logo always faces the viewer
    ctx.drawImage(drawSource, width * 0.25 - drawW / 2, y, drawW, drawH);
    ctx.drawImage(drawSource, width * 0.75 - drawW / 2, y, drawW, drawH);
    texture.needsUpdate = true;
  };
  img.src = src;

  return texture;
}

const sphereGeometry = new THREE.SphereGeometry(1, 28, 28);

const spheres = [...Array(30)].map((_, i) => ({
  scale: [0.78, 1, 0.85, 1, 1][i % 5],
}));

type SphereProps = {
  vec?: THREE.Vector3;
  scale: number;
  r?: typeof THREE.MathUtils.randFloatSpread;
  material: THREE.MeshPhysicalMaterial;
  isActive: boolean;
};

function SphereGeo({
  vec = new THREE.Vector3(),
  scale,
  r = THREE.MathUtils.randFloatSpread,
  material,
  isActive,
}: SphereProps) {
  const api = useRef<RapierRigidBody | null>(null);

  useFrame((_state, delta) => {
    if (!isActive) return;
    delta = Math.min(0.1, delta);
    const impulse = vec
      .copy(api.current!.translation())
      .normalize()
      .multiply(
        new THREE.Vector3(
          -50 * delta * scale,
          -150 * delta * scale,
          -50 * delta * scale
        )
      );

    api.current?.applyImpulse(impulse, true);
  });

  return (
    <RigidBody
      linearDamping={0.75}
      angularDamping={0.15}
      friction={0.2}
      position={[r(20), r(20) - 25, r(20) - 10]}
      ref={api}
      colliders={false}
    >
      <BallCollider args={[scale]} />
      <CylinderCollider
        rotation={[Math.PI / 2, 0, 0]}
        position={[0, 0, 1.2 * scale]}
        args={[0.15 * scale, 0.275 * scale]}
      />
      <mesh
        castShadow
        receiveShadow
        scale={scale}
        geometry={sphereGeometry}
        material={material}
        rotation={[0.3, 1, 1]}
      />
    </RigidBody>
  );
}

type PointerProps = {
  vec?: THREE.Vector3;
  isActive: boolean;
};

function Pointer({ vec = new THREE.Vector3(), isActive }: PointerProps) {
  const ref = useRef<RapierRigidBody>(null);

  useFrame(({ pointer, viewport }) => {
    if (!isActive) return;
    const targetVec = vec.lerp(
      new THREE.Vector3(
        (pointer.x * viewport.width) / 2,
        (pointer.y * viewport.height) / 2,
        0
      ),
      0.2
    );
    ref.current?.setNextKinematicTranslation(targetVec);
  });

  return (
    <RigidBody
      position={[100, 100, 100]}
      type="kinematicPosition"
      colliders={false}
      ref={ref}
    >
      <BallCollider args={[2]} />
    </RigidBody>
  );
}

const TechStack = () => {
  const [isActive, setIsActive] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY || document.documentElement.scrollTop;
      const threshold = document
        .getElementById("work")!
        .getBoundingClientRect().top;
      setIsActive(scrollY > threshold);
    };
    document.querySelectorAll(".header a").forEach((elem) => {
      const element = elem as HTMLAnchorElement;
      element.addEventListener("click", () => {
        const interval = setInterval(() => {
          handleScroll();
        }, 10);
        setTimeout(() => {
          clearInterval(interval);
        }, 1000);
      });
    });
    window.addEventListener("scroll", handleScroll);
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);
  const materials = useMemo(() => {
    return brands.map((brand) => {
      const texture = createBrandSphereTexture(
        brand.src,
        brand.bg,
        brand.scale,
        brand.recolorBarfootToWhite
      );
      return new THREE.MeshPhysicalMaterial({
        map: texture,
        emissive: "#ffffff",
        emissiveMap: texture,
        emissiveIntensity: 0.26,
        metalness: 0.25,
        roughness: 0.75,
        clearcoat: 0.18,
      });
    });
  }, []);

  useEffect(() => {
    return () => {
      materials.forEach((mat) => {
        mat.map?.dispose();
        mat.dispose();
      });
    };
  }, [materials]);

  return (
    <div className="techstack">
      <h2>Brands I Worked With</h2>

      <Canvas
        shadows
        gl={{ alpha: true, stencil: false, depth: false, antialias: false }}
        camera={{ position: [0, 0, 20], fov: 32.5, near: 1, far: 100 }}
        onCreated={(state) => (state.gl.toneMappingExposure = 1.5)}
        className="tech-canvas"
      >
        <ambientLight intensity={1} />
        <spotLight
          position={[20, 20, 25]}
          penumbra={1}
          angle={0.2}
          color="white"
          castShadow
          shadow-mapSize={[512, 512]}
        />
        <directionalLight position={[0, 5, -4]} intensity={2} />
        <Physics gravity={[0, 0, 0]}>
          <Pointer isActive={isActive} />
          {spheres.map((props, i) => (
            <SphereGeo
              key={i}
              {...props}
              material={materials[i % materials.length]}
              isActive={isActive}
            />
          ))}
        </Physics>
        <Environment
          files="/models/char_enviorment.hdr"
          environmentIntensity={0.5}
          environmentRotation={[0, 4, 2]}
        />
        <EffectComposer enableNormalPass={false}>
          <N8AO color="#0f002c" aoRadius={2} intensity={1.15} />
        </EffectComposer>
      </Canvas>
    </div>
  );
};

export default TechStack;
