let browserslist = require('browserslist')
let { agents } = require('caniuse-lite/dist/unpacker/agents')

let utils = require('./utils')

function normalizeRequirements(requirements) {
  if (typeof requirements === 'string') {
    return requirements
      .split(',')
      .map(i => i.trim())
      .filter(Boolean)
  }
  if (Array.isArray(requirements)) {
    return requirements
      .map(i => (typeof i === 'string' ? i.trim() : i))
      .filter(i => i !== '' && i !== null && i !== undefined)
  }
  return requirements
}

let parseCache = new Map()

let cacheStats = {
  hits: 0,
  misses: 0
}

function generateCacheKey(requirements, options, browserslistOpts) {
  let reqsKey = Array.isArray(requirements)
    ? requirements.join(',')
    : String(requirements || '')
  let optsKey = JSON.stringify(browserslistOpts || {})
  let pathKey = options && options.from ? String(options.from) : ''
  return reqsKey + '|' + optsKey + '|' + pathKey
}

function clearCache() {
  parseCache.clear()
  cacheStats.hits = 0
  cacheStats.misses = 0
}

function getCacheStats() {
  return {
    hits: cacheStats.hits,
    misses: cacheStats.misses,
    size: parseCache.size
  }
}

class Browsers {
  constructor(data, requirements, options, browserslistOpts) {
    this.data = data
    this.options = options || {}
    this.browserslistOpts = browserslistOpts || {}
    this.requirements = normalizeRequirements(requirements)
    this.selected = this.parseWithCache(this.requirements)
  }

  /**
   * Return all prefixes for default browser data
   */
  static prefixes() {
    if (this.prefixesCache) {
      return this.prefixesCache
    }

    this.prefixesCache = []
    for (let name in agents) {
      this.prefixesCache.push(`-${agents[name].prefix}-`)
    }

    this.prefixesCache = utils
      .uniq(this.prefixesCache)
      .sort((a, b) => b.length - a.length)

    return this.prefixesCache
  }

  /**
   * Check is value contain any possible prefix
   */
  static withPrefix(value) {
    if (!this.prefixesRegexp) {
      this.prefixesRegexp = new RegExp(this.prefixes().join('|'))
    }

    return this.prefixesRegexp.test(value)
  }

  /**
   * Is browser is selected by requirements
   */
  isSelected(browser) {
    return this.selected.includes(browser)
  }

  /**
   * Parse browsers with caching, only re-parse when config changes
   */
  parseWithCache(requirements) {
    let key = generateCacheKey(
      requirements,
      this.options,
      this.browserslistOpts
    )

    if (parseCache.has(key)) {
      cacheStats.hits++
      return parseCache.get(key)
    }

    cacheStats.misses++
    let result = this.parse(requirements)
    parseCache.set(key, result)
    return result
  }

  /**
   * Return browsers selected by requirements
   */
  parse(requirements) {
    let opts = {}
    for (let i in this.browserslistOpts) {
      opts[i] = this.browserslistOpts[i]
    }
    opts.path = this.options.from
    return browserslist(requirements, opts)
  }

  /**
   * Return prefix for selected browser
   */
  prefix(browser) {
    let [name, version] = browser.split(' ')
    let data = this.data[name]

    let prefix = data.prefix_exceptions && data.prefix_exceptions[version]
    if (!prefix) {
      prefix = data.prefix
    }
    return `-${prefix}-`
  }

  /**
   * Check if custom requirements were provided
   */
  hasCustomRequirements() {
    return (
      this.requirements !== undefined &&
      this.requirements !== null &&
      (Array.isArray(this.requirements)
        ? this.requirements.length > 0
        : this.requirements !== '')
    )
  }
}

Browsers.clearCache = clearCache
Browsers.getCacheStats = getCacheStats

module.exports = Browsers
