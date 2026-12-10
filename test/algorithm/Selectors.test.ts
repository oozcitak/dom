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

  $$.test('invalid selectors', () => {
    for (const sel of ['', ' ', 'p,', ',p', 'p,,a', '#', '.1', '[a', '[a=]', 'p.x div',
      'p > a', 'p:first-child', '::before', 'ns|p', '[a^=b]', '.x*', '[a]p']) {
      $$.throws(() => doc.querySelector(sel), sel)
    }
  })

})
