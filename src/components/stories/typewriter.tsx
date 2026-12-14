"use client";

import { useEffect, useRef, useState } from "react";

// 打字機效果：一句一句打出來、停一下、刪掉、換下一句（離開畫面或「減少動態效果」時直接顯示第一句）
// 外層先用最長那句佔好高度，打字時版面不會跳動
export default function Typewriter({ lines, className = "" }: { lines: string[]; className?: string }) {
  const [index, setIndex] = useState(0);
  const [count, setCount] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const [reduced, setReduced] = useState(false);
  // 離開畫面就暫停打字（省電）
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (reduced || !visible) return;
    const line = Array.from(lines[index]);
    let delay = deleting ? 35 : 90;
    if (!deleting && count === line.length) delay = 2200; // 打完停一下
    if (deleting && count === 0) delay = 350;
    const t = setTimeout(() => {
      if (!deleting && count === line.length) setDeleting(true);
      else if (deleting && count === 0) {
        setDeleting(false);
        setIndex((i) => (i + 1) % lines.length);
      } else setCount((c) => c + (deleting ? -1 : 1));
    }, delay);
    return () => clearTimeout(t);
  }, [count, deleting, index, lines, reduced, visible]);

  const longest = lines.reduce((a, b) => (Array.from(b).length > Array.from(a).length ? b : a), "");
  const shown = reduced ? lines[0] : Array.from(lines[index]).slice(0, count).join("");

  return (
    <span ref={ref} className={`relative block ${className}`}>
      {/* 看不到的最長句子，用來撐住高度 */}
      <span aria-hidden className="invisible">{longest}</span>
      <span aria-hidden className="absolute inset-0">
        {shown}
        <span className="st-caret ml-0.5 inline-block w-[2px] translate-y-[0.15em] bg-current" style={{ height: "1em" }} />
      </span>
      <span className="sr-only">{lines.join("；")}</span>
    </span>
  );
}
