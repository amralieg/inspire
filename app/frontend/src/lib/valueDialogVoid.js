export const hasVoid = (contentPx, availablePx, maxVoid = 0.4) => availablePx > 0 && (availablePx - contentPx) / availablePx > maxVoid;
export const fillStyle = (contentPx, availablePx) => (hasVoid(contentPx, availablePx) ? { justifyContent: 'center' } : { justifyContent: 'flex-start' });
