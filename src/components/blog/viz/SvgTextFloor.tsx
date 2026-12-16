"use client";

import { useEffect } from "react";

/**
 * SVG figures scale down with the screen, and so do their labels: a 9-unit
 * label in a 600-unit-wide figure is about 5px on a phone. This measures each
 * figure's scale and stores it as --svg-s on the <svg>, so viz.module.scss can
 * keep labels at a readable size on small screens.
 */
export function SvgTextFloor() {
  useEffect(() => {
    const sized = new WeakSet<SVGSVGElement>();
    const ro = new ResizeObserver((entries) => {
      for (const e of entries) {
        const svg = e.target as SVGSVGElement;
        const vb = svg.viewBox?.baseVal;
        if (vb && vb.width > 0) svg.style.setProperty("--svg-s", String(e.contentRect.width / vb.width));
      }
    });
    const scan = () =>
      document.querySelectorAll<SVGSVGElement>("article figure svg[viewBox]").forEach((svg) => {
        if (sized.has(svg)) return;
        sized.add(svg);
        ro.observe(svg);
      });
    scan();
    // figures load lazily, so watch for new ones
    const mo = new MutationObserver(scan);
    const root = document.querySelector("article");
    if (root) mo.observe(root, { childList: true, subtree: true });
    return () => {
      ro.disconnect();
      mo.disconnect();
    };
  }, []);
  return null;
}
