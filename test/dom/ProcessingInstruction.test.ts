import $$ from "../TestHelpers"

$$.suite('ProcessingInstruction', () => {

  const doc = $$.dom.createDocument('myns', 'root')

  if (!doc.documentElement)
    throw new Error("documentElement is null")

  const node = doc.createProcessingInstruction('program', 'instruction')
  doc.documentElement.appendChild(node)

  $$.test('constructor()', () => {
    $$.deepEqual(node.nodeType, 7)
    $$.deepEqual(node.nodeName, 'program')
    $$.deepEqual(node.target, 'program')
    $$.deepEqual(node.data, 'instruction')
  })

  $$.test('cloneNode()', () => {
    const clonedNode = <any>node.cloneNode()
    $$.notDeepEqual(clonedNode, node)
    $$.deepEqual(clonedNode.nodeType, 7)
    $$.deepEqual(clonedNode.nodeName, 'program')
    $$.deepEqual(clonedNode.target, 'program')
    $$.deepEqual(clonedNode.data, 'instruction')
  })

  $$.test('isEqualNode()', () => {
    const node2 = doc.createProcessingInstruction('program', 'instruction')
    $$.deepEqual(node.isEqualNode(node2), true)
    $$.deepEqual(node.isEqualNode(), false)
  })

  $$.test('_create()', () => {
    const node1 = $$.ProcessingInstruction._create(doc as any, 'target', 'data')
    $$.deepEqual(node1.nodeType, 7)
    $$.deepEqual(node1.nodeName, 'target')
    $$.deepEqual(node1.data, 'data')
  })

  $$.test('attributes from data', () => {
    const doc = $$.dom.createDocument(null, 'root')
    const pi = doc.createProcessingInstruction('xml-stylesheet',
      ' href="a&amp;b.css"  type=\'text/css\' title = "x&#x41;&#66;" ')
    $$.deepEqual(pi.hasAttributes(), true)
    $$.deepEqual(pi.getAttributeNames(), ['href', 'type', 'title'])
    $$.deepEqual(pi.getAttribute('href'), 'a&b.css')
    $$.deepEqual(pi.getAttribute('type'), 'text/css')
    $$.deepEqual(pi.getAttribute('title'), 'xAB')
    $$.deepEqual(pi.getAttribute('none'), null)
    $$.deepEqual(pi.hasAttribute('type'), true)
  })

  $$.test('invalid pseudo-attributes give no attributes', () => {
    const doc = $$.dom.createDocument(null, 'root')
    for (const data of ['a', 'a="1"b="2"', 'a="<"', 'a="&foo;"', 'a="&amp"', '1a="x"', 'a="x\'']) {
      const pi = doc.createProcessingInstruction('t', data)
      $$.deepEqual(pi.hasAttributes(), false, data)
    }
    const empty = doc.createProcessingInstruction('t', '  ')
    $$.deepEqual(empty.hasAttributes(), false)
  })

  $$.test('setAttribute() and removeAttribute() update data', () => {
    const doc = $$.dom.createDocument(null, 'root')
    const pi = doc.createProcessingInstruction('t', 'a="1"')
    pi.setAttribute('b', '<&>"')
    $$.deepEqual(pi.data, 'a="1" b="&lt;&amp;&gt;&quot;"')
    $$.deepEqual(pi.getAttribute('b'), '<&>"')
    pi.removeAttribute('a')
    $$.deepEqual(pi.data, 'b="&lt;&amp;&gt;&quot;"')
    pi.removeAttribute('missing')
    $$.deepEqual(pi.data, 'b="&lt;&amp;&gt;&quot;"')
    $$.throws(() => pi.setAttribute('a=b', 'x'))
  })

  $$.test('setAttribute() rejects names and values that are not XML', () => {
    const doc = $$.dom.createDocument(null, 'root')
    const pi = doc.createProcessingInstruction('t', '')
    $$.throws(() => pi.setAttribute('1a', 'x'), /InvalidCharacterError/)
    $$.throws(() => pi.setAttribute('a', '\u0000'), /InvalidCharacterError/)
    $$.deepEqual(pi.data, '')
  })

  $$.test('toggleAttribute()', () => {
    const doc = $$.dom.createDocument(null, 'root')
    const pi = doc.createProcessingInstruction('t', '')
    $$.deepEqual(pi.toggleAttribute('a'), true)
    $$.deepEqual(pi.data, 'a=""')
    $$.deepEqual(pi.toggleAttribute('a', true), true)
    $$.deepEqual(pi.toggleAttribute('a'), false)
    $$.deepEqual(pi.data, '')
    $$.deepEqual(pi.toggleAttribute('a', false), false)
    $$.throws(() => pi.toggleAttribute('a b'))
  })

  $$.test('changing data updates attributes', () => {
    const doc = $$.dom.createDocument(null, 'root')
    const pi = doc.createProcessingInstruction('t', 'a="1"')
    $$.deepEqual(pi.getAttribute('a'), '1')
    pi.data = 'b="2"'
    $$.deepEqual(pi.getAttribute('a'), null)
    $$.deepEqual(pi.getAttribute('b'), '2')
    const clone = pi.cloneNode() as any
    $$.deepEqual(clone.getAttribute('b'), '2')
  })

})