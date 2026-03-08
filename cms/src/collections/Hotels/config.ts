import type { CollectionConfig } from 'payload'

export const Hotels: CollectionConfig = {
  slug: 'hotels',
  admin: {
    group: 'Отели',
    useAsTitle: 'name',
    description: 'Данные об отелях из ETG/Ostrovok. Только для просмотра — данные загружаются скриптами.',
  },
  access: {
    read: () => true,
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  fields: [
    {
      name: 'etgHotelId',
      type: 'number',
      label: 'ETG Hotel ID',
      unique: true,
      index: true,
      admin: {
        description: 'Уникальный идентификатор отеля в системе ETG/Ostrovok',
      },
    },
    {
      name: 'name',
      type: 'text',
      label: 'Название отеля',
      localized: true,
      admin: {
        description: 'Если перевод на русский отсутствует в дампе ETG, сохраняется английское название',
      },
    },
    {
      name: 'starRating',
      type: 'number',
      label: 'Звёзды',
      admin: {
        description: 'Рейтинг звёзд (float). Например: 3.5, 4.0',
        step: 0.5,
      },
    },
    {
      name: 'regionId',
      type: 'number',
      label: 'ETG Region ID',
      index: true,
      admin: {
        description: 'ETG region ID города, в котором находится отель',
      },
    },
    {
      name: 'countryCode',
      type: 'text',
      label: 'Код страны',
      index: true,
      admin: {
        description: 'ISO 2-буквенный код страны. Например: RU, TR',
      },
    },
    {
      name: 'coordinates',
      type: 'group',
      label: 'Координаты',
      fields: [
        {
          name: 'lat',
          type: 'number',
          label: 'Широта',
          admin: { step: 0.000001 },
        },
        {
          name: 'lng',
          type: 'number',
          label: 'Долгота',
          admin: { step: 0.000001 },
        },
      ],
    },
    {
      name: 'photos',
      type: 'json',
      label: 'Фотографии',
      admin: {
        description: 'Массив объектов { url, tmpl } из дампа ETG. tmpl используется для запроса фото разных размеров.',
      },
    },
    {
      name: 'amenities',
      type: 'json',
      label: 'Удобства',
      localized: true,
      admin: {
        description: 'Сгруппированные удобства из дампа ETG. Локализованы: каждый язык получает свой массив.',
      },
    },
    {
      name: 'description',
      type: 'json',
      label: 'Описание',
      localized: true,
      admin: {
        description: 'Структурированное описание из дампа ETG. Локализовано.',
      },
    },
    {
      name: 'isClosed',
      type: 'checkbox',
      label: 'Закрыт',
      defaultValue: false,
      index: true,
      admin: {
        description: 'true = отель удалён из инкрементального дампа ETG',
      },
    },
  ],
}
