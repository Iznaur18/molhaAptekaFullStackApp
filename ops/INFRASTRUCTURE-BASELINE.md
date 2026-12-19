# INFRASTRUCTURE-BASELINE — Gitorg

**Статус:** снимок исходного состояния перед изменениями инфраструктуры.\
**Дата снимка:** 2026-12-08\
**Режим сбора:** только чтение (локальный репозиторий + read-only диагностика production).\
**Секреты и внутренние детали хоста** в документ не включались.

Разделение данных:

- **Подтверждено** — есть файл, команда или результат диагностики.
- **Не подтверждено** — на момент снимка не проверено напрямую.

Документ фиксирует baseline аудита 2026-12-08 и **не заменяет** операционные runbook’и (`docs/deploy/SHPARGALKA-SERVER.md`, `docs/deploy/DEPLOY.md`, `server/docs/RUNBOOK.md` и др.).

---

## 1. Архитектура проекта (подтверждено)

Один Git-репозиторий (modular monolith). Отдельных independently deployed business-сервисов нет.

```
Web (client/, React/Vite SPA)
Mobile (mobile/, Expo SDK 54)
        │
        ▼  HTTP/JSON
Express API (server/)  ──► MongoDB
        │
        ├── Redis + background worker (server/worker.js)
        ├── внешние интеграции (платежи, доставка, почта, push и т.д.)
        └── медиа (на проде — диск сервера приложения; код умеет object storage / CDN)
```

| Часть        | Путь                                                 | Роль                                                |
| ------------ | ---------------------------------------------------- | --------------------------------------------------- |
| Web          | `client/`                                            | SPA, в production раздаётся собранный `client/dist` |
| API          | `server/`                                            | Express + Mongoose                                  |
| Worker       | `server/worker.js`                                   | фоновые задачи (очередь / cron)                     |
| Mobile       | `mobile/`                                            | Expo / React Native                                 |
| API contract | `contract/`                                          | Zod-схемы и константы                               |
| Shared       | `packages/shared-lib`, `shared-api`, `design-tokens` | общие библиотеки                                    |

Локальный `docker-compose.yml` поднимает MongoDB с replica set **только для разработки/CI**. На production Docker не используется.

Публичный сайт: `https://gitorg.ru`.

---

## 2. Структура репозитория (подтверждено)

```
.
├── client/
├── mobile/
├── server/
├── contract/
├── packages/
├── scripts/                 # в т.ч. штатный deploy-скрипт
├── docs/                    # часть файлов уже в git; новые под docs/ игнорируются .gitignore
├── ops/                     # baseline и реестр рисков
├── docker-compose.yml       # local Mongo only
├── package.json             # npm workspaces: client, packages/*, mobile
└── .github/workflows/       # CI (отдельного CD на хостинг в репо нет)
```

**npm workspaces (корень):** `client`, `packages/*`, `mobile`.\
**Вне workspaces:** `server/`, `contract/` — зависимости ставятся отдельно в своих каталогах.

**Удалённый Git:** один origin на GitHub.

**На дату снимка:** локальный `main`, `origin/main` и дерево деплоя на production указывали на один и тот же commit SHA (значение SHA в публичной версии не фиксируется как операционный идентификатор хоста; сверка «код на сервере = main» подтверждена).

---

## 3. Состав production-рантайма (подтверждено, обобщено)

Один VPS (Selectel) обслуживает публичное приложение. В production-рантайме:

- reverse proxy + TLS (HTTPS для `gitorg.ru`);
- HTTP API за proxy;
- отдельный worker фоновых задач;
- приложение использует MongoDB;
- приложение использует Redis;
- firewall и базовая защита удалённого доступа.

Расположение MongoDB и Redis относительно VPS в публичной версии не детализируется.

Docker и PM2 на production **не** используются. Процессы управляются средствами ОС (systemd).

Секреты API — в production `.env` (не в git; ограниченный доступ на файловой системе).

Проверка на снимке: публичный `https://gitorg.ru/health` отвечал успешно; публичная главная страница отдавалась с HTTP 200.

---

## 4. Конфигурация хостинга (подтверждено, обобщено)

