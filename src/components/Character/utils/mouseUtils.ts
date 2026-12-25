import * as THREE from "three";

export const handleMouseMove = (
  event: MouseEvent,
  setMousePosition: (x: number, y: number) => void
) => {
  const mouseX = (event.clientX / window.innerWidth) * 2 - 1;
  const mouseY = -(event.clientY / window.innerHeight) * 2 + 1;
  setMousePosition(mouseX, mouseY);
};

export const handleTouchMove = (
  event: TouchEvent,
  setMousePosition: (x: number, y: number) => void
) => {
  const mouseX = (event.touches[0].clientX / window.innerWidth) * 2 - 1;
  const mouseY = -(event.touches[0].clientY / window.innerHeight) * 2 + 1;
  setMousePosition(mouseX, mouseY);
};

export const handleTouchEnd = (
  setMousePosition: (
    x: number,
    y: number,
    interpolationX: number,
    interpolationY: number
  ) => void
) => {
  setTimeout(() => {
    setMousePosition(0, 0, 0.03, 0.03);
    setTimeout(() => {
      setMousePosition(0, 0, 0.1, 0.2);
    }, 1000);
  }, 2000);
};

export const handleHeadRotation = (
  headBone: THREE.Object3D,
  mouseX: number,
  mouseY: number,
  interpolationX: number,
  interpolationY: number,
  lerp: (x: number, y: number, t: number) => number,
  delta = 1 / 60
) => {
  if (!headBone) return;
  // Frame-rate independent damping so head rotation stays smooth at 30/60/120/144fps
  const smoothFactor = (rate: number) =>
    1 - Math.pow(1 - Math.min(Math.max(rate, 0.001), 0.99), Math.min(delta, 0.05) * 60);

  if (window.scrollY < 200) {
    const maxRotation = Math.PI / 6;
    const tY = smoothFactor(interpolationY);
    const tX = smoothFactor(interpolationX);
    headBone.rotation.y = lerp(
      headBone.rotation.y,
      mouseX * maxRotation,
      tY
    );
    let minRotationX = -0.3;
    let maxRotationX = 0.4;
    if (mouseY > minRotationX) {
      if (mouseY < maxRotationX) {
        headBone.rotation.x = lerp(
          headBone.rotation.x,
          -mouseY - 0.5 * maxRotation,
          tX
        );
      } else {
        headBone.rotation.x = lerp(
          headBone.rotation.x,
          -maxRotation - 0.5 * maxRotation,
          tX
        );
      }
    } else {
      headBone.rotation.x = lerp(
        headBone.rotation.x,
        -minRotationX - 0.5 * maxRotation,
        tX
      );
    }
  } else {
    if (window.innerWidth > 1024) {
      const tScroll = smoothFactor(0.03);
      headBone.rotation.x = lerp(headBone.rotation.x, -0.4, tScroll);
      headBone.rotation.y = lerp(headBone.rotation.y, -0.3, tScroll);
    }
  }
};
