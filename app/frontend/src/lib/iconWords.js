// One keyword -> icon-name table for the App and every export (docgen imports it). Generic business words only.
export const WORDS = [
  [/forecast|predict|trend|rise/i, 'trendUp'], [/learn|model|cluster|similar/i, 'brain'], [/solver|optimi|pick|plan/i, 'sliders'],
  [/score|chance|risk|probab/i, 'gauge'], [/match|check|test|control|flag/i, 'shield'], [/\bcalls?\b|phone/i, 'phone'], [/list|queue/i, 'checklist'],
  [/map|location|site|place|catchment/i, 'pin'], [/network|link|node|ring|communit/i, 'network'], [/time|wait|hour|day|week/i, 'clock'],
  [/bill|payment|cash/i, 'receipt'], [/margin|cost|price|spend|\$/i, 'coin'], [/compare|peer|bench|baseline/i, 'scale'],
  [/question|ask|answer|summar/i, 'message'], [/dashboard|view|cockpit|explorer|readout|desk|lab/i, 'monitor'],
  [/split|bridge|driver|decompos/i, 'bars'], [/event|log|path|step|flow/i, 'route'], [/accept|override|approve|call\b|keep/i, 'check'],
  [/ship|deliver|transport/i, 'truck'], [/contract|agreement|terms/i, 'document'],
  [/financ|revenue|treasury|bank/i, 'coin'], [/suppl|logistic|inventor|warehouse|procure/i, 'truck'], [/market|campaign|brand/i, 'send'],
  [/sales|order|buy|basket/i, 'cart'], [/group|segment|customer|member|account|people/i, 'users'], [/data|table|history|year/i, 'database'],
  // REQ-626 gaps: domains, use case kinds and families that fell to the generic sparkle. Appended last, so no earlier match changes.
  [/fraud|anomal|leak|reconcil|safety|incident/i, 'alert'], [/secur|privacy/i, 'lock'], [/complian|legal|govern|regulat|audit/i, 'shield'],
  [/lend|credit|loan|insur|underwrit|claim/i, 'wallet'], [/workforce|\bhr\b|talent|employee/i, 'briefcase'], [/outreach/i, 'send'],
  [/product|merchandis|asset|assortment/i, 'box'], [/store|facilit|real estate|propert/i, 'building'], [/aviation|fleet/i, 'truck'],
  [/threshold|tuning|quality|maintenance|operation|service|support|energy|utilit/i, 'gear'], [/pricing/i, 'tag'], [/retention|churn/i, 'refresh'],
  [/loyalty|experience|lookalike/i, 'star'], [/partner|vendor|channel/i, 'handshake'], [/digital|web|\bIT\b|software|technolog/i, 'code'],
  [/telecom/i, 'phone'], [/media|content|comment|written|reason/i, 'message'], [/strateg|root.cause|uplift/i, 'target'],
  [/research|educat|innovat|recommend|next best|experiment/i, 'lightbulb'], [/environment|sustainab|agricult/i, 'globe'],
  [/clinical|patient|pharmac|health/i, 'user'], [/watch/i, 'eye'], [/leading|indicator/i, 'trendUp'], [/process|working capital|collection/i, 'route'],
  [/measure/i, 'gauge'], [/detect|protect/i, 'shield'], [/agent|assistant|\bAI\b|native/i, 'brain'],
];
export const iconFor = (text, fallback = 'sparkles') => (WORDS.find(([re]) => re.test(String(text || ''))) || [0, fallback])[1];

