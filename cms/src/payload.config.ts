// storage-adapter-import-placeholder
import { mongooseAdapter } from '@payloadcms/db-mongodb'
import { payloadCloudPlugin } from '@payloadcms/payload-cloud'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'
import { seoPlugin } from '@payloadcms/plugin-seo'

import { Users } from './collections/Users/config'
import { Media } from './collections/Media/config'
import { AirTicketsPage } from './collections/AirTickets/config'
import { DirectionSlides } from './collections/DirectionSlides/config'
import { DirectionCategories } from './collections/DirectionCategories/config'
import { Countries } from './collections/Countries/config'
import { Cities } from './collections/Cities/config'
import { Airlines } from './collections/Airlines/config'
import { Airports } from './collections/Airports/config'
import { AirRoutes } from './collections/AirRoutes/config'
import { BlogCategories } from './collections/Blog/Categories/config'
import { BlogArticles } from './collections/Blog/Articles/config'
import { PrivacyPolicy } from './collections/PrivacyPolicy/config'
import { TermsOfUse } from './collections/TermsOfUse/config'
import { FlightNavigation } from './collections/FlightNavigation/config'
import { TravelpayoutsCache } from './collections/TravelpayoutsCache/config'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  localization: {
    locales: [
      {
        label: 'Русский',
        code: 'ru',
      },
      {
        label: 'English',
        code: 'en',
      },
    ],
    defaultLocale: 'ru',
    fallback: true,
  },
  collections: [Users, Media, DirectionCategories, DirectionSlides, BlogCategories, BlogArticles, Cities, Countries, Airports, Airlines, TravelpayoutsCache],
  globals: [
    AirTicketsPage,
    PrivacyPolicy,
    TermsOfUse,
    FlightNavigation,
    AirRoutes,
  ],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: mongooseAdapter({
    url: process.env.DATABASE_URI || '',
  }),
  sharp,
  plugins: [
    payloadCloudPlugin(),
    // storage-adapter-placeholder
    seoPlugin({
      collections: ['blog-articles', 'air-routes', 'countries', 'cities', 'airlines', 'airports'],
      globals: ['air-tickets', 'privacy-policy', 'terms-of-use'],
      uploadsCollection: 'media',
      generateTitle: ({ doc }) => `hitickets.ru — ${doc.title}`,
      generateDescription: ({ doc }) => doc.excerpt,
      tabbedUI: true,
    }),
  ],
})
