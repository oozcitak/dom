import { InvalidCharacterError, NamespaceError } from "../dom/DOMException"
import { namespace as infraNamespace } from "@oozcitak/infra"
import { xml_isName, xml_isQName } from "./XMLAlgorithm"

/**
 * Validates the given qualified name.
 *
 * @param qualifiedName - qualified name
 */
export function namespace_validate(qualifiedName: string): void {
  /**
   * To validate a qualifiedName, throw an "InvalidCharacterError"
   * DOMException if qualifiedName does not match the Name or QName
   * production.
   */
  if (!xml_isName(qualifiedName))
    throw new InvalidCharacterError(`Invalid XML name: ${qualifiedName}`)

  if (!xml_isQName(qualifiedName))
    throw new InvalidCharacterError(`Invalid XML qualified name: ${qualifiedName}.`)
}

/**
 * Determines if a string is a valid namespace prefix: its length is at least 1
 * and it does not contain ASCII whitespace, U+0000 NULL, "/" or ">".
 *
 * @param prefix - a string
 */
export function namespace_isValidNamespacePrefix(prefix: string): boolean {
  return /^[^\t\n\f\r \0/>]+$/.test(prefix)
}

/**
 * Determines if a string is a valid attribute local name: its length is at
 * least 1 and it does not contain ASCII whitespace, U+0000 NULL, "/", "="
 * or ">".
 *
 * @param name - a string
 */
export function namespace_isValidAttributeLocalName(name: string): boolean {
  return /^[^\t\n\f\r \0/=>]+$/.test(name)
}

/**
 * Determines if a string is a valid element local name.
 *
 * @param name - a string
 */
export function namespace_isValidElementLocalName(name: string): boolean {
  /**
   * 1. If name’s length is 0, then return false.
   * 2. If name’s 0th code point is an ASCII alpha, then return false if name
   * contains ASCII whitespace, U+0000 NULL, "/" or ">"; otherwise true.
   * 3. If name’s 0th code point is not ":", "_", or in the range U+0080 to
   * U+10FFFF, then return false.
   * 4. If name’s subsequent code points are not ASCII alphas, ASCII digits,
   * "-", ".", ":", "_", or in the range U+0080 to U+10FFFF, then return false.
   * 5. Return true.
   */
  return /^(?:[A-Za-z][^\0\t\n\f\r />]*|[:_\u0080-\u{10FFFF}][A-Za-z0-9-.:_\u0080-\u{10FFFF}]*)$/u.test(name)
}

/**
 * Determines if a string is a valid doctype name: it does not contain ASCII
 * whitespace, U+0000 NULL, or ">".
 *
 * @param name - a string
 */
export function namespace_isValidDoctypeName(name: string): boolean {
  return /^[^\t\n\f\r \0>]*$/.test(name)
}

/**
 * Validates and extracts a namespace, prefix and localName from the
 * given namespace and qualified name.
 * See: https://dom.spec.whatwg.org/#validate-and-extract.
 *
 * @param namespace - namespace
 * @param qualifiedName - qualified name
 * @param context - whether the name is for an element or an attribute
 *
 * @returns a tuple with `namespace`, `prefix` and `localName`.
 */
