import { ProcessingInstruction } from "../dom/interfaces"
import { characterData_replaceData } from "./CharacterDataAlgorithm"
import { xml_isName, xml_isLegalChar } from "./XMLAlgorithm"

const predefinedEntities: { [key: string]: string } = {
  "amp": "&", "lt": "<", "gt": ">", "quot": "\"", "apos": "'"
}

/**
 * Parses pseudo-attributes from a string as defined by the rules for parsing
 * pseudo-attributes in "Associating Style Sheets with XML documents".
 * See: https://www.w3.org/TR/xml-stylesheet/#dt-parsing
 *
 * @param data - a string
 *
 * @returns a list of name and value pairs, or `null` if `data` does not match
 * the `PseudoAtts` production.
 */
export function pi_parsePseudoAttributes(data: string): [string, string][] | null {
  /**
   * PseudoAtts ::= PseudoAtt? (S PseudoAtt)* S?
   * PseudoAtt ::= Name S? "=" S? PseudoAttValue
   * PseudoAttValue ::= ('"' ([^"<&] | CharRef | PredefEntityRef)* '"' |
   * "'" ([^'<&] | CharRef | PredefEntityRef)* "'")
   */
  // every character must match the XML Char production
  if (!xml_isLegalChar(data)) return null
  const result: [string, string][] = []
  const att = /([^\s=]+)[ \t\r\n]*=[ \t\r\n]*(?:"([^"<]*)"|'([^'<]*)')/y
  const ws = /[ \t\r\n]+/y
  let pos = 0
  ws.lastIndex = pos
  if (ws.test(data)) pos = ws.lastIndex
  while (pos < data.length) {
    if (result.length !== 0) {
      // pseudo-attributes must be separated by white space
      ws.lastIndex = pos
      if (!ws.test(data)) return null
      pos = ws.lastIndex
      if (pos === data.length) break
    }
    att.lastIndex = pos
    const match = att.exec(data)
    // a name may not appear twice
    if (match === null || !xml_isName(match[1]) || result.some(([name]) => name === match[1])) return null
    const value = pi_decodeValue(match[2] ?? match[3])
    if (value === null) return null
    result.push([match[1], value])
    pos = att.lastIndex
  }
  return result
}

/**
 * Replaces character references and predefined entity references in a
 * pseudo-attribute value.
 *
 * @param value - raw value
 *
 * @returns decoded value, or `null` if value contains an invalid reference.
 */
function pi_decodeValue(value: string): string | null {
  if (value.indexOf("&") === -1) return value
  let valid = true
  const decoded = value.replace(/&(?:#x([0-9a-fA-F]+)|#([0-9]+)|([a-z]+))?;?/g, (ref, hex, dec, name) => {
    if (!ref.endsWith(";")) {
      valid = false
    } else if (name !== undefined) {
      if (predefinedEntities[name] === undefined) valid = false
      else return predefinedEntities[name]
    } else if (hex !== undefined || dec !== undefined) {
      const codePoint = parseInt(hex ?? dec, hex !== undefined ? 16 : 10)
      if (codePoint > 0x10FFFF) {
        valid = false
      } else {
        const char = String.fromCodePoint(codePoint)
        if (xml_isLegalChar(char)) return char
        valid = false
      }
    } else {
      valid = false
    }
    return ref
  })
  return valid ? decoded : null
}

/**
 * Returns the attribute map of a processing instruction node, updating it
 * from data if it was invalidated.
 *
 * @param pi - a processing instruction node
 */
export function pi_attributeMap(pi: ProcessingInstruction): Map<string, string> {
  if (pi._attributeMap === null) {
    /**
     * To update attributes from data, given pi:
     * 1. Clear pi’s attribute map.
     * 2. Let result be the parsing result of invoking the rules for parsing
     * pseudo-attributes from a string given pi’s data.
     * 3. If result is an error, then return.
     * 4. For each pseudo-attribute pseudoAttr of result: set pi’s attribute
     * map[pseudoAttr’s name] to pseudoAttr’s value.
     *
     * The attribute map is computed lazily: "update attributes from data"
     * (in replace data) clears the cached map, and it is parsed on first
     * access.
     */
    const map = new Map<string, string>()
    const result = pi_parsePseudoAttributes(pi._data)
    if (result !== null) {
      for (const [name, value] of result) {
        map.set(name, value)
      }
    }
    pi._attributeMap = map
  }
  return pi._attributeMap
}

/**
 * Updates the data of a processing instruction node from its attribute map.
 *
 * @param pi - a processing instruction node
 */
export function pi_updateDataFromAttributes(pi: ProcessingInstruction): void {
  /**
   * 1. Let data be the empty string.
   * 2. For each name → value of pi’s attribute map:
   * 2.1. If data is not the empty string, then append U+0020 SPACE to data.
   * 2.2. Append name, "=" and '"' to data.
   * 2.3. Replace any "&" in value with "&amp;", "<" with "&lt;", ">" with
   * "&gt;" and '"' with "&quot;".
   * 2.4. Append value and '"' to data.
   * 3. Replace data of pi with 0, pi’s length, data, and true.
   */
  const parts: string[] = []
  for (const [name, value] of pi_attributeMap(pi)) {
    parts.push(name + '="' + value.replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;") + '"')
  }
  characterData_replaceData(pi, 0, pi._data.length, parts.join(" "), true)
}
