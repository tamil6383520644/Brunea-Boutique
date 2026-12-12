import React, { useEffect, useRef, useState } from "react";

/**
 * Wraps children and applies a scroll-reveal animation class once
 * the element enters the viewport.
 * variant: "up" | "left" | "right" | "scale" | "stagger"
 */
export default function Reveal({ children, variant = "up", className = "", as: Tag = "div", ...rest }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.unobserve(el);
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -60px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const variantClass =
    variant === "left"
      ? "reveal-left"
      : variant === "right"
      ? "reveal-right"
      : variant === "scale"
      ? "reveal-scale"
      : variant === "clip"
      ? "reveal-clip"
      : variant === "stagger"
      ? "reveal-stagger"
      : "reveal";

  return (
    <Tag ref={ref} className={`${variantClass} ${visible ? "reveal-visible" : ""} ${className}`} {...rest}>
      {children}
    </Tag>
  );
}
