import { Stats } from 'browserslist'
import { Plugin } from 'postcss'

declare function autoprefixer<T extends string[]>(
  ...args: [...T, autoprefixer.Options]
): Plugin & autoprefixer.ExportedAPI

declare function autoprefixer(
  browsers: string[],
  options?: autoprefixer.Options
): Plugin & autoprefixer.ExportedAPI

declare function autoprefixer(
  options?: autoprefixer.Options
): Plugin & autoprefixer.ExportedAPI

declare namespace autoprefixer {
  type GridValue = 'autoplace' | 'no-autoplace'

  type BrowserslistValue = string | readonly string[]

  interface Options {
    /** environment for `Browserslist` */
    env?: string

    /** should Autoprefixer use Visual Cascade, if CSS is uncompressed */
    cascade?: boolean

    /** should Autoprefixer add prefixes. */
    add?: boolean

    /** should Autoprefixer [remove outdated] prefixes */
    remove?: boolean

    /** should Autoprefixer add prefixes for @supports parameters. */
    supports?: boolean

    /** should Autoprefixer add prefixes for flexbox properties */
    flexbox?: boolean | 'no-2009'

    /** should Autoprefixer add IE 10-11 prefixes for Grid Layout properties */
    grid?: boolean | GridValue

    /** custom usage statistics for > 10% in my stats browsers query */
    stats?: Stats

    /**
     * list of queries for target browsers.
     * Try to not use it.
     * The best practice is to use `.browserslistrc` config or `browserslist` key in `package.json`
     * to share target browsers with Babel, ESLint and Stylelint.
     *
     * Accepts either a single string with comma-separated queries or an array of query strings.
     * When provided, this overrides any Browserslist configuration found in the project.
     *
     * @example
     * ```js
     * autoprefixer({ overrideBrowserslist: ['> 1%', 'last 2 versions'] })
     * autoprefixer({ overrideBrowserslist: '> 1%, last 2 versions' })
     * ```
     */
    overrideBrowserslist?: BrowserslistValue

    /** do not raise error on unknown browser version in `Browserslist` config. */
    ignoreUnknownVersions?: boolean
  }

  interface ExportedAPI {
    /** Autoprefixer data */
    data: {
      browsers: { [browser: string]: object | undefined }
      prefixes: { [prefixName: string]: object | undefined }
    }

    /** Autoprefixer default browsers */
    defaults: string[]

    /** Inspect with default Autoprefixer */
    info(options?: { from?: string }): string

    options: Options

    browsers: BrowserslistValue
  }

  /**
   * Options that can be passed to PostCSS process() method for dynamic browser list updates.
   *
   * @example
   * ```js
   * postcss([autoprefixer]).process(css, {
   *   from: 'input.css',
   *   autoprefixer: {
   *     overrideBrowserslist: ['> 1%', 'last 2 versions']
   *   }
   * })
   * ```
   */
  interface ProcessOptions {
    /** Override browser list for this specific process call */
    overrideBrowserslist?: BrowserslistValue
  }

  /** Autoprefixer data */
  let data: ExportedAPI['data']

  /** Autoprefixer default browsers */
  let defaults: ExportedAPI['defaults']

  /** Inspect with default Autoprefixer */
  let info: ExportedAPI['info']

  /**
   * Clear all internal caches including browserslist parse cache
   * and prefixes cache. Useful when browserslist config files
   * change on disk during development (e.g. hot reload).
   */
  function clearCache(): void

  /**
   * Get cache statistics for monitoring and debugging.
   */
  function getCacheStats(): {
    parse: {
      hits: number
      misses: number
      size: number
    }
    prefixes: number
  }

  let postcss: true
}

declare module 'postcss' {
  interface ProcessOptions {
    /**
     * Autoprefixer-specific options for dynamic browser list updates.
     * Allows overriding the browser list on a per-process basis,
     * useful for hot-reloading scenarios.
     */
    autoprefixer?: autoprefixer.ProcessOptions
  }
}

declare global {
  namespace NodeJS {
    interface ProcessEnv {
      AUTOPREFIXER_GRID?: autoprefixer.GridValue
    }
  }
}

export = autoprefixer
