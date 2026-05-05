# REST Countries API - Краткая справка

## Базовый URL для импорта всех стран

```
https://restcountries.com/v3.1/all?fields=name,cca2,cca3,capital,region,subregion,population,area,flags
```

## Структура URL

```
https://restcountries.com/v3.1/{endpoint}?fields={field1,field2,...}
```

## Доступные endpoints

### 1. Все страны
```
/all
```
Возвращает все страны (250+)

### 2. По региону
```
/region/{region}
```
Регионы: `africa`, `americas`, `asia`, `europe`, `oceania`

Пример:
```
https://restcountries.com/v3.1/region/europe?fields=name,cca2,capital,population
```

### 3. По коду страны
```
/alpha/{code}
или
/alpha?codes={code1,code2,code3}
```

Примеры:
```
https://restcountries.com/v3.1/alpha/ru?fields=name,capital,population
https://restcountries.com/v3.1/alpha?codes=ru,th,us&fields=name,cca2,capital
```

### 4. По названию
```
/name/{name}
```

Пример:
```
https://restcountries.com/v3.1/name/thailand?fields=name,cca2,capital
```

## Обязательные поля (выбрано 9 из макс. 10)

| Поле | Описание | Тип |
|------|----------|-----|
| `name` | Название страны (common, official, nativeName) | Object |
| `cca2` | ISO 3166-1 alpha-2 код | String |
| `cca3` | ISO 3166-1 alpha-3 код | String |
| `capital` | Столица(ы) | Array |
| `region` | Регион | String |
| `subregion` | Подрегион | String |
| `population` | Население | Number |
| `area` | Площадь (км²) | Number |
| `flags` | Флаги (svg, png) | Object |

## Дополнительные поля (можно добавить 1)

| Поле | Описание |
|------|----------|
| `currencies` | Валюты страны |
| `languages` | Языки |
| `borders` | Граничащие страны (коды) |
| `timezones` | Часовые пояса |
| `translations` | Переводы названия |
| `latlng` | Координаты центра |
| `demonyms` | Названия жителей |
| `independent` | Независимость |
| `unMember` | Член ООН |

## Примеры запросов

### Все страны с базовой информацией
```bash
curl "https://restcountries.com/v3.1/all?fields=name,cca2,capital,region,population,flags"
```

### Только европейские страны
```bash
curl "https://restcountries.com/v3.1/region/europe?fields=name,cca2,capital,population,area"
```

### Конкретные страны (Россия, Таиланд, США)
```bash
curl "https://restcountries.com/v3.1/alpha?codes=ru,th,us&fields=name,cca2,capital,population,flags"
```

### Поиск по названию
```bash
curl "https://restcountries.com/v3.1/name/united?fields=name,cca2,capital"
```

## Формат ответа

```json
[
  {
    "name": {
      "common": "Thailand",
      "official": "Kingdom of Thailand",
      "nativeName": {
        "tha": {
          "official": "ราชอาณาจักรไทย",
          "common": "ประเทศไทย"
        }
      }
    },
    "cca2": "TH",
    "cca3": "THA",
    "capital": ["Bangkok"],
    "region": "Asia",
    "subregion": "South-Eastern Asia",
    "population": 65859640,
    "area": 513120.0,
    "flags": {
      "svg": "https://flagcdn.com/th.svg",
      "png": "https://flagcdn.com/w320/th.png"
    }
  }
]
```

## Важные замечания

⚠️ **Обязательно указывать параметр `fields`** для endpoint `/all`  
⚠️ **Максимум 10 полей** на запрос  
⚠️ Некоторые страны могут иметь несколько столиц (например, ЮАР)  
⚠️ Поле `area` может быть `null` для некоторых территорий  

## Использование в проекте

### Переменная окружения
```bash
COUNTRIES_API_URL="https://restcountries.com/v3.1/all?fields=name,cca2,cca3,capital,region,subregion,population,area,flags"
```

### Запуск импорта
```bash
cd cms
pnpm seed
```

или с кастомным URL:
```bash
COUNTRIES_API_URL="https://restcountries.com/v3.1/region/asia?fields=name,cca2,capital,population,flags" pnpm seed
```

## Ссылки

- 📖 [Официальная документация](https://restcountries.com)
- 📋 [Описание полей](https://gitlab.com/restcountries/restcountries/-/blob/master/FIELDS.md)
- 🐙 [GitHub репозиторий](https://github.com/apilayer/restcountries)
