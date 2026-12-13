"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";

// 圖片載入完成後才淡入（避免圖片一塊一塊出現）；alt 照原本傳入
export default function FadeImage({ className = "", onLoad, ...props }: ImageProps) {
  const [loaded, setLoaded] = useState(false);
  return (
    // eslint-disable-next-line jsx-a11y/alt-text -- alt 由呼叫端傳入
    <Image
      {...props}
      data-loaded={loaded ? "" : undefined}
      onLoad={(e) => {
        setLoaded(true);
        onLoad?.(e);
      }}
      className={`m-img-fade ${className}`}
    />
  );
}