| Параметр                 | Публичная формулировка                                                                                                                     |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Провайдер                | Selectel VPS                                                                                                                               |
| ОС                       | Ubuntu 22.04 LTS                                                                                                                           |
| Ресурсы                  | небольшой одиночный VPS (порядка единиц vCPU и нескольких ГБ RAM, диск десятки ГБ)                                                         |
| Публичный IP / hostname  | не публикуются                                                                                                                             |
| Код и статика            | дерево деплоя на VPS: приложение + собранный SPA + локальные uploads                                                                       |
| TLS                      | Let's Encrypt для `gitorg.ru` (на снимке сертификат был действителен)                                                                      |
| База данных              | MongoDB (replica set с **одним** членом → без HA); имя БД не публикуется; не Atlas                                                         |
| Кэш / очереди            | Redis (используется приложением); расположение не публикуется                                                                              |
| Медиа                    | на диске VPS; публичный base URL = `https://gitorg.ru`; отдельный CDN-домен не настроен                                                    |
| Наблюдаемость ошибок API | Sentry DSN в production env API на снимке отсутствовал                                                                                     |
| Интеграции               | в env присутствуют переменные для платежей, доставки, геокодера, SMTP, SMS, JWT, Web Push и т.п.; имена вендоров и значения не публикуются |

---

## 5. Сеть и клиенты (подтверждено, обобщено)

### DNS

| Имя             | Результат на снимке         |
| --------------- | --------------------------- |
| `gitorg.ru`     | указывает на production VPS |
| `www.gitorg.ru` | указывает на тот же VPS     |
| `api.gitorg.ru` | DNS-записи нет              |
| `cdn.gitorg.ru` | DNS-записи нет              |

### Экспозиция (без карты внутренних портов)

- Снаружи доступны типичные публичные сервисы веб-хоста (SSH, HTTP, HTTPS) через firewall.
- API приложения снаружи идёт только через reverse proxy на `gitorg.ru`.
- База данных и Redis снаружи не открыты.

### Клиенты → API

- **Web (prod):** same-origin `https://gitorg.ru`.
- **Mobile (EAS production profile в репо):** `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_UPLOAD_BASE_URL` и `EXPO_PUBLIC_WEB_APP_URL` = `https://gitorg.ru` (same-origin). Имена `api.gitorg.ru` / `cdn.gitorg.ru` на снимке DNS не резолвились.

---

## 6. CI и процесс деплоя (подтверждено, обобщено)

### CI (GitHub Actions)

В репозитории есть workflows на lint, server tests, client build/tests, contract, e2e, mobile checks. Прогоны используют Node 20. Часть job’ов ставит зависимости через `npm install` (не всегда `npm ci`) из‑за проблем Windows-lock на Linux runners.

Отдельного автоматического CD (выкат на VPS из Actions) **нет**.

### Штатный деплой

Запускается **вручную с машины разработчика** скриптом `scripts/deploy-prod.sh`. Автоматического CD из GitHub Actions на VPS нет.

Общая схема: обновление уходит в GitHub, артефакты/код доставляются на VPS с ПК (с сервера GitHub недоступен), на хосте применяется обновление приложения и публичной статики, затем выполняется проверка работоспособности. Внутренняя последовательность операций на сервере в публичной версии не описывается.

Устаревший альтернативный скрипт деплоя в доках помечен как не использовать.

Локальный Node на машине аудита был **существенно новее** (major 26), чем Node на production и в CI (major 20).

---

## 7. Конфигурационные артефакты (без карты host-путей)

### В репозитории

| Путь                                                         | Назначение                                                                 |
| ------------------------------------------------------------ | -------------------------------------------------------------------------- |
| `scripts/deploy-prod.sh`                                     | штатный деплой                                                             |
| `scripts/deploy-branch-to-prod.sh`                           | устаревший/аварийный сценарий                                              |
| `docker-compose.yml`                                         | local Mongo only                                                           |
| `package.json` / lock-файлы                                  | зависимости (несколько lock’ов: root, client, server, mobile, contract, …) |
| `mobile/eas.json`, `mobile/app.json`, `mobile/app.config.js` | мобильные сборки / Expo                                                    |
| `docs/deploy/nginx-*.example` / snapshot                     | образцы и исторический снимок nginx                                        |
| `docs/deploy/systemd-*.service.example`                      | примеры unit-файлов                                                        |
| `server/.env.example`, `server/.env.production.example`      | шаблоны env                                                                |
| `.github/workflows/*.yml`                                    | CI                                                                         |
| `.gitignore`                                                 | в т.ч. игнор новых файлов под любым `docs/`                                |

