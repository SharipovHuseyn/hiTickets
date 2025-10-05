// storage-adapter-import-placeholder
import { mongooseAdapter } from '@payloadcms/db-mongodb'
import { payloadCloudPlugin } from '@payloadcms/payload-cloud'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'
import { seoPlugin } from '@payloadcms/plugin-seo'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { AirTicketsPage } from './collections/AirTickets'
import { DirectionSlides } from './collections/DirectionSlides'
import { DirectionCategories } from './collections/DirectionCategories'
import { Countries } from './collections/Countries'
import { Cities } from './collections/Cities'
import { Airlines } from './collections/Airlines/config'
import { Airports } from './collections/Airports'
import { AirRoutes } from './collections/AirRoutes'
import { BlogCategories } from './collections/BlogCategories'
import { BlogArticles } from './collections/BlogArticles'
import { PrivacyPolicy } from './collections/PrivacyPolicy'
import { TermsOfUse } from './collections/TermsOfUse'
import { FlightNavigation } from './collections/FlightNavigation'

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
  collections: [Users, Media, DirectionCategories, DirectionSlides, BlogCategories, BlogArticles],
  globals: [
    AirTicketsPage,
    PrivacyPolicy,
    TermsOfUse,
    FlightNavigation,
    AirRoutes,
    Countries,
    Cities,
    Airlines,
    Airports,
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
      collections: ['airlines', 'blog-articles', 'AirTickets', 'Countries', 'Cities'],
      uploadsCollection: 'media',
      generateTitle: ({ doc }) => `Website.com — ${doc.title}`,
      generateDescription: ({ doc }) => doc.excerpt,
    }),
  ],
})
