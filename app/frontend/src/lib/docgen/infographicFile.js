// REQ-574 / REQ-620 (docsinfo): the infographic as a file the person can download next to the Excel, PDF and PowerPoint. One SVG, drawn by the same code the
// Strategy Docs dialog previews (infographicSvg for the whole catalog, infographicFor for one use case); nothing is installed or fetched to make it.
import { buildDocModel } from './docModel.js';
import { infographicSvg } from './docSvg.js';
import { infographicFor } from './infographicApi.js';
import { buildAgentModel } from './agentModel.js';
import { defaultDocOptions } from './docOptions.js';
import { resolveTheme } from './docStyles.js';
import { nameOfUseCase, trackingIdOf } from '../useCaseFields.js';

export const INFOGRAPHIC_MIME = 'image/svg+xml';
const fileSafe = (s) => String(s ?? '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '').replace(/\s+/g, ' ').trim();
const stem = (s) => String(s ?? '').replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40);

/** { name, svg } of the infographic of the whole catalog (no `useCase`) or of one use case. `svg` is a standalone SVG document. */
export function infographicFile({ businessName = '', useCases = [], values = {}, summary = [], foundations = [], language = 'English', useCase = null, appUrl = '', sessionId = '' } = {}) {
  const options = { ...defaultDocOptions(language, useCase ? 1 : useCases.length), businessName };
  const theme = resolveTheme(options.style, options.palette, options.customColor, options.theme);
  if (useCase) {
    const svg = infographicFor(useCase, { orientation: options.orientation, scenario: '', theme, language, appUrl, sessionId: String(sessionId || '') });
    return { name: `${fileSafe(trackingIdOf(useCase))} ${fileSafe(nameOfUseCase(useCase))}_infograph.svg`.trim(), svg };
  }
  const m = buildDocModel({ businessName, useCases, values, options, summary, foundations });
  const views = buildAgentModel({ businessName, useCases, values, summary, foundations }).ranked;
  return { name: `${stem(businessName) || 'go-inspire'}_infographic.svg`, svg: infographicSvg(m, theme, views) };
}
