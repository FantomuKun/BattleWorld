// Tiny event bus. Payloads are reused by the emitters: listeners must copy what they want to keep.
export function createBus() {
  const lists = new Map();
  return {
    on(type, fn) {
      let l = lists.get(type);
      if (!l) lists.set(type, (l = []));
      l.push(fn);
      return () => { const i = l.indexOf(fn); if (i >= 0) l.splice(i, 1); };
    },
    emit(type, payload) {
      const l = lists.get(type);
      if (!l) return;
      for (let i = 0; i < l.length; i++) {           // in order of registration
        const fn = l[i];
        fn(payload);
        if (l[i] !== fn) i--;                        // the listener removed itself
      }
    },
    count() { let n = 0; for (const l of lists.values()) n += l.length; return n; },
  };
}
