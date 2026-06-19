let { agents } = require('caniuse-lite/dist/unpacker/agents')
let { join } = require('path')
let { test } = require('uvu')
let { equal, is } = require('uvu/assert')

let Browsers = require('../lib/browsers')

test('returns prefixes by default data', () => {
  equal(Browsers.prefixes(), ['-webkit-', '-moz-', '-ms-', '-o-'])
})

test('finds possible prefix', () => {
  is(Browsers.withPrefix('1 -o-calc(1)'), true)
  is(Browsers.withPrefix('1 calc(1)'), false)
})

test('allows to select no browsers', () => {
  let browsers = new Browsers(agents, [])
  equal(browsers.selected.length, 0)
})

test('selects by older version', () => {
  let browsers = new Browsers(agents, ['ie < 7'])
  equal(browsers.selected, ['ie 6', 'ie 5.5'])
})

test('combines requirements', () => {
  let browsers = new Browsers(agents, ['ie 10', 'ie < 6'])
  equal(browsers.selected, ['ie 10', 'ie 5.5'])
})

test('has aliases', () => {
  equal(new Browsers(agents, ['fx 10']).selected, ['firefox 10'])
  equal(new Browsers(agents, ['ff 10']).selected, ['firefox 10'])
})

test('ignores case', () => {
  equal(new Browsers(agents, ['Firefox 10']).selected, ['firefox 10'])
})

test('uses browserslist config', () => {
  let from = join(__dirname, 'cases/config/test.css')
  equal(new Browsers(agents, undefined, { from }).selected, ['ie 10'])
})

test('returns browser prefix', () => {
  let browsers = new Browsers(agents, ['chrome 30'])
  equal(browsers.prefix('chrome 30'), '-webkit-')
})

test('returns right prefix for Operas', () => {
  let browsers = new Browsers(agents, ['last 1 opera version'])
  equal(browsers.prefix('opera 12'), '-o-')
  equal(browsers.prefix(browsers.selected[0]), '-webkit-')
  equal(browsers.prefix('op_mob 12'), '-o-')
  equal(browsers.prefix(browsers.selected[0]), '-webkit-')
})

test('return true for selected browsers', () => {
  let browsers = new Browsers(agents, ['chrome 30', 'chrome 31'])
  is(browsers.isSelected('chrome 30'), true)
  is(browsers.isSelected('ie 6'), false)
})

test('normalizes comma-separated string requirements', () => {
  let browsers = new Browsers(agents, 'chrome 30, firefox 25')
  equal(browsers.requirements, ['chrome 30', 'firefox 25'])
})

test('trims spaces in string requirements', () => {
  let browsers = new Browsers(agents, ' chrome 30 , firefox 25 ')
  equal(browsers.requirements, ['chrome 30', 'firefox 25'])
})

test('trims spaces in array requirements', () => {
  let browsers = new Browsers(agents, [' chrome 30 ', '  firefox 25'])
  equal(browsers.requirements, ['chrome 30', 'firefox 25'])
})

test('filters empty values from array requirements', () => {
  let browsers = new Browsers(agents, ['chrome 30', '', null, undefined, '  '])
  equal(browsers.requirements, ['chrome 30'])
  equal(browsers.selected, ['chrome 30'])
})

test('filters empty entries from string requirements', () => {
  let browsers = new Browsers(agents, 'chrome 30, , firefox 25,  ,')
  equal(browsers.requirements, ['chrome 30', 'firefox 25'])
})

test('hasCustomRequirements returns true for custom requirements', () => {
  let browsers1 = new Browsers(agents, ['chrome 30'])
  is(browsers1.hasCustomRequirements(), true)

  let browsers2 = new Browsers(agents, 'chrome 30')
  is(browsers2.hasCustomRequirements(), true)
})

test('hasCustomRequirements returns false for no requirements', () => {
  let from = join(__dirname, 'cases/config/test.css')
  let browsers1 = new Browsers(agents, undefined, { from })
  is(browsers1.hasCustomRequirements(), false)

  let browsers2 = new Browsers(agents, [], { from })
  is(browsers2.hasCustomRequirements(), false)
})

