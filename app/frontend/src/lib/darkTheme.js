const lum = (hex) => { const n = parseInt(hex.slice(1), 16); return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255; };
export const tooDark = (bg, floor = 0.06) => lum(bg) < floor;
export const darkSurface = (bg) => (tooDark(bg) ? '#1b1f27' : bg);
