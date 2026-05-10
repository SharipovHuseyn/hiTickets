// storage-adapter-import-placeholder
import { mongooseAdapter } from '@payloadcms/db-mongodb'
import { payloadCloudPlugin } from '@payloadcms/payload-cloud'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'
import { seoPlugin } from '@payloadcms/plugin-seo'
import { s3Storage } from '@payloadcms/storage-s3'
import { redisKVAdapter } from '@payloadcms/kv-redis'

import { Users } from './collections/Users/config'
import { Media } from './collections/Media/config'
import { DirectionSlides } from './collections/DirectionSlides/config'
import { DirectionCategories } from './collections/DirectionCategories/config'
import { Countries } from './collections/Countries/config'
import { Cities } from './collections/Cities/config'
import { Airlines } from './collections/Airlines/config'
import { Airports } from './collections/Airports/config'
import { FlightsRoutePages } from './collections/FlightsRoutePages/config'
import { BlogCategories } from './collections/Blog/Categories/config'
import { BlogArticles } from './collections/Blog/Articles/config'
import { PrivacyPolicy } from './collections/PrivacyPolicy/config'
import { TermsOfUse } from './collections/TermsOfUse/config'
import { FlightNavigation } from './collections/FlightNavigation/config'
import { TravelpayoutsCache } from './collections/TravelpayoutsCache/config'
import { SiteGlobals } from './collections/SiteGlobals/config'
import { AirlinesPage } from './collections/AirlinesPage/config'
import { AirportsPage } from './collections/AirportsPage/config'
import { CitiesPage } from './collections/CitiesPage/config'
import { CountriesPage } from './collections/CountriesPage/config'
import { FlightsPage } from './collections/FlightsPage/config'
import { FlightsRoutesPage } from './collections/FlightsRoutesPage/config'
import { FlightsSearchPage } from './collections/FlightsSearchPage/config'
import { FlightsRouteDetailsPage } from './collections/FlightsRouteDetailsPage/config'
import { HotelsPage } from './collections/HotelsPage/config'
import { HotelsSearchPage } from './collections/HotelsSearchPage/config'
import { HotelsHotelDetailsPage } from './collections/HotelsHotelDetailsPage/config'
import { RailwaysPage } from './collections/RailwaysPage/config'
import { RailwaysRoutesPage } from './collections/RailwaysRoutesPage/config'
import { RailwaysRouteDetailsPage } from './collections/RailwaysRouteDetailsPage/config'
import { RailwaysSearchPage } from './collections/RailwaysSearchPage/config'
import { RailwaysStationsPage } from './collections/RailwaysStationsPage/config'
import { RailwaysStationDetailsPage } from './collections/RailwaysStationDetailsPage/config'
import { RailwaysTrainsPage } from './collections/RailwaysTrainsPage/config'
import { RailwaysTrainDetailsPage } from './collections/RailwaysTrainDetailsPage/config'
import { AirlinesFlightsPage } from './collections/AirlinesFlightsPage/config'
import { AirportsFlightsPage } from './collections/AirportsFlightsPage/config'
import { CitiesFlightsPage } from './collections/CitiesFlightsPage/config'
import { CountriesFlightsPage } from './collections/CountriesFlightsPage/config'
import { EtgHotels } from './collections/EtgHotels/config'
import { EtgRegions } from './collections/EtgRegions/config'
import { EtgReviews } from './collections/EtgReviews/config'
import { EtgPoi } from './collections/EtgPoi/config'
import { RoomAmenityIcons } from './collections/RoomAmenityIcons/config'
import { HotelAmenityIcons } from './collections/HotelAmenityIcons/config'
import { HotelMetapolicyIcons } from './collections/HotelMetapolicyIcons/config'
import { syncHotelAmenityIcons } from './integrations/etg/services/hotel-amenity-icons-sync'
import { syncRoomAmenities } from './integrations/etg/services/room-amenities-sync'
import { syncHotelMetapolicyIcons } from './integrations/etg/services/hotel-metapolicy-icons-sync'
import { cacheManager } from './integrations/travelpayouts'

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
  collections: [Users, Media, DirectionCategories, DirectionSlides, BlogCategories, BlogArticles, Cities, Countries, Airports, Airlines, FlightsRoutePages, TravelpayoutsCache, EtgHotels, EtgRegions, EtgReviews, EtgPoi, RoomAmenityIcons, HotelAmenityIcons, HotelMetapolicyIcons],
  globals: [
    SiteGlobals,
    PrivacyPolicy,
    TermsOfUse,
    FlightNavigation,
    AirlinesPage,
    AirportsPage,
    CitiesPage,
    CountriesPage,
    AirlinesFlightsPage,
    AirportsFlightsPage,
    CitiesFlightsPage,
    CountriesFlightsPage,
    FlightsPage,
    FlightsRoutesPage,
    FlightsSearchPage,
    FlightsRouteDetailsPage,
    HotelsPage,
    HotelsSearchPage,
    HotelsHotelDetailsPage,
    RailwaysPage,
    RailwaysRoutesPage,
    RailwaysRouteDetailsPage,
    RailwaysSearchPage,
    RailwaysStationsPage,
    RailwaysStationDetailsPage,
    RailwaysTrainsPage,
    RailwaysTrainDetailsPage,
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
  // Redis KV storage for locks, rate limiting, upload caching
  // Используется Payload CMS для внутренних механизмов
  // Примечание: Для кеширования Travelpayouts API используется отдельный RedisCache (см. integrations/travelpayouts/core/redis-client.ts)
  kv: redisKVAdapter({
    redisURL: process.env.REDIS_URL || undefined,
    keyPrefix: 'payload-kv',
  }),
  // Инициализация при старте приложения
  onInit: async (payload) => {
    // Инициализировать CacheManager с подключением к Redis
    await cacheManager.init(payload)
    payload.logger.info('💾 Travelpayouts CacheManager initialized')

    if (process.env.ETG_SYNC_ROOM_AMENITIES_ON_BOOT === 'true') {
      try {
        await syncRoomAmenities(payload)
      } catch (error) {
        payload.logger.error({ err: error }, '[room-amenities-sync] Failed on startup')
      }
    }

    if (process.env.ETG_SYNC_HOTEL_AMENITIES_ON_BOOT === 'true') {
      try {
        await syncHotelAmenityIcons(payload)
      } catch (error) {
        payload.logger.error({ err: error }, '[hotel-amenity-icons-sync] Failed on startup')
      }
    }

    if (process.env.ETG_SYNC_HOTEL_METAPOLICIES_ON_BOOT === 'true') {
      try {
        await syncHotelMetapolicyIcons(payload)
      } catch (error) {
        payload.logger.error({ err: error }, '[hotel-metapolicy-icons-sync] Failed on startup')
      }
    }
  },
  plugins: [
    payloadCloudPlugin(),
    // storage-adapter-placeholder
    seoPlugin({
      collections: ['blog-articles', 'countries', 'cities', 'airlines', 'airports'],
      globals: [
        'privacy-policy',
        'terms-of-use',
        'airlines-page',
        'airports-page',
        'cities-page',
        'countries-page',
        'airlines-flights-page',
        'airports-flights-page',
        'cities-flights-page',
        'countries-flights-page',
        'flights-page',
        'flights-routes-page',
        'flights-search-page',
        'flights-route-details-page',
        'hotels-page',
        'hotels-search-page',
        'hotels-hotel-details-page',
        'railways-page',
        'railways-routes-page',
        'railways-route-details-page',
        'railways-search-page',
        'railways-stations-page',
        'railways-station-details-page',
        'railways-trains-page',
        'railways-train-details-page',
      ],
      uploadsCollection: 'media',
      generateTitle: ({ doc }) => `hitickets.ru — ${doc.hero.title}`,
      generateDescription: ({ doc }) => doc.hero.subtitle,
      tabbedUI: true,
      fields: ({ defaultFields }) => [
        ...defaultFields,
        {
          name: 'canonical',
          type: 'text',
          label: 'Canonical URL',
          admin: {
            description: 'Каноническая ссылка на страницу',
          },
        },
        {
          name: 'robots',
          type: 'select',
          label: 'Robots',
          options: [
            { label: 'index, follow', value: 'index, follow' },
            { label: 'noindex, follow', value: 'noindex, follow' },
            { label: 'index, nofollow', value: 'index, nofollow' },
            { label: 'noindex, nofollow', value: 'noindex, nofollow' },
          ],
          defaultValue: 'index, follow',
          admin: {
            description: 'Директивы для поисковых роботов',
          },
        },
        {
          name: 'author',
          type: 'text',
          label: 'Author',
          admin: {
            description: 'Автор контента',
          },
        },
        {
          name: 'publisher',
          type: 'text',
          label: 'Publisher',
          admin: {
            description: 'Издатель контента',
          },
        },
        {
          type: 'group',
          name: 'twitterFields',
          label: 'Twitter дополнительные поля',
          fields: [
            {
              name: 'twitterCard',
              type: 'select',
              label: 'twitter:card',
              options: [
                { label: 'Summary Large Image', value: 'summary_large_image' },
                { label: 'Summary', value: 'summary' },
                { label: 'App', value: 'app' },
                { label: 'Player', value: 'player' },
              ],
              defaultValue: 'summary_large_image',
              admin: {
                description: 'Тип Twitter-карточки',
              },
            },
          ],
        },
      ],
    }),
    s3Storage({
      collections: {
        media: { prefix: 'hitickets/media'},
      },
      bucket: process.env.S3_BUCKET || '',
      config: {
        forcePathStyle: true,
        endpoint: process.env.S3_ENDPOINT,
        region: process.env.S3_REGION,
        credentials: {
          accessKeyId: process.env.S3_ACCESS_KEY_ID || '',
          secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || ''
        },
      },
    })
  ],
})
