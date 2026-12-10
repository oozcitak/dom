import $$ from "../TestHelpers"

$$.suite('ParentNode', () => {

  const doc = $$.dom.createDocument('myns', 'n:root')

  if (!doc.documentElement)
    throw new Error("documentElement is null")

  const de = doc.documentElement

  const child1 = doc.createTextNode('child1')
  const child2 = doc.createElement('child2')
  const child3 = doc.createTextNode('child3')
  const child4 = doc.createElement('child4')
  const child5 = doc.createTextNode('child5')
  de.appendChild(child1)
  de.appendChild(child2)
  de.appendChild(child3)
  de.appendChild(child4)
  de.appendChild(child5)

  $$.test('children', () => {
    $$.deepEqual(de.children.length, 2)
    $$.deepEqual(de.children[0], child2)
    $$.deepEqual(de.children[1], child4)
  })

  $$.test('firstElementChild', () => {
    $$.deepEqual(de.firstElementChild, child2)
    $$.deepEqual(child2.firstElementChild, null)
  })

  $$.test('lastElementChild', () => {
    $$.deepEqual(de.lastElementChild, child4)
    $$.deepEqual(child2.lastElementChild, null)
  })

  $$.test('childElementCount', () => {
    $$.deepEqual(de.childElementCount, 2)
  })

  $$.test('prepend() with element node', () => {
    const doc = $$.dom.createDocument('myns', 'n:root')

    if (!doc.documentElement)
      throw new Error("documentElement is null")

    const de = doc.documentElement
    de.appendChild(doc.createTextNode('txt'))
    de.appendChild(doc.createElement('ele'))

    de.prepend(doc.createElement('node1'),
      doc.createTextNode('text1'),
      'text2',
      doc.createTextNode('text3'),
      doc.createElement('node2'))

    $$.deepEqual($$.printTree(doc), $$.t`
      n:root (ns:myns)
        node1
        # text1
        # text2
        # text3
        node2
        # txt
        ele
      `)
  })

  $$.test('prepend() with document fragment node', () => {
    const doc = $$.dom.createDocument('myns', 'n:root')
    const frag = doc.createDocumentFragment()

    frag.appendChild(doc.createTextNode('txt'))
    frag.appendChild(doc.createElement('ele'))

    frag.prepend(doc.createElement('node1'),
      doc.createTextNode('text1'),
      'text2',
      doc.createTextNode('text3'),
      doc.createElement('node2'))

    $$.deepEqual($$.printTree(frag), $$.t`
      node1
      # text1
      # text2
      # text3
      node2
      # txt
      ele
      `)
  })

  $$.test('prepend() with document node', () => {
    const doc = $$.dom.createDocument('myns', 'n:root')

    doc.prepend(doc.createComment('comment1'))

    $$.deepEqual($$.printTree(doc), $$.t`
      ! comment1
      n:root (ns:myns)
      `)
  })

  $$.test('append() with element node', () => {
    const doc = $$.dom.createDocument('myns', 'n:root')

    if (!doc.documentElement)
      throw new Error("documentElement is null")

    const de = doc.documentElement
    de.appendChild(doc.createTextNode('txt'))
    de.appendChild(doc.createElement('ele'))

    de.append(doc.createElement('node1'),
      doc.createTextNode('text1'),
      'text2',
      doc.createTextNode('text3'),
      doc.createElement('node2'))

    $$.deepEqual($$.printTree(doc), $$.t`
      n:root (ns:myns)
        # txt
        ele
        node1
        # text1
        # text2
        # text3
        node2
      `)
  })

  $$.test('append() with document fragment node', () => {
    const doc = $$.dom.createDocument('myns', 'n:root')
    const frag = doc.createDocumentFragment()

    frag.appendChild(doc.createTextNode('txt'))
    frag.appendChild(doc.createElement('ele'))

    frag.append(doc.createElement('node1'),
      doc.createTextNode('text1'),
      'text2',
      doc.createTextNode('text3'),
      doc.createElement('node2'))

    $$.deepEqual($$.printTree(frag), $$.t`
      # txt
      ele
      node1
      # text1
      # text2
      # text3
      node2
      `)
  })

  $$.test('append() with document node', () => {
    const doc = $$.dom.createDocument('myns', 'n:root')

    doc.append(doc.createComment('comment1'))

    $$.deepEqual($$.printTree(doc), $$.t`
      n:root (ns:myns)
      ! comment1
      `)
  })

  $$.test('replaceChildren()', () => {
    const doc = $$.dom.createDocument('myns', 'n:root')
    const root = doc.documentElement as any
    root.append(doc.createElement('a'), 'text', doc.createElement('b'))
    root.replaceChildren(doc.createElement('c'), 'new')
    $$.deepEqual($$.printTree(doc), $$.t`
      n:root (ns:myns)
        c
        # new
      `)
    root.replaceChildren()
    $$.deepEqual(root.childNodes.length, 0)
  })

  $$.test('replaceChildren() replaces document element', () => {
    const doc = $$.dom.createDocument('myns', 'n:root')
    doc.replaceChildren(doc.createElement('other'))
    $$.deepEqual(doc.documentElement?.localName, 'other')
    $$.throws(() => doc.replaceChildren(doc.createElement('a'), doc.createElement('b')))
    $$.throws(() => doc.replaceChildren('text'))
  })

  $$.test('moveBefore()', () => {
    const doc = $$.dom.createDocument('myns', 'n:root')
    const root = doc.documentElement as any
    const a = doc.createElement('a')
    const b = doc.createElement('b')
    const c = doc.createElement('c')
    root.append(a, b, c)
    root.moveBefore(c, a)
    $$.deepEqual([...root.childNodes], [c, a, b])
    a.moveBefore(b, null)
    $$.deepEqual([...root.childNodes], [c, a])
    $$.deepEqual(b.parentNode, a)
    root.moveBefore(c, c)
    $$.deepEqual([...root.childNodes], [c, a])
  })

  $$.test('moveBefore() errors', () => {
    const doc = $$.dom.createDocument('myns', 'n:root')
    const root = doc.documentElement as any
    const a = doc.createElement('a')
    root.append(a)
    // different tree
    $$.throws(() => root.moveBefore(doc.createElement('x'), null))
    // ancestor
    $$.throws(() => a.moveBefore(root, null))
    // child not in parent
    const b = doc.createElement('b')
    root.append(b)
    $$.throws(() => root.moveBefore(a, doc.createElement('y')))
    // only elements and character data
    $$.throws(() => root.moveBefore(doc.doctype ?? doc.createDocumentFragment(), null))
    // text under document
    const t = doc.createTextNode('t')
    root.append(t)
    $$.throws(() => doc.moveBefore(t, null))
    // second element under document
    $$.throws(() => doc.moveBefore(a, null))
  })

  $$.test('querySelector()', () => {
    const doc = $$.dom.createDocument('myns', 'n:root')
    $$.strictEqual(doc.querySelector('*'), doc.documentElement)
    $$.strictEqual(doc.querySelector('x'), null)
    $$.throws(() => doc.querySelector('a b,'))
  })

  $$.test('querySelectorAll()', () => {
    const doc = $$.dom.createDocument('myns', 'n:root')
    doc.documentElement!.appendChild(doc.createElement('a'))
    $$.deepEqual(doc.querySelectorAll('*').length, 2)
    // the scoping element itself is not a result
    $$.deepEqual(doc.documentElement!.querySelectorAll('*').length, 1)
  })

})