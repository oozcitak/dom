import { DOMParser, MimeType } from "./interfaces"
import { Document } from "../dom/interfaces"
import { create_document } from "../algorithm"
import { XMLParserImpl } from "./XMLParserImpl"

/**
 * Represents a parser for XML and HTML content.
 * 
 * See: https://w3c.github.io/DOM-Parsing/#the-domparser-interface
 */
export class DOMParserImpl implements DOMParser {

  /** @inheritdoc */
  parseFromString(source: string, mimeType: MimeType): Document {
    if (mimeType === "text/html")
      throw new Error('HTML parser not implemented.')

    // DOMParser replaces lone surrogates with U+FFFD
    source = source.replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, "\uFFFD")

    try {
      const parser = new XMLParserImpl()
      const doc = parser.parse(source)
      doc._contentType = mimeType
      return doc
    } catch (e) {
      const errorNS = "http://www.mozilla.org/newlayout/xml/parsererror.xml"
      const doc = create_document()
      doc._contentType = mimeType
      const root = doc.createElementNS(errorNS, "parsererror") 
      const ele = doc.createElementNS(errorNS, "error")
      ele.setAttribute("message", (e as Error).message)
      root.appendChild(ele)
      doc.appendChild(root)
      return doc
    }
  }
}
