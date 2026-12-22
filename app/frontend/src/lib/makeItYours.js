export const FIRST_START_QUESTIONS = ['industry', 'role', 'goal'];
export const tourStops = (stops) => stops.slice(0, 5);
export const firstStartPending = (answers) => FIRST_START_QUESTIONS.filter((q) => !answers[q]);
