// REQ-285/288/330: the MVP's route comes from the use case it was built from (the probe of wb01r9sr8 showed #/ai003uc002/genie, not #/ai015uc001).
export const workRoute = (a = {}) => `/#/${String(a.route || a['uc-id'] || 'ai003uc002').toLowerCase()}/work`;
// The Ask Genie input is already in the aside on a Genie-first App; the only buttons named like "Ask Genie" are Maximize/Close, which must not be clicked to open it.
export const ASK_INPUT = '[aria-label="Ask Genie"] input, [aria-label="Ask Genie"] textarea';
export const needsOpen = (inputCount) => inputCount === 0;
