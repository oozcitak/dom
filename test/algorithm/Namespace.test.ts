import $$ from "../TestHelpers"
import { namespace_validate, namespace_validateAndExtract, namespace_extractQName } from "../../src/algorithm"

$$.suite('Namespace', () => {

  $$.test('validateQName()', () => {
    $$.doesNotThrow(() => namespace_validate('name'))
    $$.doesNotThrow(() => namespace_validate('prefix:name'))
    $$.throws(() => namespace_validate('not_a_qname:'))
    $$.throws(() => namespace_validate(':not_a_qname'))
    $$.throws(() => namespace_validate('not:a:qname'))
    $$.throws(() => namespace_validate('not a name'))
  })

  $$.test('extractNames()', () => {
    $$.doesNotThrow(() => { namespace_validateAndExtract('my ns', 'prefix:name', 'element') })
    $$.doesNotThrow(() => { namespace_validateAndExtract('http://www.w3.org/XML/1998/namespace', 'xml:name', 'element') })
    $$.doesNotThrow(() => { namespace_validateAndExtract('http://www.w3.org/2000/xmlns/', 'xmlns:name', 'attribute') })
    $$.doesNotThrow(() => { namespace_validateAndExtract('http://www.w3.org/2000/xmlns/', 'xmlns', 'attribute') })

    $$.throws(() => { namespace_validateAndExtract(null, 'prefix:name', 'element') })
    $$.throws(() => { namespace_validateAndExtract('some ns', 'xml:name', 'element') })
    $$.throws(() => { namespace_validateAndExtract('some ns', 'xmlns:name', 'attribute') })
    $$.throws(() => { namespace_validateAndExtract('some ns', 'xmlns', 'attribute') })
    $$.throws(() => { namespace_validateAndExtract('http://www.w3.org/2000/xmlns/', 'some:name', 'attribute') })
    $$.throws(() => { namespace_validateAndExtract('http://www.w3.org/2000/xmlns/', 'somename', 'attribute') })
  })

  $$.test('cached name validation', () => {
    // a cached name still gets the namespace checks
    $$.deepEqual(namespace_validateAndExtract('ns', 'p:cached', 'element'), ['ns', 'p', 'cached'])
    $$.throws(() => namespace_validateAndExtract(null, 'p:cached', 'element'))
    // element and attribute names are validated separately
    $$.deepEqual(namespace_validateAndExtract(null, 'a=b', 'element'), [null, null, 'a=b'])
    $$.throws(() => namespace_validateAndExtract(null, 'a=b', 'attribute'))
    // invalid names are not cached
    $$.throws(() => namespace_extractQName('not a name'))
    $$.throws(() => namespace_extractQName('not a name'))
    // callers get their own tuple
    const tuple = namespace_extractQName('p:name')
    tuple[1] = 'changed'
    $$.deepEqual(namespace_extractQName('p:name'), ['p', 'name'])
    // filling the cache past its limit
    for (let i = 0; i < 1100; i++) {
      $$.deepEqual(namespace_extractQName('n' + i), [null, 'n' + i])
      $$.deepEqual(namespace_validateAndExtract(null, 'n' + i, 'element'), [null, null, 'n' + i])
    }
  })

})
