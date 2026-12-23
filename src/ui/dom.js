// Small DOM helpers. Text always goes in as a text node.
export const SPRITE = new URL('./icons.svg', import.meta.url).href;
const SVG = 'http://www.w3.org/2000/svg';

/** h('button.primary', { onclick, 'aria-label': 'x' }, child, ...) */
export function h(spec, props, ...children) {
  const [tag, ...classes] = spec.split('.'), el = document.createElement(tag || 'div');
  if (classes.length) el.className = classes.join(' ');
  if (tag === 'button') el.type = 'button';
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}
export function icon(id, cls = '') {
  const svg = document.createElementNS(SVG, 'svg'), use = document.createElementNS(SVG, 'use');
  svg.setAttribute('class', `icon ${cls}`.trim()); svg.setAttribute('viewBox', '0 0 32 32'); svg.setAttribute('aria-hidden', 'true');
  use.setAttribute('href', `${SPRITE}#${id}`); svg.append(use);
  svg.show = (next) => use.setAttribute('href', `${SPRITE}#${next}`);
  return svg;
}
export const attackIcon = (id) => `atk-${id.toLowerCase().replace(/ /g, '_')}`;

// Writers that touch the DOM only when the value changes.
export function textCell(el, format = String) { let last; return (v) => { if (v !== last) { last = v; el.textContent = format(v); } }; }
export function barCell(el) { let last = -1; return (ratio) => { const v = Math.round(Math.max(0, Math.min(1, ratio || 0)) * 1000); if (v !== last) { last = v; el.style.transform = `scaleX(${v / 1000})`; } }; }
export function flagCell(el, cls) { let last = null; return (on) => { on = !!on; if (on !== last) { last = on; el.classList.toggle(cls, on); } }; }
export function hiddenCell(el) { let last = null; return (hidden) => { hidden = !!hidden; if (hidden !== last) { last = hidden; el.hidden = hidden; } }; }
