import { Guard } from "../util"

/**
 * Defines a WebIDL `Const` property on the given object.
 *
 * @param o - object on which to add the property
 * @param name - property name
 * @param value - property value
 */
export function idl_defineConst(o: any, name: string, value: string | number | boolean): void {
  Object.defineProperty(o, name,
    { writable: false, enumerable: true, configurable: false, value: value })
}

/**
 * Converts a value to a WebIDL `DOMString?`: `null` and `undefined` become
 * `null`, anything else is converted to a string.
 *
 * @param value - a value
 */
export function idl_nullableString(value: any): string | null {
  return value === null || value === undefined ? null : String(value)
}

/**
 * Checks that a value is a WebIDL `Node` (or `Node?` if `nullable` is `true`)
 * and throws a `TypeError` otherwise. `undefined` converts to `null` for a
 * nullable node.
 *
 * @param value - a value
 * @param nullable - whether `null` is allowed
 */
export function idl_node(value: any, nullable: boolean = false): any {
  if (nullable && (value === null || value === undefined)) return null
  if (!Guard.isNode(value)) throw new TypeError("Argument is not a Node.")
  return value
}
