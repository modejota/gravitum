import { globSync } from 'node:fs'
import path from 'node:path'

import { describe, expect, it } from 'vitest'

const WEB_ROOT = path.resolve(import.meta.dirname, '..')

const HEAVY_RASTERS = '{public,src}/**/*.{png,jpg,jpeg,gif,bmp,tif,tiff,ico}'

describe('static assets', () => {
  it('GIVEN the web app, WHEN listing its images, THEN raster images are only AVIF or WebP', () => {
    expect(globSync(HEAVY_RASTERS, { cwd: WEB_ROOT })).toEqual([])
  })
})
