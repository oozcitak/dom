import $$ from "../TestHelpers"

$$.suite('Selectors', () => {

  const doc = $$.dom.createHTMLDocument()
  const body = doc.getElementsByTagName("body")[0]!
  const make = (tag: string, attrs: Record<string, string> = {}, parent: any = body) => {
    const e = doc.createElement(tag)
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v)
    return parent.appendChild(e)
  }
  const div = make('div', { id: 'main', class: ' box  big' })
  const p1 = make('p', { lang: 'en', title: 'Hello World' }, div)
  const p2 = make('p', { class: 'x' }, div)
  const span = make('span', {}, div)
  const svg = make('svg')
  // an SVG element in an HTML document keeps its case
  const fe = svg.appendChild(doc.createElementNS('http://www.w3.org/2000/svg', 'feBlend'))

  const all = (sel: string, root: any = doc) => Array.from(root.querySelectorAll(sel))

  $$.test('type and universal selectors', () => {
    $$.deepEqual(all('DIV'), [div])
    $$.deepEqual(all('p'), [p1, p2])
    $$.deepEqual(all('feBlend'), [fe])
    $$.deepEqual(all('feblend'), [])
    $$.deepEqual(all('*', div), [p1, p2, span])
  })

  $$.test('id and class selectors', () => {
    $$.deepEqual(all('#main'), [div])
    $$.deepEqual(all('.big'), [div])
    $$.deepEqual(all('div.box.big#main'), [div])
    $$.deepEqual(all('.box.x'), [])
  })

  $$.test('attribute selectors', () => {
    $$.deepEqual(all('[lang]'), [p1])
    $$.deepEqual(all('[LANG=en]'), [p1])
    $$.deepEqual(all('[ title = "Hello World" ]'), [p1])
    $$.deepEqual(all("p[title='Hello World']"), [p1])
    $$.deepEqual(all('[title="hello world"]'), [])
  })

  $$.test('selector lists', () => {
    $$.deepEqual(all(' span , .x '), [p2, span])
  })

  $$.test('combinators and pseudo-classes', () => {
    $$.deepEqual(all('#main > p + .x ~ span'), [span])
    $$.deepEqual(all('body p:first-child'), [p1])
    $$.deepEqual(all('p:nth-child(2n+1 of p, span)'), [p1])
    $$.deepEqual(all(':is(p, span):not([lang])'), [p2, span])
    $$.deepEqual(all('div:has(> .x)'), [div])
    $$.deepEqual(all('[title^=Hello i]'), [p1])
    $$.deepEqual(all(':scope > p', div), [p1, p2])
    $$.deepEqual(all('*|feBlend, |p'), [fe])
    $$.deepEqual(all('#main::before'), [])
  })

  $$.test('invalid selectors', () => {
    for (const sel of ['', ' ', 'p,', ',p', 'p,,a', '#', '.1', '[a=]', 'ns|p', '.x*',
      '[a]p', 'p >', '> p', ':nth-child(+ 2n)', ':has(:has(p))', ':not(::before)',
      '::before p', ':enabled']) {
      $$.throws(() => doc.querySelector(sel), sel)
    }
  })

})
