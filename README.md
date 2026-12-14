# Experiment Comparator — Frontend

Пользовательский интерфейс для статистического анализа и сравнения результатов экспериментов, разработанный в рамках лабораторной работы №4.

## Возможности

- Подключение к серверу по указанному пользователем адресу.
- Сохранение адреса сервера в localStorage.
- Расчёт статистических показателей эксперимента.
- Сравнение двух экспериментов по выбранному критерию.
- Отображение результатов вычислений и обработка ошибок.

## Технологии

- JavaScript, HTML, CSS
- Node.js, npm
- Vite
- Vitest
- ESLint, Prettier
- GitHub Actions
- GitHub Pages

## Запуск приложения

Для работы приложения необходимо запустить серверную часть в Docker.

Скачать Docker-образ:

```bash
docker pull ghcr.io/ko4garm/experiment-comparator:latest
```

Запустить контейнер:

```bash
docker run -d --rm --name experiment-comparator -p 127.0.0.1:8080:8080 ghcr.io/ko4garm/experiment-comparator:latest
```

Открыть опубликованное приложение:

https://ko4garm.github.io/experiment-comparator-frontend/

Указать адрес сервера:

```text
http://localhost:8080
```

Остановка серверной части:

```bash
docker stop experiment-comparator
```

## Локальная разработка

Клонировать репозиторий:

```bash
git clone https://github.com/ko4garM/experiment-comparator-frontend.git
cd experiment-comparator-frontend
```

Установить зависимости:

```bash
npm ci
```

Запустить приложение:

```bash
npm run dev
```

## Команды проекта

| Команда                | Назначение                        |
| ---------------------- | --------------------------------- |
| `npm run dev`          | Запуск в режиме разработки        |
| `npm run build`        | Сборка приложения                 |
| `npm run preview`      | Просмотр собранного приложения    |
| `npm run test`         | Выполнение автоматических тестов  |
| `npm run lint`         | Статический анализ кода           |
| `npm run format`       | Форматирование кода               |
| `npm run format:check` | Проверка форматирования           |
| `npm run check`        | Выполнение всех проверок и сборки |

## CI/CD

При создании или обновлении Pull Request выполняются четыре автоматические проверки:

- ESLint;
- Prettier;
- Vitest;
- Vite Build.

При обновлении ветки main выполняются проверки, сборка и автоматическая публикация приложения в GitHub Pages.

## Серверная часть

Репозиторий backend:

https://github.com/ko4garM/experiment-comparator

Docker-образ:

`ghcr.io/ko4garm/experiment-comparator:latest`

Документация REST API:

https://ko4garm.github.io/experiment-comparator/
