// Small SVG helpers shared by the themes. Numbers only: no user text passes through here.

const r2 = (n) => Math.round(n * 100) / 100;

/** A four-point sparkle centred on (x, y) with radius s. */
export function sparkle(x, y, s, fill, opacity = 1) {
  const k = s * 0.16;
  return (
    `<path d="M${r2(x)} ${r2(y - s)}Q${r2(x + k)} ${r2(y - k)} ${r2(x + s)} ${r2(y)}Q${r2(x + k)} ${r2(y + k)} ${r2(x)} ${r2(y + s)}` +
    `Q${r2(x - k)} ${r2(y + k)} ${r2(x - s)} ${r2(y)}Q${r2(x - k)} ${r2(y - k)} ${r2(x)} ${r2(y - s)}Z" fill="${fill}" opacity="${opacity}"/>`
  );
}

export { r2 };
