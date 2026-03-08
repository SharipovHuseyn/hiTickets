// cms/tests/unit/collections/cities.spec.ts
import { describe, it, expect } from 'vitest'
import { Cities } from '@/collections/Cities/config'
import type { CollapsibleField, NumberField } from 'payload'

describe('Cities collection — ETG schema (REGION-01)', () => {
  const etgCollapsible = Cities.fields.find(
    (f): f is CollapsibleField => 'type' in f && f.type === 'collapsible',
  )
  const etgRegionId = etgCollapsible?.fields.find(
    (f): f is NumberField => 'name' in f && (f as any).name === 'etgRegionId',
  )

  it('has a collapsible ETG section', () => {
    expect(etgCollapsible).toBeDefined()
  })

  it('collapsible is initCollapsed by default', () => {
    expect(etgCollapsible?.admin?.initCollapsed).toBe(true)
  })

  it('etgRegionId is a number field inside ETG collapsible', () => {
    expect(etgRegionId?.type).toBe('number')
  })

  it('etgRegionId has index: true', () => {
    expect((etgRegionId as any)?.index).toBe(true)
  })
})
