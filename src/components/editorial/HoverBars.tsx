"use client";

import { useEffect } from "react";

/**
 * A bar that slides between the rows of a list on hover and flips the
 * hovered row to the opposite tone (paper rows go dark, dark rows go paper).
 *
 * Mark the list with `data-hb` and each row with `data-row`; the bar element
 * is created on first use. Styles live in editorial.scss (.e-hb-bar).
 */
export function HoverBars() {
  useEffect(() => {
    let active: { list: HTMLElement; row: HTMLElement | null } | null = null;

    const barOf = (list: HTMLElement) => {
      let bar = list.querySelector<HTMLElement>(":scope > .e-hb-bar");
      if (!bar) {
        bar = document.createElement("div");
        bar.className = "e-hb-bar";
        bar.setAttribute("aria-hidden", "true");
        list.appendChild(bar);
      }
      return bar;
    };

    const show = (list: HTMLElement, row: HTMLElement) => {
      if (active?.row === row) return;
      const bar = barOf(list);
      const fresh = active?.list !== list;
      if (active && active.list !== list) hide();
      active?.row?.removeAttribute("data-on");

      bar.style.setProperty("--y", `${row.offsetTop}px`);
      bar.style.setProperty("--h", `${row.offsetHeight}px`);
      if (fresh) {
        // jump into place, then wipe in
        bar.classList.add("is-jump");
        bar.classList.remove("is-on");
        void bar.offsetWidth;
        bar.classList.remove("is-jump");
      }
      bar.classList.add("is-on");
      row.setAttribute("data-on", "");
      active = { list, row };
    };

    const hide = () => {
      if (!active) return;
      active.row?.removeAttribute("data-on");
      active.list.querySelector(":scope > .e-hb-bar")?.classList.remove("is-on");
      active = null;
    };

    const find = (t: EventTarget | null) => {
      const row = (t as Element | null)?.closest?.<HTMLElement>("[data-row]");
      const list = row?.parentElement?.closest<HTMLElement>("[data-hb]");
      return row && list ? { row, list } : null;
    };

    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const hit = find(e.target);
      if (hit) show(hit.list, hit.row);
      else if (active && !active.list.contains(e.target as Node)) hide();
    };
    const onFocus = (e: FocusEvent) => {
      const hit = find(e.target);
      if (hit && (e.target as Element).matches(":focus-visible")) show(hit.list, hit.row);
      else hide();
    };
    const onLeaveDoc = (e: PointerEvent) => {
      if (!e.relatedTarget) hide();
    };

    document.addEventListener("pointerover", onOver);
    document.addEventListener("pointerout", onLeaveDoc);
    document.addEventListener("focusin", onFocus);
    return () => {
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("pointerout", onLeaveDoc);
      document.removeEventListener("focusin", onFocus);
    };
  }, []);

  return null;
}
