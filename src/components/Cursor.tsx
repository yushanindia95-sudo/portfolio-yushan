import { useEffect, useRef } from "react";
import "./styles/Cursor.css";
import gsap from "gsap";

const Cursor = () => {
  const cursorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cursor = cursorRef.current;
    if (!cursor) return;

    let hover = false;
    let userMoved = false;
    let rafId = 0;

    // Always start the glowing ball BELOW the viewport (bottom-center) so it rises up smoothly
    const startX = window.innerWidth / 2;
    const startY = window.innerHeight + 80;
    const introTargetY = window.innerHeight * 0.46;
    const mousePos = { x: startX, y: introTargetY };
    const cursorPos = { x: startX, y: startY };

    cursor.style.transform = `translate3d(${cursorPos.x}px, ${cursorPos.y}px, 0)`;

    const onMouseMove = (e: MouseEvent) => {
      userMoved = true;
      mousePos.x = e.clientX;
      mousePos.y = e.clientY;
    };

    document.addEventListener("mousemove", onMouseMove, { passive: true });

    let prevTime = performance.now();
    const loop = (now: number) => {
      const dt = Math.min((now - prevTime) / 1000, 0.05);
      prevTime = now;

      if (!hover) {
        // Gentle rise when entering from the bottom; crisp response once user moves the mouse
        const speed = userMoved ? 12 : 4.2;
        const alpha = 1 - Math.exp(-speed * dt);
        cursorPos.x += (mousePos.x - cursorPos.x) * alpha;
        cursorPos.y += (mousePos.y - cursorPos.y) * alpha;
        cursor.style.transform = `translate3d(${cursorPos.x}px, ${cursorPos.y}px, 0)`;
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    const cleanups: (() => void)[] = [];
    document.querySelectorAll("[data-cursor]").forEach((item) => {
      const element = item as HTMLElement;
      const onOver = (e: MouseEvent) => {
        const target = e.currentTarget as HTMLElement;
        const rect = target.getBoundingClientRect();

        if (element.dataset.cursor === "icons") {
          cursor.classList.add("cursor-icons");
          gsap.to(cursor, { x: rect.left, y: rect.top, duration: 0.15 });
          cursor.style.setProperty("--cursorH", `${rect.height}px`);
          hover = true;
        }
        if (element.dataset.cursor === "disable") {
          cursor.classList.add("cursor-disable");
        }
      };
      const onOut = () => {
        cursor.classList.remove("cursor-disable", "cursor-icons");
        hover = false;
      };
      element.addEventListener("mouseover", onOver);
      element.addEventListener("mouseout", onOut);
      cleanups.push(() => {
        element.removeEventListener("mouseover", onOver);
        element.removeEventListener("mouseout", onOut);
      });
    });

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener("mousemove", onMouseMove);
      cleanups.forEach((fn) => fn());
    };
  }, []);

  return <div className="cursor-main" ref={cursorRef}></div>;
};

export default Cursor;
