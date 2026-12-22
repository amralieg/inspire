import { createElement as h } from 'react';
import remarkGfm from 'remark-gfm';

export const FEED_PLUGINS = [remarkGfm];
export const FEED_MARKDOWN = ['p', 'strong', 'em', 'code', 'ul', 'ol', 'li', 'table', 'thead', 'tbody', 'tr', 'th', 'td'];
export const FEED_COMPONENTS = {
  p: ({ children }) => h('p', { className: '[&+*]:mt-1.5' }, children),
  ul: ({ children }) => h('ul', { className: 'list-disc ps-5 space-y-0.5' }, children),
  ol: ({ children }) => h('ol', { className: 'list-decimal ps-5 space-y-0.5' }, children),
  code: ({ children }) => h('code', { className: 'px-1 py-px rounded bg-bg-subtle ring-1 ring-inset ring-border font-mono text-[12px]' }, children),
  table: ({ children }) => h('div', { className: 'overflow-x-auto' }, h('table', { className: 'my-1 border-collapse text-[12px]' }, children)),
  th: ({ children }) => h('th', { className: 'border border-border px-2 py-0.5 text-start font-semibold' }, children),
  td: ({ children }) => h('td', { className: 'border border-border px-2 py-0.5' }, children),
};