### На production (не в git)

Секреты runtime, unit-файлы процессов, конфиг reverse proxy/TLS, скрипты и настройки резервного копирования Mongo с offsite-копией. Точные пути на хосте не публикуются.

---

## 8. Резервное копирование (подтверждено, обобщено)

Настроены **ежедневные** резервные копии MongoDB:

- локальные архивы на VPS с ротацией нескольких последних копий;
- offsite-копия в Selectel Object Storage в зашифрованном виде.

На снимке свежие offsite-архивы присутствовали; лог фиксировал успешные прогоны вплоть до дня, предшествующего аудиту.

**Restore:** владелец подтвердил, что пробное восстановление ранее выполнялось успешно. Повторный restore в рамках аудита не проводился.

---

## 9. Известные ограничения и проблемы (на дату снимка)

Приоритизация — в `ops/DEPLOYMENT-RISKS.md`.

1. Локальный Node на ПК аудита ≠ Node на production/CI.
2. Несколько `package-lock.json`; `server`/`contract` вне root workspaces; CI частично на `npm install`.
3. Деплой зависит от `npm ci` на Windows-ПК; живые Vite/Expo могут оставить битый `node_modules`.
4. С VPS GitHub недоступен → код едет bundle’ом с ПК.
5. Конфиг reverse proxy для API-префиксов не выкатывается автоматически (риск HTML/405 на новых ручках).
6. DNS `api.gitorg.ru` / `cdn.gitorg.ru` отсутствуют; mobile production EAS переведён на same-origin `https://gitorg.ru`.
7. Uploads на диске VPS; CDN-домен не настроен.
8. MongoDB использует одноузловую конфигурацию replica set (нет HA).
9. Sentry для server production не настроен.
10. SSH-hardening production требует усиления (детали конфигурации не публикуются; см. R-01).
11. Ресурсы одиночного VPS ограничены.
12. Staging-среды в обследованной инфраструктуре не обнаружено.
13. На VPS есть неотслеживаемые временные/diag-артефакты и снимки предыдущего SPA.
14. Обнаружены временные и диагностические артефакты, требующие очистки.

---

## 10. Восстановление после неудачного деплоя (подтверждено, обобщено)

Автоматического rollback API на предыдущий commit **нет**. Восстановление выполняется **вручную** по операционным runbook’ам: для фронта — из сохранённых снимков сборки; для кода/сервисов — по процедуре отката/повторного выката; для данных — из резервных копий (локальных и offsite). Откат кода сам по себе не откатывает базу.

---

## 11. Связанные документы

| Документ                                     | Тема                                   |
| -------------------------------------------- | -------------------------------------- |
| `docs/deploy/SHPARGALKA-SERVER.md`           | операторская шпаргалка VPS             |
| `docs/deploy/SHPARGALKA-LOCAL.md`            | локальный стек                         |
| `docs/deploy/DEPLOY.md`                      | установка/релиз с нуля                 |
| `docs/deploy/PROD-S3-CDN.md`                 | S3/CDN медиа                           |
| `docs/deploy/LOGGING-CENTRAL.md`             | центральные логи                       |
| `server/docs/RUNBOOK.md`                     | backup/rollback/инциденты              |
| `server/docs/PRODUCTION-AND-ARCHITECTURE.md` | архитектура/деплой (исторический гайд) |
| `server/docs/HORIZONTAL-SCALING.md`          | критерии масштабирования               |
| `server/docs/SENTRY.md`                      | Sentry                                 |
| `docs/architecture/ROADMAP-SCALING.md`       | фазы роста                             |
| `ops/DEPLOYMENT-RISKS.md`                    | реестр рисков аудита                   |

---

## 12. Не подтверждено на момент снимка

1. Точные правила GitHub branch protection / required checks.
2. Полный текст unit-файлов API/worker.
3. Повторный end-to-end restore Mongo в рамках аудита (прошлый успех — со слов владельца).
4. Фактическая нагрузка (p95 latency, sustained CPU) — APM не снимался.
5. Полный diff всех location reverse proxy vs актуальный код.
6. Наличие staging-хоста вне обследованного VPS.
7. Состояние Apple Developer / EAS credentials.
8. Соответствие локальных незакоммиченных правок client/mobile состоянию production (на прод был закоммиченный SHA).
