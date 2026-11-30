// Render identity follows the native object, including through array reorder.
// New casts and split children get fresh identities without consuming game RNG.
const ids = new WeakMap<object, number>();
let nextId = 1;
export function visualMotionId(source: object): number {
  let id = ids.get(source);
  if (id === undefined) { id = nextId++; ids.set(source, id); }
  return id;
}
