export const myWorkResponse = (recorded) => (recorded && recorded.length ? { status: 200, items: recorded } : { status: 200, items: [] });
