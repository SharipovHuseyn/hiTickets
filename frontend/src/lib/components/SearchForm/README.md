# SearchFormDesktop Component

## Описание
Компонент поисковой формы для десктопной версии сайта, созданный на основе макета Figma (node-id: 882-28746).

## Расположение
`frontend/src/lib/components/SearchForm/SearchFormDesktop.svelte`

## Использование

```svelte
<script>
  import { SearchFormDesktop } from '$lib/components/SearchForm';
</script>

<SearchFormDesktop 
  from={{ name: 'Москва', iataCode: 'MOW' }}
  to={{ name: 'Пхукет', iataCode: 'HKT' }}
/>
```

## Props

| Prop | Type | Default | Описание |
|------|------|---------|----------|
| `class` | `string` | `''` | Дополнительные CSS классы |
| `from` | `LocationData \| null` | `null` | Данные о городе отправления |
| `to` | `LocationData \| null` | `null` | Данные о городе назначения |

### LocationData

```typescript
interface LocationData {
  name: string;
  iataCode: string;
}
```

## Функциональность

### Основные элементы:
1. **Поля "Откуда" и "Куда"** - текстовые поля с IATA кодами городов
2. **Кнопка переключения** - меняет местами города
3. **Даты вылета и возврата** - поля выбора дат с возможностью очистки
4. **Выбор пассажиров** - количество пассажиров и класс обслуживания
5. **Кнопка поиска** - запускает поиск билетов
6. **Популярные направления** - быстрый доступ к частым маршрутам
7. **Переключатель Aviasales** - опция проверки на Aviasales

### State переменные:
- `from`, `fromCode` - город отправления и его IATA код
- `to`, `toCode` - город назначения и его IATA код  
- `departureDate` - дата вылета
- `returnDate` - дата возврата (опционально)
- `passengers` - количество пассажиров
- `cabinClass` - класс обслуживания
- `checkOnAviasales` - флаг проверки на Aviasales

## Зависимости

- `SearchInput` - поле ввода города
- `DateInput` - поле выбора даты
- `PassengerSelector` - селектор пассажиров
- `IconCompareArrows` - иконка переключения
- `IconToggle` - переключатель Aviasales

## Стилизация

Компонент использует design tokens из `app.css`:
- Цвета: `--accent-blue`, `--hover-blue`, `--active-blue`, `--gray-400`, `--gray-100`
- Скругления: `--radius-sm` (9px), `--radius-default` (13px)
- Эффекты: `backdrop-blur-[3px]`, `bg-white/17`

## Тестовая страница

Доступна по адресу: `/test-search-form`

## TODO

- [ ] Интеграция с API поиска билетов
- [ ] Автокомплит для полей городов
- [ ] Календарь для выбора дат
- [ ] Модальное окно выбора пассажиров
- [ ] Валидация формы
- [ ] Адаптация под планшеты и мобильные устройства
- [ ] Обработка популярных маршрутов
- [ ] Интеграция с Aviasales API
