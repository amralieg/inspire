// C28 (REQ-571): the two names the Strategy Docs dialog codes against. infographicFor draws one use case as an SVG (the style, palette and
// custom colour pick the theme when no theme is given); INFOGRAPHIC_STYLES lists the scenario layouts with a thumbnail each.
import { infographicFor as draw, infographicStyles } from './designs/infographic.js';
import { resolveTheme } from './docStyles.js';
import { withDocLanguage } from '../valueWizard.js';

export function infographicFor(useCase, { orientation = 'landscape', scenario = '', content = null, theme = null, logo = '', style = '', palette = '', customColor = '', rtl = false, labels = null, language = '', ...story } = {}) {
  const t = theme || (style || palette || customColor ? resolveTheme(style, palette, customColor, 'light') : null);
  const logoHref = logo && typeof logo === 'object' ? String(logo.dataUrl || '') : logo; // the dialog keeps the logo as { name, type, size, dataUrl }
  return withDocLanguage(language, () => draw(useCase, { orientation, scenario, content, theme: t, logo: logoHref, rtl, labels, ...story }));
}

export const INFOGRAPHIC_STYLES = infographicStyles(null).map((s) => ({ id: s.id, name: s.name, description: s.description, get thumbnail() { return s.thumbnails.landscape; }, get thumbnails() { return s.thumbnails; } }));
