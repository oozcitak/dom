import { bench, do_not_optimize, run } from "mitata"
import { DOMImplementation, DOMParser, XMLSerializer } from "../src"

const ITEMS = Number(process.env.ITEMS ?? 2_000)
const NS = "http://example.com/ns"

function build() {
  const doc = new DOMImplementation().createDocument(NS, "catalog")
  const root = doc.documentElement!
  for (let i = 0; i < ITEMS; i++) {
    const item = doc.createElementNS(NS, "item")
    item.setAttribute("id", "i" + i)
    item.setAttributeNS("http://www.w3.org/XML/1998/namespace", "xml:lang", "en")
    const name = doc.createElementNS("http://example.com/meta", "m:name")
    name.appendChild(doc.createTextNode(`Item <${i}> & more`))
    item.appendChild(name)
    item.appendChild(doc.createComment(" note " + i))
    const price = doc.createElementNS(NS, "price")
    price.setAttribute("currency", "EUR")
    price.textContent = String(i * 1.5)
    item.appendChild(price)
    root.appendChild(item)
  }
  return doc
}

const doc = build()
const xml = new XMLSerializer().serializeToString(doc)
console.log(`${ITEMS} items, ${(xml.length / 1024 / 1024).toFixed(2)} MB of XML\n`)

bench("build", () => do_not_optimize(build()))
bench("serialize", () => do_not_optimize(new XMLSerializer().serializeToString(doc)))
bench("parse", () => do_not_optimize(new DOMParser().parseFromString(xml, "application/xml")))

void run()
