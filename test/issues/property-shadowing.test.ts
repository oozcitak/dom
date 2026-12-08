import $$ from "../TestHelpers"

$$.suite('Issues', () => {

  $$.test('class fields do not shadow prototype properties', () => {
    const doc = $$.dom.createDocument(null, 'root')
    const ele = doc.documentElement as any
    ele.setAttribute('a', 'b')
    const attr = ele.attributes[0]
    const text = doc.createTextNode('t') as any

    $$.deepEqual(attr.specified, true)
    $$.deepEqual(Object.hasOwn(attr, 'specified'), false)
    for (const node of [doc, ele, attr, text, doc.createComment('c'), doc.createDocumentFragment()]) {
      $$.deepEqual(Object.hasOwn(node, '_nodeType'), false)
    }
    // leaf nodes share NodeImpl.prototype._children
    $$.deepEqual(Object.hasOwn(text, '_children'), false)
    for (const node of [ele, text]) {
      $$.deepEqual(Object.hasOwn(node, '_name'), false)
      $$.deepEqual(Object.hasOwn(node, '_assignedSlot'), false)
      $$.deepEqual(node._name, '')
      $$.deepEqual(node._assignedSlot, null)
    }
  })

})
