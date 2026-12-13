// 流動粒子背景：位置用固定的亂數種子算，伺服器和瀏覽器畫出來一樣（不會對不起來）
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

export default function Particles({ count = 36, seed = 7 }: { count?: number; seed?: number }) {
  const rand = seeded(seed);
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: count }, (_, i) => {
        const size = 1 + rand() * 2.5;
        return (
          <span
            key={i}
            className="ft-particle"
            style={
              {
                left: `${rand() * 100}%`,
                top: `${30 + rand() * 70}%`,
                width: size,
                height: size,
                "--dur": `${10 + rand() * 14}s`,
                "--delay": `${-rand() * 20}s`,
                "--drift": `${(rand() - 0.5) * 80}px`,
                "--alpha": `${0.35 + rand() * 0.5}`,
              } as React.CSSProperties
            }
          />
        );
      })}
    </div>
  );
}
