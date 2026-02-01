# Оптимизация первого рендеринга страницы SSR

## Проблема

С одной стороны, каджая страница имеет динамические данные, которые со временем устаревают и должны обновляться. Но, при первой загрузке страницы по всем путям происходят множественные запросы к бэкенду, которые частично или полностью дублируют запрашиваемую информацию.

## Идея

А что если создать на бэкенде ендпоинты под каждую страницу. Смысл в том, что cms одним запросом соберет и вернет все данные нужные конкретно для этого типа страницы, что при механиках кеширования снизит нагрузку на сервер нивелируя потребность множественных запросов. Сюда включаются данные статичные (seo и прочее), данные по популярным рейсам, билеты на ближайшие даты, календарь цен, агрегированные расчетные данные, список авиакомпани. Далее разбираем план реализации для каждой страницы по блокам и источникам. для каждой категории страницы должен быть свой ендпоинт. но одинаковые методы не должны дублироваться и быть общими.

## План реализации по страницам (routes)

### Route /airlines

- seo данные страницы из cms
  - источник данных: paylod collection airlines
- список аэропортов:
  - загрузка списка аэропортов должна происходить по следующему алгоритму: ssr загружается со списком городом на первую букву алфавита "А", остальной список подгружается на стороне клиента параллельно на фоне и сохраняется на длительный период в кеше браузера.

### Route /airlines/[slug]/flights

- seo данные страницы из cms
  - источник данных: paylod collection airlines flights details
- список рейсов\билетов авиакомпании
  - источник данных: api/v1/travelpayouts/flights/directions (origin берется из geo пользователя, market из locale пользователя, фильтр direct=true, получаем 200 рейсов, фильтруем по iataCode авиакомпании, если рейсов нет, возвращаем пустой массив)

итоговые данные фронт ожидает получить:

```json
    {
        meta: {<data from global collection>},
        tickets: [<list of available tickets>],
        popular_routes: [<list of popular routes>],
        aggregated: {
            facts: {<stat data>},
            cities: [<list of cities aggregated from tickets list>],
            countries: [<list of countries aggregated from tickets list>],
            airports: [<list of airports aggregated from tickets list>],
        },
        faq: [<list of faq>]
    }
```

### Route /cities

- seo данные страницы из cms
  - источник данных: paylod collection cities
- список городов:
  - загрузка списка городов должна происходить по следующему алгоритму: ssr загружается со списком городом на первую букву алфавита "А", остальной список подгружается на стороне клиента параллельно на фоне и сохраняется на длительный период в кеше браузера localStorage.

### Route /cities/[slug]/flights

- seo данные страницы из cms
  - источник данных: paylod collection cities flights details

### Route /countries

- seo данные страницы из cms
  - источник данных: paylod collection countries
- список стран:
  - загрузка списка стран должна происходить по следующему алгоритму: ssr загружается без списка городов, список подгружается на стороне клиента параллельно на фоне и сохраняется на длительный период в кеше браузера. пока список не загружен, интерфейс блокируем и показываем пользователю, что просходит загрузка.

### Route /countries/[slug]/flights

- seo данные страницы из cms
  - источник данных: paylod collection countries flights details
- список рейсов в страну? но где взять рейсы в страну? по аэропорту столицы ориентироваться? выбрать несколько аэропортов?

### Route /airports

- seo данные страницы из cms
  - источник данных: paylod collection airports
- загрузка списка аэропортов должна происходить по следующему алгоритму: ssr загружается со списком городом на первую букву алфавита "А", остальной список подгружается на стороне клиента параллельно на фоне и сохраняется на длительный период в кеше браузера local storage. пока список не загружен, интерфейс блокируем и показываем пользователю, что просходит загрузка.

### Route /airports/[slug]/flights

- seo данные страницы из cms
  - источник данных: paylod collection airports flights details

### Route /flights

- seo данные страницы из cms
  - источник данных: paylod collection flights
- записи из блога (популярные 10 штук)

### Route /flights/routes

- seo данные страницы из cms
  - источник данных: paylod collection flights routes
- список маршрутов возвращается сразу вместе со страницей (список маршрутов формируется из данных о популярных маршрутах из эндпоинта city-directions)

### Route /flights/routes/[origin]-[destination]

- seo данные страницы из cms
  - источник данных: paylod collection flights route details

- календарь цен на текущий месяц
  - источник данных: api/v1/travelpayouts/flights/calendar
  - формат данных:

    ```json
        [
            {
                <calendar flight data>
            }
        ]
    ```

- список билетов (рейсов) на текущую дату (все)
  - источник данных: api/v1/travelpayotus/flights/directions

- факты (агрегированные стат данные)
  - источник данных: список билетов
  - ожидаемые данные:

    ```json
        {
            average_flight_duration: number, // minutes
            distance: number, // meters
            time_offset: number, // hours
            count_of_flights: number,
            cheapest_price: number,
            average_price: number,
            earliest_departure_time: number,
            latest_departure_time: number
        }
    ```

- список авиакомпаний (агрегированные данные на базе списка билетов (фильтры, прямые рейсы, рейсы с пересадкой))
  - источник данных: список билетов
  - ожидаемые данные:

    ```json
        [
            {
                name: string, iataCode: string
            }
        ]
    ```

- аэропорты вылета (агрегированные данные из списка рейсов), аэропорты прибытия (агрегированные данные из списка рейсов)
  - источник данных: список билетов
  - ожидаемый формат данных:

  ```json
    [
        {
            name: <airport name>, 
            iataCode: <airoprt iataCode>, 
            distance: <relevant field from cms collection>
        }
    ]
  ```

итоговые данные фронт ожидает получить:

```json
    {
        meta: {
                meta: {<seo meta data global collection>}, 
                hero: {<hero block data>},
                seoBlock: {<seo block data>}
            },
        calendar_prices: [<prices calendar>],
        tickets: [<list of tickets>],
        popular_routes: [<list of popular routes>],
        aggregated: {
            flights_schedule: [<list of flights aggregates from the tickets list>],
            facts: {<stat data>},
            airlines: [<list of airlines aggregated from tickets list>],
            airports: [<list of airports aggregated from tickets list>],
            connecting_cities: [<list of connecting cities aggregated from tickets list>],
        },
        faq: [<list of faq>]
    }
```

<!-- РЕАЛИЗОВАТЬ ПОЗЖЕ СЕЙЧАС В РАБОТУ НЕ БРАТЬ -->

### Route /hotels

- seo данные страницы из cms
  - источник данных: paylod collection hotels

### Route /railways

- seo данные страницы из cms
  - источник данных: paylod collection railways

### Route /railways/routes

- seo данные страницы из cms
  - источник данных: paylod collection railways routes

### Route /railways/routes/[origin]-[destination]

- seo данные страницы из cms
  - источник данных: paylod collection railways route details

### Route /railways/stations

- seo данные страницы из cms
  - источник данных: paylod collection railways stations

### Route /railways/stations/[slug]

- seo данные страницы из cms
  - источник данных: paylod collection railways station details

### Route /railways/trains

- seo данные страницы из cms
  - источник данных: paylod collection railways trains

### Route /railways/trains/[slug]

- seo данные страницы из cms
  - источник данных: paylod collection railways train details

## SPA пути

### Route /flights/search

- seo данные страницы из cms
  - источник данных: paylod collection flights search

### Route /hotels/search

- seo данные страницы из cms
  - источник данных: paylod collection hotels search

### Route /railways/search

- seo данные страницы из cms
  - источник данных: paylod collection railways search
