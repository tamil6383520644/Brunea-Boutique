import { useRef } from "react";

/**
 * Returns a ref to attach to an element for a real-time, mouse-driven
 * 3D tilt effect (via CSS custom properties --rx/--ry consumed by the
 * .tilt-3d class). This is a visible, interactive 3D effect rather than
 * a static hover transform.
 */
export default function useTilt3D(maxDegrees = 10) {
  const ref = useRef(null);

  const handleMouseMove = (e) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width; // 0..1
    const py = (e.clientY - rect.top) / rect.height; // 0..1
    const ry = (px - 0.5) * 2 * maxDegrees; // rotateY
    const rx = (0.5 - py) * 2 * maxDegrees; // rotateX
    el.style.setProperty("--ry", `${ry}deg`);
    el.style.setProperty("--rx", `${rx}deg`);
  };

  const handleMouseLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--ry", `0deg`);
    el.style.setProperty("--rx", `0deg`);
  };

  return { ref, handleMouseMove, handleMouseLeave };
}
