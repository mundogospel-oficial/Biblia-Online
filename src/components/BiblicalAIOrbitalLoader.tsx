import React, { useEffect, useRef } from "react";

interface BiblicalAIOrbitalLoaderProps {
  size?: "xs" | "sm" | "md";
  className?: string;
}

export const BiblicalAIOrbitalLoader: React.FC<BiblicalAIOrbitalLoaderProps> = ({
  size = "sm",
  className = "",
}) => {
  const bubble0Ref = useRef<HTMLSpanElement>(null);
  const bubble1Ref = useRef<HTMLSpanElement>(null);
  const bubble2Ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let animId: number;
    const startTime = performance.now();
    const R = size === "xs" ? 5 : size === "sm" ? 7 : 8.5;

    const updateOrbit = (now: number) => {
      const elapsed = (now - startTime) / 1000;
      const baseAngle = elapsed * 3.0;
      const pitch = 0.95 + Math.sin(elapsed * 1.8) * 0.42;
      const roll = elapsed * 1.35;

      const bubbleRefs = [bubble0Ref.current, bubble1Ref.current, bubble2Ref.current];

      for (let i = 0; i < 3; i++) {
        const el = bubbleRefs[i];
        if (!el) continue;

        const theta = baseAngle + (i * 2 * Math.PI) / 3;
        const x0 = Math.cos(theta) * R;
        const y0 = Math.sin(theta) * R;

        const x1 = x0 * Math.cos(roll) - y0 * Math.sin(roll);
        const y1 = x0 * Math.sin(roll) + y0 * Math.cos(roll);

        const x3d = x1;
        const y3d = y1 * Math.cos(pitch);
        const z3d = y1 * Math.sin(pitch);

        const fov = 80;
        const perspective = fov / (fov - z3d);
        const projX = x3d * perspective;
        const projY = y3d * perspective;

        const scale = perspective;
        const depthNorm = (z3d + R) / (2 * R);
        const opacity = 0.65 + depthNorm * 0.35;
        const zIndex = z3d > 0 ? 3 : 1;

        el.style.transform = `translate3d(${projX.toFixed(2)}px, ${projY.toFixed(2)}px, 0px) scale(${scale.toFixed(2)})`;
        el.style.opacity = opacity.toFixed(2);
        el.style.zIndex = `${zIndex}`;
      }

      animId = requestAnimationFrame(updateOrbit);
    };

    animId = requestAnimationFrame(updateOrbit);
    return () => cancelAnimationFrame(animId);
  }, [size]);

  const containerSize = size === "xs" ? "w-4 h-4" : size === "sm" ? "w-5 h-5" : "w-7 h-7";
  const dotSize = size === "xs" ? "w-[3.5px] h-[3.5px]" : size === "sm" ? "w-[4px] h-[4px]" : "w-[5px] h-[5px]";

  return (
    <div className={`relative ${containerSize} flex items-center justify-center shrink-0 ${className}`}>
      {/* Sistema orbital 3D com 3 bolhinhas brancas sólidas idêntico à IA Bíblica */}
      <span
        ref={bubble0Ref}
        className={`absolute ${dotSize} rounded-full bg-white will-change-transform pointer-events-none`}
      />
      <span
        ref={bubble1Ref}
        className={`absolute ${dotSize} rounded-full bg-white will-change-transform pointer-events-none`}
      />
      <span
        ref={bubble2Ref}
        className={`absolute ${dotSize} rounded-full bg-white will-change-transform pointer-events-none`}
      />
    </div>
  );
};
