import { useEffect, useRef } from "react";
import * as THREE from "three";
import setCharacter from "./utils/character";
import setLighting from "./utils/lighting";
import { useLoading } from "../../context/LoadingProvider";
import handleResize from "./utils/resizeUtils";
import {
  handleMouseMove,
  handleTouchEnd,
  handleHeadRotation,
  handleTouchMove,
} from "./utils/mouseUtils";
import setAnimations from "./utils/animationUtils";
import { setProgress } from "../Loading";

const Scene = () => {
  const canvasDiv = useRef<HTMLDivElement | null>(null);
  const hoverDivRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef(new THREE.Scene());
  const { setLoading, brandsReady } = useLoading();
  const charReadyRef = useRef(false);
  const brandsReadyRef = useRef(brandsReady);
  const finishLoadingRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    brandsReadyRef.current = brandsReady;
    if (brandsReady && charReadyRef.current && finishLoadingRef.current) {
      finishLoadingRef.current();
      finishLoadingRef.current = null;
    }
  }, [brandsReady]);

  useEffect(() => {
    const containerEl = canvasDiv.current;
    if (!containerEl) return;

    let isDisposed = false;
    let rafId = 0;
    let introTimer: ReturnType<typeof setTimeout> | undefined;
    let safetyTimer: ReturnType<typeof setTimeout> | undefined;
    let animCleanup: (() => void) | undefined;
    let loadedChar: THREE.Object3D | null = null;
    let resizeHandler: (() => void) | undefined;

    const rect = containerEl.getBoundingClientRect();
    const container = { width: rect.width, height: rect.height };
    const aspect = container.width / Math.max(container.height, 1);
    const scene = sceneRef.current;

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(container.width, container.height);
    // Cap pixel ratio to keep startup and animation smooth on high-DPI displays
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1;
    containerEl.appendChild(renderer.domElement);

    const camera = new THREE.PerspectiveCamera(14.5, aspect, 0.1, 1000);
    camera.position.set(0, 13.1, 24.7);
    camera.zoom = 1.1;
    camera.updateProjectionMatrix();

    let headBone: THREE.Object3D | null = null;
    let screenLight: any | null = null;
    let mixer: THREE.AnimationMixer | null = null;
    let introStarted = false;
    let introStartElapsed = 0;
    let userMovedMouse = false;
    let headBlend = 0;
    const headBaseRot = { x: 0, y: 0 };
    let headReady = false;

    const clock = new THREE.Clock();

    const light = setLighting(scene);
    const progress = setProgress((value) => setLoading(value));
    const { loadCharacter } = setCharacter(camera);

    Promise.all([loadCharacter(() => isDisposed), light.envReady]).then(
      async ([gltf]) => {
        if (isDisposed || !gltf) return;

        const animations = setAnimations(gltf);
        animCleanup = animations.cleanup;
        if (hoverDivRef.current) {
          animations.hover(gltf, hoverDivRef.current);
        }
        mixer = animations.mixer;
        const character = gltf.scene;
        loadedChar = character;
        scene.add(character);
        headBone = character.getObjectByName("spine006") || null;
        screenLight = character.getObjectByName("screenlight") || null;

        // Compile all shaders AFTER character, lights, and HDR environment are in the scene
        try {
          await renderer.compileAsync(scene, camera);
        } catch {
          renderer.compile(scene, camera);
        }
        if (isDisposed) return;

        // Prime initial pose & warm up one render frame behind the loading screen
        mixer.update(0);
        renderer.render(scene, camera);

        let finished = false;
        const finishLoading = () => {
          if (finished || isDisposed) return;
          finished = true;
          if (safetyTimer) clearTimeout(safetyTimer);
          progress.loaded().then(() => {
            if (isDisposed) return;
            introTimer = setTimeout(() => {
              if (isDisposed) return;
              introStarted = true;
              introStartElapsed = 0;
              light.turnOnLights();
              animations.startIntro();
            }, 1550);
          });
        };

        // Wait until BOTH the hero character AND Brands I Worked With 3D balls are loaded & pre-warmed
        // (with a 5s safety cap so the loading screen can never hang!)
        charReadyRef.current = true;
        if (brandsReadyRef.current) {
          finishLoading();
        } else {
          finishLoadingRef.current = finishLoading;
          safetyTimer = setTimeout(finishLoading, 5000);
        }

        resizeHandler = () => {
          if (loadedChar) {
            handleResize(renderer, camera, canvasDiv, loadedChar);
          }
        };
        window.addEventListener("resize", resizeHandler);
      }
    );

    // Start tracking from bottom-center (matching the rising purple cursor ball!)
    let mouse = { x: 0, y: -1.0 };
    let interpolation = { x: 0.14, y: 0.22 };

    const onMouseMove = (event: MouseEvent) => {
      userMovedMouse = true;
      handleMouseMove(event, (x, y) => {
        mouse = { x, y };
      });
    };
    const onTouchMove = (e: TouchEvent) => {
      handleTouchMove(e, (x, y) => {
        mouse = { x, y };
      });
    };
    let debounce: ReturnType<typeof setTimeout> | undefined;
    let touchTarget: HTMLElement | null = null;
    const onTouchStart = (event: TouchEvent) => {
      touchTarget = event.target as HTMLElement;
      if (debounce) clearTimeout(debounce);
      debounce = setTimeout(() => {
        touchTarget?.addEventListener("touchmove", onTouchMove, {
          passive: true,
        });
      }, 200);
    };

    const onTouchEnd = () => {
      handleTouchEnd((x, y, interpolationX, interpolationY) => {
        mouse = { x, y };
        interpolation = { x: interpolationX, y: interpolationY };
      });
    };

    document.addEventListener("mousemove", onMouseMove, { passive: true });
    const landingDiv = document.getElementById("landingDiv");
    if (landingDiv) {
      landingDiv.addEventListener("touchstart", onTouchStart, { passive: true });
      landingDiv.addEventListener("touchend", onTouchEnd, { passive: true });
    }

    const animate = () => {
      if (isDisposed) return;
      rafId = requestAnimationFrame(animate);
      // Clamp delta so initial stalls or tab switches never jump the character
      const delta = Math.min(clock.getDelta(), 0.05);
      // Pause hero 3D rendering when scrolled completely off-screen (saves 100% GPU for Work & Brands sections!)
      const charBounds = containerEl.getBoundingClientRect();
      if (charBounds.bottom <= -40) {
        return;
      }
      // Update mixer FIRST so body/arms/blink stay synced
      if (mixer) {
        mixer.update(delta);
      }
      if (headBone) {
        if (introStarted) {
          introStartElapsed += delta;
          // If the user hasn't moved yet, smoothly guide gaze upward with the rising ball from the bottom
          if (!userMovedMouse) {
            const rise = Math.min(1, introStartElapsed / 0.85);
            const eased = 1 - Math.pow(1 - rise, 3);
            mouse.x = 0;
            mouse.y = THREE.MathUtils.lerp(-0.9, 0.18, eased);
          }

          // Hand off spine.006 immediately (no 2-3s delay!) with a crisp smooth blend
          if (!headReady) {
            headBaseRot.x = headBone.rotation.x;
            headBaseRot.y = headBone.rotation.y;
            headBlend = 0;
            headReady = true;
          }
          const blendSpeed = userMovedMouse ? 4.5 : 2.2;
          headBlend = Math.min(1, headBlend + delta * blendSpeed);
          const prevX = headBone.rotation.x;
          const prevY = headBone.rotation.y;
          headBone.rotation.x = headBaseRot.x;
          headBone.rotation.y = headBaseRot.y;
          handleHeadRotation(
            headBone,
            mouse.x,
            mouse.y,
            interpolation.x,
            interpolation.y,
            THREE.MathUtils.lerp,
            delta
          );
          headBaseRot.x = headBone.rotation.x;
          headBaseRot.y = headBone.rotation.y;
          headBone.rotation.x = THREE.MathUtils.lerp(prevX, headBaseRot.x, headBlend);
          headBone.rotation.y = THREE.MathUtils.lerp(prevY, headBaseRot.y, headBlend);
        }
        light.setPointLight(screenLight);
      }
      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      isDisposed = true;
      cancelAnimationFrame(rafId);
      progress.clear();
      if (debounce) clearTimeout(debounce);
      if (introTimer) clearTimeout(introTimer);
      if (safetyTimer) clearTimeout(safetyTimer);
      finishLoadingRef.current = null;
      if (animCleanup) animCleanup();
      if (resizeHandler) window.removeEventListener("resize", resizeHandler);
      document.removeEventListener("mousemove", onMouseMove);
      if (touchTarget) touchTarget.removeEventListener("touchmove", onTouchMove);
      if (landingDiv) {
        landingDiv.removeEventListener("touchstart", onTouchStart);
        landingDiv.removeEventListener("touchend", onTouchEnd);
      }
      scene.clear();
      renderer.dispose();
      if (renderer.domElement.parentElement === containerEl) {
        containerEl.removeChild(renderer.domElement);
      }
    };
  }, [setLoading]);

  return (
    <>
      <div className="character-container">
        <div className="character-model" ref={canvasDiv}>
          <div className="character-rim"></div>
          <div className="character-hover" ref={hoverDivRef}></div>
        </div>
      </div>
    </>
  );
};

export default Scene;
