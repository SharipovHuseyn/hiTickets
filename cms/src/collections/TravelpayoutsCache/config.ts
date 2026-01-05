// cms/src/collections/TravelpayoutsCache/config.ts

import type { CollectionConfig } from 'payload';

export const TravelpayoutsCache: CollectionConfig = {
  slug: 'travelpayouts-cache',
  admin: {
    useAsTitle: 'key',
    defaultColumns: ['key', 'provider', 'expiresAt', 'updatedAt'],
    hidden: true, // Скрыть из главного меню
  },
  access: {
    read: () => true,
    create: () => true,
    update: () => true,
    delete: () => true,
  },
  fields: [
    {
      name: 'key',
      type: 'text',
      required: true,
      unique: true,
      index: true,
    },
    {
      name: 'provider',
      type: 'text',
      required: true,
      index: true,
    },
    {
      name: 'data',
      type: 'json',
      required: true,
    },
    {
      name: 'expiresAt',
      type: 'date',
      required: true,
      index: true,
    },
  ],
  timestamps: true,
};

export default TravelpayoutsCache;