export function namespace_validateAndExtract(namespace: string | null, qualifiedName: string,
  context: "element" | "attribute"): [string | null, string | null, string] {

  /**
   * 1. If namespace is the empty string, then set it to null.
   * 2. Let prefix be null.
   * 3. Let localName be qualifiedName.
   * 4. If qualifiedName contains a U+003A (:):
   * 4.1. Set prefix to the part of qualifiedName before the first U+003A (:).
   * 4.2. Set localName to the part of qualifiedName after the first U+003A (:).
   * 4.3. If prefix is not a valid namespace prefix, then throw an
   * "InvalidCharacterError" DOMException.
   */
  if (!namespace) namespace = null

  // steps 2 to 7 depend only on qualifiedName and context, so their result is cached
  const cache = (context === "element" ? _elementNameCache : _attributeNameCache)
  let parts = cache.get(qualifiedName)
  if (parts === undefined) {
    let prefix: string | null = null
    let localName = qualifiedName
    const colon = qualifiedName.indexOf(':')
    if (colon !== -1) {
      prefix = qualifiedName.substring(0, colon)
      localName = qualifiedName.substring(colon + 1)
      if (!namespace_isValidNamespacePrefix(prefix))
        throw new InvalidCharacterError(`Invalid namespace prefix: ${prefix}.`)
    }

    /**
     * 5. Assert: prefix is either null or a valid namespace prefix.
     * 6. If context is "attribute" and localName is not a valid attribute local
     * name, then throw an "InvalidCharacterError" DOMException.
     * 7. If context is "element" and localName is not a valid element local
     * name, then throw an "InvalidCharacterError" DOMException.
     */
    if (context === "attribute" && !namespace_isValidAttributeLocalName(localName))
      throw new InvalidCharacterError(`Invalid attribute local name: ${localName}.`)
    if (context === "element" && !namespace_isValidElementLocalName(localName))
      throw new InvalidCharacterError(`Invalid element local name: ${localName}.`)

    parts = [prefix, localName]
    _cacheSet(cache, qualifiedName, parts)
  }
  const [prefix, localName] = parts

  /**
   * 8. If prefix is non-null and namespace is null, then throw a
   * "NamespaceError" DOMException.
   * 9. If prefix is "xml" and namespace is not the XML namespace, then throw
   * a "NamespaceError" DOMException.
   * 10. If either qualifiedName or prefix is "xmlns" and namespace is not the
   * XMLNS namespace, then throw a "NamespaceError" DOMException.
   * 11. If namespace is the XMLNS namespace and neither qualifiedName nor
   * prefix is "xmlns", then throw a "NamespaceError" DOMException.
   * 12. Return (namespace, prefix, localName).
   */
  if (prefix !== null && namespace === null)
    throw new NamespaceError("Qualified name includes a prefix but the namespace is null.")

  if (prefix === "xml" && namespace !== infraNamespace.XML)
    throw new NamespaceError(`Qualified name includes the "xml" prefix but the namespace is not the XML namespace.`)

  if (namespace !== infraNamespace.XMLNS &&
    (prefix === "xmlns" || qualifiedName === "xmlns"))
    throw new NamespaceError(`Qualified name includes the "xmlns" prefix but the namespace is not the XMLNS namespace.`)

  if (namespace === infraNamespace.XMLNS &&
    (prefix !== "xmlns" && qualifiedName !== "xmlns"))
    throw new NamespaceError(`Qualified name does not include the "xmlns" prefix but the namespace is the XMLNS namespace.`)

  return [namespace, prefix, localName]
}

/**
 * Extracts a prefix and localName from the given qualified name.
 *
 * @param qualifiedName - qualified name
 *
 * @returns an tuple with `prefix` and `localName`.
 */
export function namespace_extractQName(qualifiedName: string): [string | null, string] {

  let result = _qNameCache.get(qualifiedName)
  if (result === undefined) {
    namespace_validate(qualifiedName)

    const parts = qualifiedName.split(':')
    const prefix = (parts.length === 2 ? parts[0] : null)
    const localName = (parts.length === 2 ? parts[1] : qualifiedName)

    result = [prefix, localName]
    _cacheSet(_qNameCache, qualifiedName, result)
  }

  // a copy, so callers can not change the cached tuple
  return [result[0], result[1]]
}

// cache names as they repeat heavily in XML documents
const _maxCacheSize = 1000
const _qNameCache = new Map<string, [string | null, string]>()
const _elementNameCache = new Map<string, [string | null, string]>()
const _attributeNameCache = new Map<string, [string | null, string]>()

function _cacheSet(cache: Map<string, [string | null, string]>, key: string,
  value: [string | null, string]): void {
  // drops the whole cache when full
  if (cache.size >= _maxCacheSize) cache.clear()
  cache.set(key, value)
}
