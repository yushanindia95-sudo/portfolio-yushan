import * as THREE from "three";
import { useRef, useMemo, useState, useEffect } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment } from "@react-three/drei";
import {
  BallCollider,
  Physics,
  RigidBody,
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

// Build a crisp 2:1 equirectangular canvas texture with each logo placed twice side-by-side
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

    ctx.drawImage(drawSource, width * 0.25 - drawW / 2, y, drawW, drawH);
    ctx.drawImage(drawSource, width * 0.75 - drawW / 2, y, drawW, drawH);
    texture.needsUpdate = true;
  };
  img.src = src;

  return texture;
}

const sphereGeometry = new THREE.SphereGeometry(1, 24, 24);

// 24 spheres = 4 crisp spheres per brand (balanced cluster, much smoother physics!)
const spheres = [...Array(24)].map((_, i) => ({
  scale: [0.85, 1.05, 0.9, 1.0][i % 4],
  startPos: [
    ((i % 6) - 2.5) * 2.4 + (Math.random() - 0.5) * 0.8,
    (Math.floor(i / 6) - 1.5) * 2.2 - 1.2 + (Math.random() - 0.5) * 0.6,
    (Math.random() - 0.5) * 2.5,
  ] as [number, number, number],
}));

// Reusable scratch vectors (zero per-frame allocations / GC stutter!)
const _impulse = new THREE.Vector3();
const _target = new THREE.Vector3();

type SphereProps = {
  scale: number;
  startPos: [number, number, number];
  material: THREE.MeshStandardMaterial;
  isActive: boolean;
};

function SphereGeo({ scale, startPos, material, isActive }: SphereProps) {
  const api = useRef<RapierRigidBody | null>(null);

  useFrame((_state, delta) => {
    if (!isActive || !api.current) return;
    const dt = Math.min(0.05, delta);
    const t = api.current.translation();
    const len = Math.hypot(t.x, t.y, t.z) || 1;
    // Exact silky radial pull matching the original fluid physics feel (zero GC allocations!)
    _impulse.set(
      (t.x / len) * -50 * dt * scale,
      (t.y / len) * -150 * dt * scale,
      (t.z / len) * -50 * dt * scale
    );
    api.current.applyImpulse(_impulse, true);
  });

  return (
    <RigidBody
      linearDamping={0.75}
      angularDamping={0.15}
      friction={0.2}
      position={startPos}
      ref={api}
      colliders={false}
    >
      <BallCollider args={[scale]} />
      <mesh
        scale={scale}
        geometry={sphereGeometry}
        material={material}
        rotation={[0.25, 0.9, 0.2]}
      />
    </RigidBody>
  );
}

type PointerProps = {
  isActive: boolean;
};

const _pointerLerp = new THREE.Vector3();

function Pointer({ isActive }: PointerProps) {
  const ref = useRef<RapierRigidBody>(null);

  useFrame(({ pointer, viewport }) => {
    if (!isActive || !ref.current) return;
    _target.set(
      (pointer.x * viewport.width) / 2,
      (pointer.y * viewport.height) / 2,
      0
    );
    // Smooth lerp so cursor pushes spheres fluidly instead of teleporting into them
    _pointerLerp.lerp(_target, 0.2);
    ref.current.setNextKinematicTranslation(_pointerLerp);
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
  const containerRef = useRef<HTMLDivElement | null>(null);
  // Start active immediately once lazy-mounted so balls always show on Vercel without extra scrolling
  const [isActive, setIsActive] = useState(true);
  // Spawn spheres 1-by-1 so entering the section never causes a physics/GPU spike
  const [visibleCount, setVisibleCount] = useState(1);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        setIsActive(entries.some((entry) => entry.isIntersecting));
      },
      { rootMargin: "200px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Progressively add 1 ball every 110ms while active until all spheres are loaded
  useEffect(() => {
    if (!isActive || visibleCount >= spheres.length) return;
    const timer = setTimeout(() => {
      setVisibleCount((prev) => Math.min(spheres.length, prev + 1));
    }, 110);
    return () => clearTimeout(timer);
  }, [isActive, visibleCount]);

  const materials = useMemo(() => {
    return brands.map((brand) => {
      const texture = createBrandSphereTexture(
        brand.src,
        brand.bg,
        brand.scale,
        brand.recolorBarfootToWhite
      );
      return new THREE.MeshStandardMaterial({
        map: texture,
        emissive: "#ffffff",
        emissiveMap: texture,
        emissiveIntensity: 0.22,
        metalness: 0.08,
        roughness: 0.38,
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
    <div className="techstack" ref={containerRef}>
      <h2>Brands I Worked With</h2>

      <Canvas
        dpr={[1, 1.5]}
        frameloop={isActive ? "always" : "demand"}
        gl={{
          alpha: true,
          stencil: false,
          depth: true,
          antialias: true,
          powerPreference: "high-performance",
        }}
        camera={{ position: [0, 0, 20], fov: 32.5, near: 1, far: 100 }}
        onCreated={(state) => (state.gl.toneMappingExposure = 1.25)}
        className="tech-canvas"
      >
        <ambientLight intensity={0.95} />
        <directionalLight position={[8, 12, 14]} intensity={1.8} color="#ffffff" />
        <directionalLight position={[-10, -4, -6]} intensity={0.9} color="#c7a9ff" />
        <Physics gravity={[0, 0, 0]}>
          <Pointer isActive={isActive} />
          {spheres.slice(0, visibleCount).map((props, i) => (
            <SphereGeo
              key={i}
              scale={props.scale}
              startPos={props.startPos}
              material={materials[i % materials.length]}
              isActive={isActive}
            />
          ))}
        </Physics>
        <Environment
          files="/models/char_enviorment.hdr"
          environmentIntensity={0.45}
          environmentRotation={[0, 4, 2]}
        />
      </Canvas>
    </div>
  );
};

export default TechStack;
