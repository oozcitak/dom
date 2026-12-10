import { Element, Attr, NamedNodeMap } from "./interfaces"
import { NotFoundError } from "./DOMException"
import {
  element_getAnAttributeByName, element_getAnAttributeByNamespaceAndLocalName,
  element_setAnAttribute, element_removeAnAttributeByName,
  element_removeAnAttributeByNamespaceAndLocalName
} from "../algorithm"
import { namespace as infraNamespace } from "@oozcitak/infra"
import { legacyPlatformObjectHandler } from "../util/LegacyPlatformObject"

/**
 * Represents a collection of attributes.
 */
export class NamedNodeMapImpl implements NamedNodeMap {

  _element: Element

  /**
   * Initializes a new instance of `NamedNodeMap`.
   * 
   * @param element - parent element
   */
  private constructor(element: Element) {
    this._element = element

    return new Proxy(this, handler)
  }

  /** @inheritdoc */
  get length(): number {
    /**
     * The length attribute’s getter must return the attribute list’s size.
     */
    return this._element._attributeList.length
  }

  /** @inheritdoc */
  item(index: number): Attr | null {
    /**
     * 1. If index is equal to or greater than context object’s attribute list’s
     * size, then return null.
     * 2. Otherwise, return context object’s attribute list[index].
     * 
     */
    return this._element._attributeList[index >>> 0] || null
  }

  /** @inheritdoc */
  [index: number]: Attr

  /** @inheritdoc */
  [Symbol.iterator](): IterableIterator<Attr> {
    return this._element._attributeList[Symbol.iterator]()
  }

  /**
   * Returns the supported property names: the qualified names of the
   * attributes, without duplicates, and for an HTML element in an HTML
   * document, without names containing ASCII upper alphas.
   */
  _supportedPropertyNames(): Set<string> {
    const names = new Set<string>()
    for (const attr of this._element._attributeList) names.add(attr._qualifiedName)
    if (this._element._namespace === infraNamespace.HTML &&
      this._element._nodeDocument._type === "html") {
      for (const name of names) {
        if (/[A-Z]/.test(name)) names.delete(name)
      }
    }
    return names
  }

  /** @inheritdoc */
  getNamedItem(qualifiedName: string): Attr | null {
    /**
     * The getNamedItem(qualifiedName) method, when invoked, must return the 
     * result of getting an attribute given qualifiedName and element.
     */
    return element_getAnAttributeByName(qualifiedName, this._element)
  }

  /** @inheritdoc */
  getNamedItemNS(namespace: string | null, localName: string): Attr | null {
    /**
     * The getNamedItemNS(namespace, localName) method, when invoked, must 
     * return the result of getting an attribute given namespace, localName, 
     * and element.
     */
    return element_getAnAttributeByNamespaceAndLocalName(
      namespace || '', localName, this._element)
  }

  /** @inheritdoc */
  setNamedItem(attr: Attr): Attr | null {
    /**
     * The setNamedItem(attr) and setNamedItemNS(attr) methods, when invoked, 
     * must return the result of setting an attribute given attr and element.
     */
    return element_setAnAttribute(attr, this._element)
  }

  /** @inheritdoc */
  setNamedItemNS(attr: Attr): Attr | null {
    return element_setAnAttribute(attr, this._element)
  }

  /** @inheritdoc */
  removeNamedItem(qualifiedName: string): Attr {
    /**
     * 1. Let attr be the result of removing an attribute given qualifiedName 
     * and element.
     * 2. If attr is null, then throw a "NotFoundError" DOMException.
     * 3. Return attr.
     */
    const attr = element_removeAnAttributeByName(qualifiedName, this._element)

    if (attr === null)
      throw new NotFoundError()

    return attr
  }

  /** @inheritdoc */
  removeNamedItemNS(namespace: string | null, localName: string): Attr {
    /**
     * 1. Let attr be the result of removing an attribute given namespace, 
     * localName, and element.
     * 2. If attr is null, then throw a "NotFoundError" DOMException.
     * 3. Return attr.
     */
    const attr = element_removeAnAttributeByNamespaceAndLocalName(
      namespace || '', localName, this._element)

    if (attr === null)
      throw new NotFoundError()

    return attr
  }

  /**
   * Creates a new `NamedNodeMap`.
   * 
   * @param element - parent element
   */
  static _create(element: Element): NamedNodeMapImpl {
    return new NamedNodeMapImpl(element)
  }
}

const handler = legacyPlatformObjectHandler(NamedNodeMapImpl.prototype,
  ['_element'], (t, name) => t.getNamedItem(name), (t) => t._supportedPropertyNames())
