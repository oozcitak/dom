import { XMLStringLexer } from "./XMLStringLexer"
import { TokenType, DeclarationToken } from "./interfaces"
import { Document, Node } from "../dom/interfaces"
import {
  DocTypeToken, CDATAToken, CommentToken, TextToken, PIToken,
  ElementToken, ClosingTagToken
} from "./interfaces"
import { namespace as infraNamespace } from "@oozcitak/infra"
import {
  create_document, namespace_extractQName, xml_isName, xml_isLegalChar,
  xml_isPubidChar
} from "../algorithm"
import { LocalNameSet } from "../serializer/LocalNameSet"

// comments, processing instructions, internal general entity declarations and other literals
// for entities; first capture group is the name, second or third is the value
// for other literals; fourth or fifth capture group is the value
const entityDeclRegex = /<!--[\s\S]*?(?:-->|$)|<\?[\s\S]*?(?:\?>|$)|<!ENTITY\s+([^\s%]+)\s+(?:"([^"]*)"|'([^']*)')\s*>|"([^"]*)"|'([^']*)'/g
// predefined entities
const predefinedEntities: { [key: string]: string } = { amp: "&", lt: "<", gt: ">", apos: "'", quot: '"' }

/**
 * Represents a parser for XML content.
 *
 * See: https://html.spec.whatwg.org/#xml-parser
 */
export class XMLParserImpl {

  private _entities: { [key: string]: string } = {}

  /**
   * Parses XML content.
   *
   * @param source - a string containing XML content
   */
  parse(source: string): Document {
    const lexer = new XMLStringLexer(source)
    this._entities = {}

    const doc = create_document()

    let context: Node = doc
    let token = lexer.nextToken()
    while (token.type !== TokenType.EOF) {
      switch (token.type) {
        case TokenType.Declaration:
          const declaration = <DeclarationToken>token
          if (declaration.version !== "1.0") {
            throw new Error("Invalid xml version: " + declaration.version)
          }
          break
        case TokenType.DocType:
          const doctype = <DocTypeToken>token
          if (!xml_isPubidChar(doctype.pubId)) {
            throw new Error("DocType public identifier does not match PubidChar construct.")
          }
          if (!xml_isLegalChar(doctype.sysId) ||
            (doctype.sysId.indexOf('"') !== -1 && doctype.sysId.indexOf("'") !== -1)) {
            throw new Error("DocType system identifier contains invalid characters.")
          }
          if (doctype.internalSubset !== undefined) {
            this._readEntities(doctype.internalSubset)
          }
          context.appendChild(doc.implementation.createDocumentType(
            doctype.name, doctype.pubId, doctype.sysId))
          break
        case TokenType.CDATA:
          const cdata = <CDATAToken>token
          if (!xml_isLegalChar(cdata.data) ||
            cdata.data.indexOf("]]>") !== -1) {
            throw new Error("CDATA contains invalid characters.")
          }
          context.appendChild(doc.createCDATASection(cdata.data))
          break
        case TokenType.Comment:
          const comment = <CommentToken>token
          if (!xml_isLegalChar(comment.data) ||
            comment.data.indexOf("--") !== -1 || comment.data.endsWith("-")) {
            throw new Error("Comment data contains invalid characters.")
          }
          context.appendChild(doc.createComment(comment.data))
          break
        case TokenType.PI:
          const pi = <PIToken>token
          if (pi.target.indexOf(":") !== -1 || (/^xml$/i).test(pi.target)) {
            throw new Error("Processing instruction target contains invalid characters.")
          }
          if (!xml_isLegalChar(pi.data) || pi.data.indexOf("?>") !== -1) {
            throw new Error("Processing instruction data contains invalid characters.")
          }
          context.appendChild(doc.createProcessingInstruction(
            pi.target, pi.data))
          break
        case TokenType.Text:
          const text = <TextToken>token
          // whitespace outside the document element is not part of the tree
          if (context === doc && /^[ \t\n\r]+$/.test(text.data)) break
          if (!xml_isLegalChar(text.data)) {
            throw new Error("Text data contains invalid characters.")
          }
          context.appendChild(doc.createTextNode(this._decodeText(text.data)))
          break
        case TokenType.Element:
          const element = <ElementToken>token

          // inherit namespace from parent
          const [prefix, localName] = namespace_extractQName(element.name)
          if (localName.indexOf(":") !== -1 || !xml_isName(localName)) {
            throw new Error("Node local name contains invalid characters.")
          }
          if (prefix === "xmlns") {
            throw new Error("An element cannot have the 'xmlns' prefix.")
          }
          let namespace = context.lookupNamespaceURI(prefix)

          // override namespace if there is a namespace declaration
          // attribute
          // also lookup namespace declaration attributes
          const nsDeclarations: { [key: string]: string } = {}
          for (const [attName, attValue] of element.attributes) {
            if (attName === "xmlns") {
              namespace = attValue
            } else {
              const [attPrefix, attLocalName] = namespace_extractQName(attName)
              if (attPrefix === "xmlns") {
                if (attLocalName === prefix) {
                  namespace = attValue
                }
                nsDeclarations[attLocalName] = attValue
              }
            }
          }

          if (prefix !== null && namespace === null) {
            throw new Error("Element namespace prefix is not declared.")
          }

          // create the DOM element node
          const elementNode = (namespace !== null ?
            doc.createElementNS(namespace, element.name) :
            doc.createElement(element.name))

          context.appendChild(elementNode)

          // assign attributes
          const localNameSet = new LocalNameSet()

          for (const [attName, attValue] of element.attributes) {
            const [attPrefix, attLocalName] = namespace_extractQName(attName)
            let attNamespace: string | null = null
            if (attPrefix === "xmlns" || (attPrefix === null && attLocalName === "xmlns")) {
              // namespace declaration attribute
              attNamespace = infraNamespace.XMLNS
            } else {
              attNamespace = elementNode.lookupNamespaceURI(attPrefix)
              if (attNamespace !== null && elementNode.isDefaultNamespace(attNamespace)) {
                attNamespace = null
              } else if (attNamespace === null && attPrefix !== null) {
                attNamespace = nsDeclarations[attPrefix] || null
                if (attNamespace === null) {
                  throw new Error("Attribute namespace prefix is not declared.")
                }
              }
            }
            if (localNameSet.has(attNamespace, attLocalName)) {
              throw new Error("Element contains duplicate attributes.")
            }
            localNameSet.set(attNamespace, attLocalName)
            if (attNamespace === infraNamespace.XMLNS) {
              if (attValue === infraNamespace.XMLNS) {
                throw new Error("XMLNS namespace is reserved.")
              }
            }
            if (attLocalName.indexOf(":") !== -1 || !xml_isName(attLocalName)) {
              throw new Error("Attribute local name contains invalid characters.")
            }

            if (attPrefix === "xmlns" && attValue === "") {
              throw new Error("Empty XML namespace is not allowed.")
            }

            if (attNamespace !== null)
              elementNode.setAttributeNS(attNamespace, attName, this._decodeAttributeValue(attValue))
            else
              elementNode.setAttribute(attName, this._decodeAttributeValue(attValue))
          }

          if (!element.selfClosing) {
            context = <Node>elementNode
          }
          break
        case TokenType.ClosingTag:
          const closingTag = <ClosingTagToken>token
          if (closingTag.name !== context.nodeName) {
            throw new Error('Closing tag name does not match opening tag name.')
          }
          /* istanbul ignore else */
          if (context._parent) {
            context = context._parent
          }
          break
      }

      token = lexer.nextToken()
    }
    if (context !== doc) {
      throw new Error("Missing closing tag: " + context.nodeName)
    }
    return doc
  }

