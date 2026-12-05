"use client";

import { useEffect } from "react";

// 前台照片保護：在照片上按右鍵、拖曳照片都不會有反應（後台不受影響）
// 只能擋一般的「另存圖片」，擋不住截圖或開發者工具
export default function ImageGuard() {
  useEffect(() => {
    function block(e: Event) {
      if (window.location.pathname.startsWith("/admin")) return;
      const target = e.target as Element | null;
      if (target?.closest?.("img, picture, video, canvas, svg image")) e.preventDefault();
    }
    document.addEventListener("contextmenu", block);
    document.addEventListener("dragstart", block);
    return () => {
      document.removeEventListener("contextmenu", block);
      document.removeEventListener("dragstart", block);
    };
  }, []);

  return null;
}
