// REQ-616 (fix616f): the 26 controls the generic walk rated NO-EFFECT, each with its reviewed class. A no-op click is a defect unless
// its class is one of these. classifyNoop() decides from what the page reports about the control, so a new no-op control stays a defect.
export const NOOP_CLASSES = {
  'CURRENT-PAGE': 'aria-current marker: the page it names is the page open, so a click has nothing to change',
  'SELECTED': 'radio or toggle already on (aria-checked or aria-pressed true): a re-click is idempotent',
  'OPEN-PANEL': 'opener of a panel that is open (aria-expanded true): the panels are mutually exclusive, a re-click leaves it open',
  'DISABLED': 'control the page disables until its precondition holds',
  'NOT-A-CONTROL': 'input, label or empty-state text the walk enumerates: not a button',
};
// id -> class. EFFECT ids are controls that did change something once clicked on a fresh page (text, request, scroll or route).
export const CLASSIFIED_26 = {
  'L-HowPrivate': 'EFFECT', 'L-PrivacyDetails': 'EFFECT', 'G-Details': 'EFFECT', 'RUNS-Active': 'EFFECT', 'RUNS-Open': 'EFFECT',
  'RUN-ReadAgain': 'EFFECT', 'RUN-Details': 'EFFECT', 'RUN-HowGroups': 'EFFECT', 'RUN-LoadGroups': 'EFFECT', 'BUILD-04Build': 'EFFECT', 'BUILD-MeetsBar': 'EFFECT',
  'RUN-05Run': 'CURRENT-PAGE', 'RUN-UseCaseCard': 'CURRENT-PAGE', 'REVIEW-03Review': 'CURRENT-PAGE',
  'L-NoProfile': 'SELECTED', 'L-StandardDiscovery': 'SELECTED',
  'G-Input': 'NOT-A-CONTROL', 'RUN-ColumnToLoad': 'DISABLED', 'MON-NoRunOpen': 'NOT-A-CONTROL',
  'ABOUT-01Start': 'CURRENT-PAGE', 'CHANGE-01Start': 'CURRENT-PAGE', 'ABOUT-Theme': 'EFFECT', 'CHANGE-Theme': 'EFFECT',
  'ABOUT-Change': 'EFFECT', 'CHANGE-Change': 'EFFECT', 'ABOUT-Heading': 'OPEN-PANEL',
};
export function classifyNoop({ ownAria = '', tag = '', disabled = false, ownText = '' } = {}) {
  if (/aria-current/.test(ownAria)) return 'CURRENT-PAGE';
  if (disabled) return 'DISABLED';
  if (/aria-(checked|pressed)=true/.test(ownAria)) return 'SELECTED';
  if (/aria-expanded=true/.test(ownAria)) return 'OPEN-PANEL';
  if (tag === 'input' || tag === 'textarea') return 'NOT-A-CONTROL';
  if (/^no run open/i.test(ownText)) return 'NOT-A-CONTROL';
  return 'DEFECT';
}
