import $$ from "../TestHelpers"
import { TokenType } from "../../src/parser/interfaces"

$$.suite('XMLStringLexer', () => {

  $$.test('constructor', () => {
    const lexer = new $$.XMLStringLexer('', {}) as any
    $$.deepEqual(lexer._options.skipWhitespaceOnlyText, false)
  })

  $$.test('basic', () => {
    const xmlStr = $$.t`
      <?xml version="1.0"?>
      <!DOCTYPE root>
      <root>
        <node att="val"/>
        <!-- same node below -->
        <node att="val" att2='val2'/>
        <?kidding itwas="different"?>
        <?forreal?>
        <![CDATA[here be dragons]]>
        <text>alien's pinky toe</text>
      </root>
      `
    const tokens = [
      { type: TokenType.Declaration, version: '1.0', encoding: '', standalone: '' },
      { type: TokenType.Text, data: '\n' }, // lexer preserves whitespace
      { type: TokenType.DocType, name: 'root', pubId: '', sysId: '' },
      { type: TokenType.Text, data: '\n' },
      { type: TokenType.Element, name: 'root', attributes: [], selfClosing: false },
      { type: TokenType.Text, data: '\n  ' },
      { type: TokenType.Element, name: 'node', attributes: [['att', 'val']], selfClosing: true },
      { type: TokenType.Text, data: '\n  ' },
      { type: TokenType.Comment, data: ' same node below ' },
      { type: TokenType.Text, data: '\n  ' },
      { type: TokenType.Element, name: 'node', attributes: [['att', 'val'], ['att2', 'val2']], selfClosing: true },
      { type: TokenType.Text, data: '\n  ' },
      { type: TokenType.PI, target: 'kidding', data: 'itwas="different"' },
      { type: TokenType.Text, data: '\n  ' },
      { type: TokenType.PI, target: 'forreal', data: '' },
      { type: TokenType.Text, data: '\n  ' },
      { type: TokenType.CDATA, data: 'here be dragons' },
      { type: TokenType.Text, data: '\n  ' },
      { type: TokenType.Element, name: 'text', attributes: [], selfClosing: false },
      { type: TokenType.Text, data: 'alien\'s pinky toe' },
      { type: TokenType.ClosingTag, name: 'text' },
      { type: TokenType.Text, data: '\n' },
      { type: TokenType.ClosingTag, name: 'root' }
    ]

    const lexerTokens = [...new $$.XMLStringLexer(xmlStr)]
    $$.deepEqual(lexerTokens, tokens)
  })

  $$.test('with insignificant whitespace', () => {
    const xmlStr = $$.t`
      <?xml version = "1.0" ?>
      <!DOCTYPE root >
      <root >
        <node />
        <node  att = "val" />
        <!-- same node below -->
        <node att= "val"   att2 = 'val2' />
        <?kidding itwas="different"?>
        <![CDATA[here be dragons]]>
        <text>alien's pinky toe</text>
      </root>
      `
    const tokens = [
      { type: TokenType.Declaration, version: '1.0', encoding: '', standalone: '' },
      { type: TokenType.Text, data: '\n' }, // lexer preserves whitespace
      { type: TokenType.DocType, name: 'root', pubId: '', sysId: '' },
      { type: TokenType.Text, data: '\n' },
      { type: TokenType.Element, name: 'root', attributes: [], selfClosing: false },
      { type: TokenType.Text, data: '\n  ' },
      { type: TokenType.Element, name: 'node', attributes: [], selfClosing: true },
      { type: TokenType.Text, data: '\n  ' },
      { type: TokenType.Element, name: 'node', attributes: [['att', 'val']], selfClosing: true },
      { type: TokenType.Text, data: '\n  ' },
      { type: TokenType.Comment, data: ' same node below ' },
      { type: TokenType.Text, data: '\n  ' },
      { type: TokenType.Element, name: 'node', attributes: [['att', 'val'], ['att2', 'val2']], selfClosing: true },
      { type: TokenType.Text, data: '\n  ' },
      { type: TokenType.PI, target: 'kidding', data: 'itwas="different"' },
      { type: TokenType.Text, data: '\n  ' },
      { type: TokenType.CDATA, data: 'here be dragons' },
      { type: TokenType.Text, data: '\n  ' },
      { type: TokenType.Element, name: 'text', attributes: [], selfClosing: false },
      { type: TokenType.Text, data: 'alien\'s pinky toe' },
      { type: TokenType.ClosingTag, name: 'text' },
      { type: TokenType.Text, data: '\n' },
      { type: TokenType.ClosingTag, name: 'root' }
    ]

    const lexerTokens = [...new $$.XMLStringLexer(xmlStr)]
    $$.deepEqual(lexerTokens, tokens)
  })

  $$.test('public DTD', () => {
    const xmlStr = $$.t`
      <?xml version="1.0" encoding="UTF-8" standalone="yes"?>
      <!DOCTYPE root PUBLIC "-//W3C//DTD HTML 4.01//EN" "http://www.w3.org/TR/html4/strict.dtd">
      <root/>
      `
    const tokens = [
      { type: TokenType.Declaration, version: '1.0', encoding: 'UTF-8', standalone: 'yes' },
      { type: TokenType.Text, data: '\n' }, // lexer preserves whitespace
      { type: TokenType.DocType, name: 'root', pubId: '-//W3C//DTD HTML 4.01//EN', sysId: 'http://www.w3.org/TR/html4/strict.dtd' },
      { type: TokenType.Text, data: '\n' },
      { type: TokenType.Element, name: 'root', attributes: [], selfClosing: true }
    ]

    const lexerTokens = [...new $$.XMLStringLexer(xmlStr)]
    $$.deepEqual(lexerTokens, tokens)
  })

  $$.test('system DTD', () => {
    const xmlStr = $$.t`
      <?xml version="1.0" encoding="UTF-8" standalone="yes"?>
      <!DOCTYPE root SYSTEM "http://www.w3.org/Math/DTD/mathml1/mathml.dtd">
      <root/>
      `
    const tokens = [
      { type: TokenType.Declaration, version: '1.0', encoding: 'UTF-8', standalone: 'yes' },
      { type: TokenType.Text, data: '\n' }, // lexer preserves whitespace
      { type: TokenType.DocType, name: 'root', pubId: '', sysId: 'http://www.w3.org/Math/DTD/mathml1/mathml.dtd' },
      { type: TokenType.Text, data: '\n' },
      { type: TokenType.Element, name: 'root', attributes: [], selfClosing: true }
    ]

    const lexerTokens = [...new $$.XMLStringLexer(xmlStr)]
    $$.deepEqual(lexerTokens, tokens)
  })

  $$.test('DTD with internal subset', () => {
    const xmlStr = $$.t`
      <?xml version="1.0" encoding="UTF-8" standalone="yes"?>
      <!DOCTYPE root[ <!ELEMENT root (#PCDATA)> ]>
      <root/>
      `
    const tokens = [
      { type: TokenType.Declaration, version: '1.0', encoding: 'UTF-8', standalone: 'yes' },
      { type: TokenType.Text, data: '\n' }, // lexer preserves whitespace
      { type: TokenType.DocType, name: 'root', pubId: '', sysId: '', internalSubset: ' <!ELEMENT root (#PCDATA)> ' },
      { type: TokenType.Text, data: '\n' },
      { type: TokenType.Element, name: 'root', attributes: [], selfClosing: true }
    ]

    const lexerTokens = [...new $$.XMLStringLexer(xmlStr)]
    $$.deepEqual(lexerTokens, tokens)
  })

  $$.test('DTD with brackets inside internal subset', () => {
    for (const internalSubset of [
      '<!ENTITY e "]><e>">',
      "<!ENTITY e ']><e>'>",
      `<!ENTITY e "'"><!ENTITY f "]">`,
      '<!ATTLIST r a CDATA "]">',
      '<!-- ]><e> -->',
      `<!-- it's --><!ENTITY e "]">`,
      '<?pi ]><e> ?>',
      `<?pi " ?><!ENTITY e "<!-- ]">`,
      ''
    ]) {
      $$.deepEqual([...new $$.XMLStringLexer(`<!DOCTYPE r [${internalSubset}]><r/>`)], [
        { type: TokenType.DocType, name: 'r', pubId: '', sysId: '', internalSubset },
        { type: TokenType.Element, name: 'r', attributes: [], selfClosing: true }
      ])
    }
  })

  $$.test('unclosed constructs inside internal subset', () => {
    for (const internalSubset of ['<!ENTITY e "]>', "<!ENTITY e ']>", '<!-- ]>', '<?pi ]>']) {
      $$.throws(() => [...new $$.XMLStringLexer(`<!DOCTYPE r [${internalSubset}<r/>`)])
    }
  })

  $$.test('whitespace before tag name', () => {
    $$.throws(() => [...new $$.XMLStringLexer('< root/>')])
    $$.throws(() => [...new $$.XMLStringLexer('<root></ root>')])
  })

  $$.test('invalid DTD', () => {
    const xmlStr = $$.t`
      <!DOCK_TYPE root >
      <root/>
      `
    const lexer = new $$.XMLStringLexer(xmlStr)
    $$.throws(() => lexer.nextToken())
  })

  $$.test('missing DTD closing bracket', () => {
    const xmlStr = $$.t`
      <!DOCTYPE root[ <!ELEMENT root (#PCDATA)>>
      <root/>
      `
    const lexer = new $$.XMLStringLexer(xmlStr)
    $$.throws(() => lexer.nextToken())
  })

  $$.test('declaration attribute without quote', () => {
    const xmlStr = $$.t`
      <?xml version=1.0?>
      <root/>
      `
    const lexer = new $$.XMLStringLexer(xmlStr)
    $$.throws(() => lexer.nextToken())
  })

  $$.test('declaration attribute without equals', () => {
    const xmlStr = $$.t`
      <?xml version 1.0?>
      <root/>
      `
    const lexer = new $$.XMLStringLexer(xmlStr)
    $$.throws(() => lexer.nextToken())
  })

  $$.test('unknown declaration attribute', () => {
    const xmlStr = $$.t`
      <?xml venison='1.0'?>
      <root/>
      `
    const lexer = new $$.XMLStringLexer(xmlStr)
    $$.throws(() => lexer.nextToken())
  })

  $$.test('incomplete declaration', () => {
    const xmlStr = $$.t`
      <?xml version='1.0'
      `
    const lexer = new $$.XMLStringLexer(xmlStr)
    $$.throws(() => lexer.nextToken())
  })

  $$.test('doctype pubId without quote', () => {
    const xmlStr = $$.t`
      <!DOCTYPE root PUBLIC pubId>
      `
    const lexer = new $$.XMLStringLexer(xmlStr)
    $$.throws(() => lexer.nextToken())
  })

  $$.test('doctype sysId without quote', () => {
    const xmlStr = $$.t`
      <!DOCTYPE root PUBLIC 'pubId' sysId>
      `
    const lexer = new $$.XMLStringLexer(xmlStr)
    $$.throws(() => lexer.nextToken())
  })

  $$.test('doctype sysId without quote', () => {
    const xmlStr = $$.t`
      <!DOCTYPE root SYSTEM sysId>
      `
    const lexer = new $$.XMLStringLexer(xmlStr)
    $$.throws(() => lexer.nextToken())
  })

  $$.test('incomplete doctype', () => {
    const xmlStr = $$.t`
      <!DOCTYPE root
      `
    const lexer = new $$.XMLStringLexer(xmlStr)
    $$.throws(() => lexer.nextToken())
  })

  $$.test('incomplete processing instruction', () => {
    const xmlStr = $$.t`
      <?target"
      `
    const lexer = new $$.XMLStringLexer(xmlStr)
    $$.throws(() => lexer.nextToken())
  })

  $$.test('incomplete processing instruction', () => {
    const xmlStr = $$.t`
      <?target name="content"
      `
    const lexer = new $$.XMLStringLexer(xmlStr)
    $$.throws(() => lexer.nextToken())
  })

  $$.test('incomplete comment', () => {
    const xmlStr = $$.t`
      <!-- comment
      `
    const lexer = new $$.XMLStringLexer(xmlStr)
    $$.throws(() => lexer.nextToken())
  })

  $$.test('incomplete CDATA', () => {
    const xmlStr = $$.t`
      <![CDATA[here
      `
    const lexer = new $$.XMLStringLexer(xmlStr)
    $$.throws(() => lexer.nextToken())
  })

  $$.test('element attribute without quote', () => {
    const xmlStr = $$.t`
      <root att=val/>
      `
    const lexer = new $$.XMLStringLexer(xmlStr)
    $$.throws(() => lexer.nextToken())
  })

  $$.test('element attribute without equals sign', () => {
    const xmlStr = $$.t`
      <root att val/>
      `
    const lexer = new $$.XMLStringLexer(xmlStr)
    $$.throws(() => lexer.nextToken())
  })

  $$.test('element attribute without end quote', () => {
    const xmlStr = $$.t`
      <root att="val/>
      `
    const lexer = new $$.XMLStringLexer(xmlStr)
    $$.throws(() => lexer.nextToken())
  })

  $$.test('incomplete element', () => {
    const xmlStr = $$.t`
      <root
      `
    const lexer = new $$.XMLStringLexer(xmlStr)
    $$.throws(() => lexer.nextToken())
  })

  $$.test('incomplete closing element tag', () => {
    const xmlStr = $$.t`
      <root>hello</root
      `
    const lexer = new $$.XMLStringLexer(xmlStr)
    lexer.nextToken() // <root>
    lexer.nextToken() // hello
    $$.throws(() => lexer.nextToken())
  })

  $$.test('seek() beyond str', () => {
    const lexer = new $$.XMLStringLexer('a') as any
    lexer.seek(-10)
    $$.deepEqual(lexer._index, 0)
    lexer.seek(10)
    $$.deepEqual(lexer._index, 1)
  })

  $$.test('take()', () => {
    const lexer = new $$.XMLStringLexer('abc') as any
    $$.deepEqual(lexer._index, 0)
    $$.deepEqual(lexer.take(1), 'a')
    $$.deepEqual(lexer._index, 1)
    $$.deepEqual(lexer.take(5), 'bc')
    $$.deepEqual(lexer._index, 3)
  })

  $$.test('normalizes line ends in text, CDATA, comments and PIs', () => {
    const lexer = new $$.XMLStringLexer('<a>p\r\nq\rr\ts&#13;&#10;<![CDATA[x\r\ny\rz]]><!--x\r\ny\rz--><?t x\r\ny\rz?></a>')
    const tokens = Array.from(lexer) as any[]
    $$.deepEqual(tokens[1], { type: TokenType.Text, data: 'p\nq\nr\ts&#13;&#10;' })
    $$.deepEqual(tokens[2], { type: TokenType.CDATA, data: 'x\ny\nz' })
    $$.deepEqual(tokens[3], { type: TokenType.Comment, data: 'x\ny\nz' })
    $$.deepEqual(tokens[4], { type: TokenType.PI, target: 't', data: 'x\ny\nz' })
  })

  $$.test('normalizes whitespace in attribute values', () => {
    for (const q of ['"', "'"]) {
      const lexer = new $$.XMLStringLexer(`<a b=${q}x\ty\nz\r\nw\rv&#9;&#10;&#13;${q}/>`)
      const tokens = Array.from(lexer) as any[]
      $$.deepEqual(tokens[0].attributes, [['b', 'x y z w v&#9;&#10;&#13;']])
    }
  })

})
