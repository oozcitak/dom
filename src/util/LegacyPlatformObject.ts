/**
 * A collection exposed as a WebIDL legacy platform object.
 */
interface IndexedCollection {
  readonly length: number
  item(index: number): any
}

/**
 * Returns the array index represented by the property key, or -1 if it is not an array index.
 *
 * @param key - property key
 */
function arrayIndex(key: string): number {
  const index = Number(key) >>> 0
  return String(index) === key && index !== 4294967295 ? index : -1
}

/**
 * Wraps a collection in a proxy that follows the WebIDL rules for legacy platform objects with
 * an indexed and a named property getter, no setters or deleters, and unenumerable named
 * properties (`HTMLCollection` and `NamedNodeMap`).
 * See: https://webidl.spec.whatwg.org/#es-legacy-platform-objects
 *
 * @param target - the collection
 * @param internal - names of the collection's internal slots, hidden from scripts
 * @param namedItem - named property getter, returns `null` for an unsupported name
 * @param supportedNames - the collection's supported property names, in order
 */
export function legacyPlatformObject<T extends IndexedCollection>(target: T,
  internal: string[], namedItem: (name: string) => any,
  supportedNames: () => Iterable<string>): T {

  // the named property visibility algorithm: a name is hidden by own and inherited properties
  const visibleNamedItem = (name: string): any => name in target ? null : namedItem(name)

  return new Proxy(target, {
    get(t, key, receiver) {
      if (typeof key === "string") {
        const index = arrayIndex(key)
        if (index !== -1) {
          return t.item(index) ?? undefined
        } else {
          const item = visibleNamedItem(key)
          if (item !== null) return item
        }
      }
      return Reflect.get(t, key, receiver)
    },
    has(t, key) {
      if (typeof key === "string") {
        const index = arrayIndex(key)
        if (index !== -1) return t.item(index) !== null
        if (visibleNamedItem(key) !== null) return true
      }
      return Reflect.has(t, key)
    },
    getOwnPropertyDescriptor(t, key) {
      if (typeof key === "string") {
        if (internal.includes(key)) return undefined
        const index = arrayIndex(key)
        if (index !== -1) {
          const item = t.item(index)
          return item === null ? undefined :
            { value: item, writable: false, enumerable: true, configurable: true }
        }
        const item = visibleNamedItem(key)
        if (item !== null) {
          return { value: item, writable: false, enumerable: false, configurable: true }
        }
      }
      return Reflect.getOwnPropertyDescriptor(t, key)
    },
    defineProperty(t, key, desc) {
      if (typeof key === "string") {
        // no indexed or named property setters
        if (arrayIndex(key) !== -1) return false
        if (!Object.prototype.hasOwnProperty.call(t, key) && namedItem(key) !== null) return false
      }
      return Reflect.defineProperty(t, key, desc)
    },
    set(t, key, value, receiver) {
      if (typeof key === "string") {
        // indexed properties are read-only; named properties are ignored here and
        // rejected by defineProperty when the receiver is the collection itself
        const index = arrayIndex(key)
        if (index !== -1 && t.item(index) !== null) return false
      }
      return Reflect.set(t, key, value, receiver)
    },
    deleteProperty(t, key) {
      if (typeof key === "string") {
        if (internal.includes(key)) return true
        // no indexed or named property deleters
        const index = arrayIndex(key)
        if (index !== -1) return t.item(index) === null
        if (visibleNamedItem(key) !== null) return false
      }
      return Reflect.deleteProperty(t, key)
    },
    ownKeys(t) {
      const keys = new Set<string | symbol>()
      for (let i = 0; i < t.length; i++) keys.add(String(i))
      for (const name of supportedNames()) {
        if (!(name in t)) keys.add(name)
      }
      for (const key of Reflect.ownKeys(t)) {
        if (typeof key !== "string" || !internal.includes(key)) keys.add(key)
      }
      return [...keys]
    },
    preventExtensions() {
      return false
    }
  })
}
