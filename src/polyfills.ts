/**
 * Small polyfills for the newer built-ins this app uses, so browsers a year or
 * two old (older Safari and iOS especially) still work. Imported first by the
 * UI and by every worker entry, since workers don't share the page's globals.
 */
/* oxlint-disable no-extend-native, unicorn/no-array-sort, unicorn/no-array-reverse */

function withResolvers<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function toSorted<T>(this: T[], compare?: (a: T, b: T) => number) {
  return Array.prototype.slice.call(this).sort(compare);
}

function toReversed<T>(this: T[]) {
  return Array.prototype.slice.call(this).reverse();
}

if (!Promise.withResolvers) Promise.withResolvers = withResolvers;

for (const [name, value] of [
  ["toSorted", toSorted],
  ["toReversed", toReversed],
] as const) {
  if (!(name in Array.prototype)) {
    Object.defineProperty(Array.prototype, name, { configurable: true, writable: true, value });
  }
}