test('stores original requirements after normalization', () => {
  let browsers = new Browsers(agents, [' Chrome 30 ', 'Firefox 25'])
  equal(browsers.requirements, ['Chrome 30', 'Firefox 25'])
  equal(browsers.selected, ['chrome 30', 'firefox 25'])
})

test('caches parse results for identical configs', () => {
  Browsers.clearCache()
  let stats1 = Browsers.getCacheStats()
  equal(stats1.hits, 0)
  equal(stats1.misses, 0)

  new Browsers(agents, ['chrome 30', 'firefox 25'])
  let stats2 = Browsers.getCacheStats()
  equal(stats2.misses, 1)
  equal(stats2.hits, 0)

  new Browsers(agents, ['chrome 30', 'firefox 25'])
  let stats3 = Browsers.getCacheStats()
  equal(stats3.misses, 1)
  equal(stats3.hits, 1)

  new Browsers(agents, ['chrome 30', 'firefox 25'])
  let stats4 = Browsers.getCacheStats()
  equal(stats4.misses, 1)
  equal(stats4.hits, 2)
  equal(stats4.size, 1)
})

test('re-parses when requirements change', () => {
  Browsers.clearCache()

  new Browsers(agents, ['chrome 30'])
  let stats1 = Browsers.getCacheStats()
  equal(stats1.misses, 1)
  equal(stats1.size, 1)

  new Browsers(agents, ['firefox 25'])
  let stats2 = Browsers.getCacheStats()
  equal(stats2.misses, 2)
  equal(stats2.hits, 0)
  equal(stats2.size, 2)
})

test('re-parses when path option changes', () => {
  Browsers.clearCache()

  new Browsers(agents, undefined, { from: '/path/a' })
  let stats1 = Browsers.getCacheStats()
  equal(stats1.misses, 1)

  new Browsers(agents, undefined, { from: '/path/a' })
  let stats2 = Browsers.getCacheStats()
  equal(stats2.hits, 1)
  equal(stats2.misses, 1)

  new Browsers(agents, undefined, { from: '/path/b' })
  let stats3 = Browsers.getCacheStats()
  equal(stats3.hits, 1)
  equal(stats3.misses, 2)
})

test('re-parses when browserslist options change', () => {
  Browsers.clearCache()

  new Browsers(agents, ['chrome 100'], {}, { ignoreUnknownVersions: false })
  let stats1 = Browsers.getCacheStats()
  equal(stats1.misses, 1)

  new Browsers(agents, ['chrome 100'], {}, { ignoreUnknownVersions: false })
  let stats2 = Browsers.getCacheStats()
  equal(stats2.hits, 1)

  new Browsers(agents, ['chrome 100'], {}, { ignoreUnknownVersions: true })
  let stats3 = Browsers.getCacheStats()
  equal(stats3.hits, 1)
  equal(stats3.misses, 2)
})

test('clearCache resets all cache data', () => {
  Browsers.clearCache()

  new Browsers(agents, ['chrome 30'])
  new Browsers(agents, ['chrome 30'])
  new Browsers(agents, ['firefox 25'])

  let statsBefore = Browsers.getCacheStats()
  equal(statsBefore.size, 2)
  equal(statsBefore.hits, 1)
  equal(statsBefore.misses, 2)

  Browsers.clearCache()
  let statsAfter = Browsers.getCacheStats()
  equal(statsAfter.size, 0)
  equal(statsAfter.hits, 0)
  equal(statsAfter.misses, 0)
})

test('cached results are identical to fresh parse results', () => {
  Browsers.clearCache()

  let b1 = new Browsers(agents, ['chrome 30', 'firefox 25', 'IE 10'])
  let b2 = new Browsers(agents, ['chrome 30', 'firefox 25', 'IE 10'])

  equal(b1.selected, b2.selected)
  equal(b1.selected.includes('ie 10'), true)
  equal(b1.selected.includes('chrome 30'), true)
  equal(b1.selected.includes('firefox 25'), true)
  equal(b1.selected.length, 3)
})

test.run()
