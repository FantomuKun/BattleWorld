// Screen manager: one dialog at a time on a stack, with focus trap, arrow keys and Esc.
import { h } from './dom.js';

const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), a[href]';
export function createScreens(root, { onChange }) {
  const stack = [];
  const focusables = (el) => [...el.querySelectorAll(FOCUSABLE)].filter((x) => x.offsetParent !== null);
  const top = () => stack[stack.length - 1] ?? null;

  function move(e, list, at, by) {
    e.preventDefault();
    const next = list[at < 0 ? (by > 0 ? 0 : list.length - 1) : (at + by + list.length) % list.length];
    next.focus(); next.scrollIntoView({ block: 'nearest' });
  }
  // Nearest control in the arrow's direction; falls back to the document order.
  function step(e, list, at, code) {
    const by = code === 'ArrowDown' || code === 'ArrowRight' ? 1 : -1, vertical = code === 'ArrowDown' || code === 'ArrowUp';
    if (at < 0) { move(e, list, at, by); return; }
    const a = list[at].getBoundingClientRect();
    let best = null, score = Infinity;
    for (const el of list) {
      if (el === list[at]) continue;
      const b = el.getBoundingClientRect(), dx = b.x + b.width / 2 - a.x - a.width / 2, dy = b.y + b.height / 2 - a.y - a.height / 2;
      const along = (vertical ? dy : dx) * by, across = Math.abs(vertical ? dx : dy);
      if (along > 4 && along + across * 2 < score) { score = along + across * 2; best = el; }
    }
    if (best) { e.preventDefault(); best.focus(); best.scrollIntoView({ block: 'nearest' }); } else move(e, list, at, by);
  }

  return {
    top,
    is: (name) => top()?.name === name,
    open(name, title, content, { onBack = null, first = null, cls = '', guard = 0 } = {}) {
      const head = h('h2.title', { id: `title-${name}`, tabindex: '-1' }, title);
      const el = h(`section.screen${cls}`, { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': `title-${name}`, 'data-screen': name }, h('div.sheet', null, head, content));
      const before = top(), back = document.activeElement;
      if (before) before.el.hidden = true;
      root.append(el);
      const screen = { name, el, onBack, back, ready: performance.now() + guard };   // guard: ignore taps for so many ms
      stack.push(screen); onChange(true);
      (first ?? head).focus({ preventScroll: true });
      el.scrollTop = 0;
      return screen;
    },
    close() {
      const s = stack.pop();
      if (!s) return;
      s.el.remove();
      const under = top();
      if (under) { under.el.hidden = false; if (s.back?.isConnected) s.back.focus({ preventScroll: true }); }
      onChange(stack.length > 0);
    },
    clear() { while (stack.length) stack.pop().el.remove(); onChange(false); },
    /** true when the key was used */
    key(e) {
      const s = top();
      if (!s) return false;
      if (e.code === 'Escape') { if (s.onBack && !e.repeat) s.onBack(); return true; }
      const list = focusables(s.el);
      if (!list.length) return false;
      const at = list.indexOf(document.activeElement), type = document.activeElement?.type, sideways = e.code === 'ArrowLeft' || e.code === 'ArrowRight';
      if (e.code === 'Tab') { move(e, list, at, e.shiftKey ? -1 : 1); return true; }
      if (!e.code.startsWith('Arrow') || (sideways && (type === 'range' || type === 'radio'))) return false;   // the control uses the key itself
      step(e, list, at, e.code);
      return true;
    },
  };
}

/** Button that asks once more before it acts. */
export function confirmButton(label, sure, action) {
  let armed = false, timer = 0;
  const arm = (on) => { armed = on; b.textContent = on ? sure : label; b.classList.toggle('danger', on); };
  const b = h('button.wide', { onclick() {
    clearTimeout(timer);
    if (armed) { arm(false); action(); return; }
    arm(true); timer = setTimeout(() => arm(false), 3500);
  } }, label);
  return b;
}
