// cms/tests/unit/collections/countries.spec.ts
import { describe, it, expect } from 'vitest'
import { Countries } from '@/collections/Countries/config'
import type { CollapsibleField, NumberField } from 'payload'

describe('Countries collection — ETG schema (REGION-02)', () => {
  const etgCollapsible = Countries.fields.find(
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

  it('does not define a hotels group anymore', () => {
    const hotelsGroup = Countries.fields.find((f): boolean => 'name' in f && (f as any).name === 'hotels')
    expect(hotelsGroup).toBeUndefined()
  })
})
