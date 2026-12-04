import $$ from "../TestHelpers"

$$.suite('Issues', () => {

  $$.test('ParentNode.children returns only direct element children #24', () => {
    const doc = $$.dom.createDocument(null, 'root')
    const root = doc.documentElement as any
    const a = doc.createElement('a')
    a.appendChild(doc.createElement('b'))
    root.appendChild(a)
    root.appendChild(doc.createElement('c'))

    $$.deepEqual(Array.from(root.children).map((e: any) => e.localName), ['a', 'c'])
    $$.deepEqual(root.children.length, root.childElementCount)
    $$.deepEqual(doc.children.length, doc.childElementCount)
  })

})
