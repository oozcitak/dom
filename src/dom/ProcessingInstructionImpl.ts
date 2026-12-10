import { NodeType, ProcessingInstruction, Document } from "./interfaces"
import { CharacterDataImpl } from "./CharacterDataImpl"
import { idl_defineConst } from "../algorithm/WebIDLAlgorithm"
import { InvalidCharacterError } from "./DOMException"
import { xml_isName, xml_isLegalChar } from "../algorithm/XMLAlgorithm"
import {
  pi_attributeMap, pi_updateDataFromAttributes
} from "../algorithm/ProcessingInstructionAlgorithm"

/**
 * Represents a processing instruction node.
 */
export class ProcessingInstructionImpl extends CharacterDataImpl implements ProcessingInstruction {

  declare _nodeType: NodeType

  _target: string
  _attributeMap: Map<string, string> | null = null

  /**
   * Initializes a new instance of `ProcessingInstruction`.
   */
  private constructor(target: string, data: string) {
    super(data)

    this._target = target
  }

  /**
   * Gets the target of the {@link ProcessingInstruction} node.
   */
  get target(): string { return this._target }

  /** @inheritdoc */
  hasAttributes(): boolean {
    /**
     * Return false if this’s attribute map is empty; otherwise true.
     */
    return pi_attributeMap(this).size !== 0
  }

  /** @inheritdoc */
  getAttributeNames(): string[] {
    /**
     * Return the result of getting the keys of this’s attribute map.
     */
    return Array.from(pi_attributeMap(this).keys())
  }

  /** @inheritdoc */
  getAttribute(name: string): string | null {
    /**
     * Return this’s attribute map[name] with default null.
     */
    return pi_attributeMap(this).get(name) ?? null
  }

  /** @inheritdoc */
  setAttribute(name: string, value: string): void {
    /**
     * 1. If name is not a valid attribute local name, then throw an
     * "InvalidCharacterError" DOMException.
     * 2. Set this’s attribute map[name] to value.
     * 3. Update data from attributes given this.
     */
    // pseudo-attribute names and values must match the XML Name and Char productions
    name = String(name)
    value = String(value)
    if (!xml_isName(name))
      throw new InvalidCharacterError(`Invalid attribute name: ${name}.`)
    if (!xml_isLegalChar(value))
      throw new InvalidCharacterError(`Invalid attribute value: ${value}.`)
    pi_attributeMap(this).set(name, value)
    pi_updateDataFromAttributes(this)
  }

  /** @inheritdoc */
  removeAttribute(name: string): void {
    /**
     * 1. If this’s attribute map[name] does not exist, then return.
     * 2. Remove this’s attribute map[name].
     * 3. Update data from attributes given this.
     */
    if (!pi_attributeMap(this).delete(name)) return
    pi_updateDataFromAttributes(this)
  }

  /** @inheritdoc */
  toggleAttribute(name: string, force?: boolean): boolean {
    /**
     * 1. If name is not a valid attribute local name, then throw an
     * "InvalidCharacterError" DOMException.
     * 2. Let attributes be this’s attribute map.
     * 3. If attributes[name] does not exist:
     * 3.1. If force is not given or is true, set attributes[name] to the
     * empty string, update data from attributes given this, and then return
     * true.
     * 3.2. Return false.
     * 4. If force is not given or is false, remove attributes[name], update
     * data from attributes given this, and then return false.
     * 5. Return true.
     */
    name = String(name)
    if (!xml_isName(name))
      throw new InvalidCharacterError(`Invalid attribute name: ${name}.`)
    const attributes = pi_attributeMap(this)
    if (!attributes.has(name)) {
      if (force === undefined || force === true) {
        attributes.set(name, "")
        pi_updateDataFromAttributes(this)
        return true
      }
      return false
    }
    if (force === undefined || force === false) {
      attributes.delete(name)
      pi_updateDataFromAttributes(this)
      return false
    }
    return true
  }

  /** @inheritdoc */
  hasAttribute(name: string): boolean {
    /**
     * Return true if this’s attribute map[name] exists; otherwise false.
     */
    return pi_attributeMap(this).has(name)
  }

  /**
   * Creates a new `ProcessingInstruction`.
   *
   * @param document - owner document
   * @param target - instruction target
   * @param data - node contents
   */
  static _create(document: Document, target: string,
    data: string): ProcessingInstructionImpl {
    const node = new ProcessingInstructionImpl(target, data)
    node._nodeDocument = document
    return node
  }

}

/**
 * Initialize prototype properties
 */
idl_defineConst(ProcessingInstructionImpl.prototype, "_nodeType", NodeType.ProcessingInstruction)