  /**
   * Reads entity declarations.
   *
   * @param subset - internal subset of the document type declaration
   */
  private _readEntities(subset: string): void {
    // shortcut: only internal general entities are read, and their values are inserted as text
    // even if they contain markup; parse the replacement text if markup in entities is needed
    for (const [, name, value1, value2, literal1, literal2] of subset.matchAll(entityDeclRegex)) {
      const literal = literal1 ?? literal2
      if (name !== undefined) {
        // the first declaration of an entity is binding
        if (!Object.hasOwn(this._entities, name)) {
          this._entities[name] = this._decodeText(value1 ?? value2)
        }
      } else if (literal !== undefined) {
        // shortcut: declarations in a parameter entity are read even if it is not referenced;
        // expand parameter entity references if that matters
        this._readEntities(literal)
      }
    }
  }

  /**
   * Decodes predefined entities and character references in text.
   *
   * @param text - text value to decode
   */
  private _decodeText(text: string): string {
    if (text == null) return text
    let amp = text.indexOf("&")
    if (amp === -1) return text

    let result = ""
    let last = 0
    while (amp !== -1) {
      // a reference runs up to the next ';' and must not contain another '&'
      const semicolon = text.indexOf(";", amp + 1)
      const nextAmp = text.indexOf("&", amp + 1)
      if (semicolon === -1 || (nextAmp !== -1 && nextAmp < semicolon)) {
        throw new Error("Unescaped '&' character.")
      }
      result += text.slice(last, amp) + this._decodeReference(text.slice(amp + 1, semicolon))
      last = semicolon + 1
      amp = nextAmp
    }
    return result + text.slice(last)
  }

  /**
   * Decodes an entity or character reference, given without its '&' and ';'.
   *
   * @param ref - reference name
   */
  private _decodeReference(ref: string): string {
    if (Object.hasOwn(predefinedEntities, ref)) return predefinedEntities[ref]
    if (/^#x[0-9a-fA-F]+$|^#[0-9]+$/.test(ref)) {
      const hex = ref[1] === "x"
      const code = parseInt(ref.slice(hex ? 2 : 1), hex ? 16 : 10)
      const char = code <= 0x10FFFF ? String.fromCodePoint(code) : ""
      if (char === "" || !xml_isLegalChar(char)) {
        throw new Error("Character reference refers to an invalid character.")
      }
      return char
    }
    if (Object.hasOwn(this._entities, ref)) return this._entities[ref]
    throw new Error("Undefined entity: &" + ref + ";")
  }

  /**
   * Decodes serialized attribute value.
   *
   * @param text - attribute value to decode
   */
  private _decodeAttributeValue(text: string): string {
    return this._decodeText(text)
  }
}
