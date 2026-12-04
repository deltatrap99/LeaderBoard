/** Dải tuyết đọng: "cap" phủ mép trên một khối, "drift" là đồi tuyết phía dưới trang. Chỉ trang trí. */

function bumps(width: number, seed: number) {
  // Dãy vòm tuyết bán kính khác nhau, tất định (không random mỗi lần render)
  let x = 0;
  let s = seed;
  let d = 'M0,0 ';
  while (x < width) {
    s = (s * 9301 + 49297) % 233280;
    const w = 22 + (s / 233280) * 30;
    const h = 5 + ((s >> 3) % 7);
    const nx = Math.min(x + w, width);
    d += `L${x.toFixed(1)},0 Q${((x + nx) / 2).toFixed(1)},${(h * 2).toFixed(1)} ${nx.toFixed(1)},0 `;
    x = nx;
  }
  return d + `L${width},0 Z`;
}

const CAP = bumps(1000, 7);

export function SnowCap() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1000 24"
      preserveAspectRatio="none"
      className="absolute left-0 right-0 top-0 w-full h-3 sm:h-4 pointer-events-none z-[5]"
    >
      <path d={CAP} fill="#fff" opacity="0.96" />
    </svg>
  );
}

export function SnowDrift({ dark }: { dark?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 60"
      preserveAspectRatio="none"
      className="block w-full h-8 sm:h-12 pointer-events-none"
      style={{ filter: 'drop-shadow(0 -2px 3px rgba(0,0,0,0.10))' }}
    >
      <path
        d="M0,60 L0,34 C120,10 240,8 360,26 C480,44 600,40 720,22 C840,4 960,6 1080,26 C1200,44 1320,36 1440,16 L1440,60 Z"
        fill={dark ? '#cbd5e1' : '#ffffff'}
      />
    </svg>
  );
}
