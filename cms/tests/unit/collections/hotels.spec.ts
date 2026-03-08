// cms/tests/unit/collections/hotels.spec.ts
import { describe, it, expect } from 'vitest'
import { Hotels } from '@/collections/Hotels/config'
import type { NumberField, TextField, CheckboxField, JSONField, GroupField } from 'payload'

// Helper: find a named field in a flat fields array
function findField(fields: any[], name: string) {
  return fields.find((f) => 'name' in f && f.name === name)
}

// Helper: find a named subfield inside a group field
function findSubField(groupField: any, name: string) {
  return groupField?.fields?.find((f: any) => 'name' in f && f.name === name)
}

describe('Hotels collection schema (DATA-01)', () => {
  it('slug is "hotels"', () => {
    expect(Hotels.slug).toBe('hotels')
  })

  it('admin.group is "Отели"', () => {
    expect(Hotels.admin?.group).toBe('Отели')
  })

  describe('access control — read-only', () => {
    it('create returns false', () => {
      expect(Hotels.access?.create?.({} as any)).toBe(false)
    })
    it('update returns false', () => {
      expect(Hotels.access?.update?.({} as any)).toBe(false)
    })
    it('delete returns false', () => {
      expect(Hotels.access?.delete?.({} as any)).toBe(false)
    })
  })

  describe('fields', () => {
    const fields = Hotels.fields as any[]

    it('etgHotelId: number, unique, indexed', () => {
      const f = findField(fields, 'etgHotelId')
      expect(f?.type).toBe('number')
      expect(f?.unique).toBe(true)
      expect(f?.index).toBe(true)
    })

    it('name: text, localized', () => {
      const f = findField(fields, 'name')
      expect(f?.type).toBe('text')
      expect(f?.localized).toBe(true)
    })

    it('starRating: number', () => {
      expect(findField(fields, 'starRating')?.type).toBe('number')
    })

    it('regionId: number, indexed', () => {
      const f = findField(fields, 'regionId')
      expect(f?.type).toBe('number')
      expect(f?.index).toBe(true)
    })

    it('countryCode: text, indexed', () => {
      const f = findField(fields, 'countryCode')
      expect(f?.type).toBe('text')
      expect(f?.index).toBe(true)
    })

    it('coordinates: group with lat and lng number subfields', () => {
      const f = findField(fields, 'coordinates')
      expect(f?.type).toBe('group')
      expect(findSubField(f, 'lat')?.type).toBe('number')
      expect(findSubField(f, 'lng')?.type).toBe('number')
    })

    it('photos: json, NOT localized', () => {
      const f = findField(fields, 'photos')
      expect(f?.type).toBe('json')
      expect(f?.localized).toBeFalsy()
    })

    it('amenities: json, localized', () => {
      const f = findField(fields, 'amenities')
      expect(f?.type).toBe('json')
      expect(f?.localized).toBe(true)
    })

    it('description: json, localized', () => {
      const f = findField(fields, 'description')
      expect(f?.type).toBe('json')
      expect(f?.localized).toBe(true)
    })

    it('isClosed: checkbox, defaultValue false, indexed', () => {
      const f = findField(fields, 'isClosed')
      expect(f?.type).toBe('checkbox')
      expect(f?.defaultValue).toBe(false)
      expect(f?.index).toBe(true)
    })
  })
})
