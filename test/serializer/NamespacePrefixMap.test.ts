import $$ from "../TestHelpers"
import { NamespacePrefixMap } from "../../src/serializer/NamespacePrefixMap"

$$.suite('NamespacePrefixMap', () => {

  $$.test('copy() is independent of the original', () => {
    const a = new NamespacePrefixMap()
    a.set("x", "ns1")
    const b = a.copy()
    b.set("y", "ns1")
    $$.deepEqual(a.get("y", "ns1"), "x")
    $$.deepEqual(b.get("y", "ns1"), "y")

    a.set("z", "ns2")
    $$.deepEqual(a.get(null, "ns2"), "z")
    $$.deepEqual(b.get(null, "ns2"), null)

    const c = b.copy()
    c.set("w", null)
    $$.deepEqual(b.has("w", null), false)
    $$.deepEqual(c.has("w", null), true)
  })

})
