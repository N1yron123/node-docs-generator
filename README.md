# Практическая работа №4.3 — Генерация PDF, QR-кодов и Excel в Node.js

Проект демонстрирует генерацию многостраничных PDF-накладных с QR-кодом, экспорт отчёта Excel с формулами и веб-панель на Express.

## Требования
- Node.js 18 или новее (рекомендуется Node.js 20/22)
- npm
- Два TTF-шрифта с поддержкой кириллицы для генерации PDF

## Установка и запуск

```bash
npm install
npm start
```

Откройте http://localhost:3000.

### Подготовка шрифтов (обязательно для PDF)

Папка `fonts/` включена в репозиторий. Поместите в неё:
- `fonts/regular.ttf` — обычное начертание;
- `fonts/bold.ttf` — жирное начертание.

Можно использовать Roboto: скачайте Roboto-Regular.ttf и Roboto-Bold.ttf из официального репозитория Google Fonts (https://github.com/google/fonts/tree/main/ofl/roboto) и переименуйте соответственно. Либо скопируйте arial.ttf и arialbd.ttf из C:\Windows\Fonts\.

Шрифты не добавлены в репозиторий, чтобы не хранить сторонние бинарные файлы. Без них сервер и Excel работают, но генерация PDF сообщит, что требуется добавить шрифты.

## API

| Метод и путь | Назначение |
| --- | --- |
| GET /api/orders | Все заказы |
| GET /api/orders?status=paid | Фильтр по статусу (new, paid, cancelled) |
| GET /api/orders/:id | JSON конкретного заказа; неизвестный ID возвращает 404 |
| GET /api/orders/:id/pdf | PDF в режиме inline |
| GET /api/orders/:id/pdf?download=1 | PDF как загрузка (attachment) |
| GET /api/orders/export/xlsx | Excel-отчёт по всем заказам |
| GET /api/orders/export/xlsx?status=paid | Excel-отчёт с фильтром |

## Структура

```text
node-docs-generator/
├── data/orders.js
├── services/pdfService.js
├── services/excelService.js
├── public/index.html
├── fonts/                 # добавьте regular.ttf и bold.ttf
├── docs/                  # сюда можно положить 3 скриншота
├── server.js
├── package.json
├── .gitignore
└── README.md
```

## Проверка требований

- В `data/orders.js` есть три заказа со статусами `new`, `paid`, `cancelled`; заказ INV-2026-001 содержит 28 позиций и длинные названия.
- `pdfService` использует `heightOfString`, повторяет шапку таблицы на новых страницах, встраивает QR-код из Buffer, формирует итог и нумерацию страниц через `bufferPages`.
- `excelService` создаёт два листа, применяет стили, границы, `frozen`, `autoFilter`, денежный формат, `autoFitColumns` и формулы `SUM`, `SUMIF`, `COUNTA` и умножения количества на цену.
- Express предоставляет маршруты списка, JSON одного заказа, PDF inline/attachment и XLSX с фильтрацией и 404 для пустой выборки.

## Скриншоты для Moodle

1. PDF крупного заказа: кириллица, QR-код, длинные названия, повтор шапки и номера страниц.
2. XLSX в Excel/LibreOffice: строка «Итого» с формулой в строке формул и видимыми вкладками обоих листов.
3. Веб-панель и DevTools → Network: запрос PDF или XLSX с корректными Content-Type и Content-Disposition.
