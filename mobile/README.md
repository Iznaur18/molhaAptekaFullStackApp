# iziBuy Mobile

Expo + React Native. API — `../server/`, контракты — `@molha/api-contract`.

Roadmap: [`docs/clients/mobile-development.md`](../docs/clients/mobile-development.md) · Buyer path (G.3): [`docs/BUYER-CRITICAL-PATH.md`](docs/BUYER-CRITICAL-PATH.md) · Staff → web (G.1): [`docs/STAFF-WEB-ONLY.md`](docs/STAFF-WEB-ONLY.md)

## Требования

- Node.js 24.24.0 (корневой `engines`)
- Dev UI: **web** (`npm run web`) или **Expo Go** SDK 54 на телефоне в той же LAN
- Dev client (полный native): [`docs/SAMSUNG-ANDROID-DEV.md`](docs/SAMSUNG-ANDROID-DEV.md)
- Запущенный `server/` на порту **4444**
- Шпаргалка: [`QUICKSTART.md`](QUICKSTART.md)

## Установка

```bash
# из корня монорепозитория — канонический lock: корневой package-lock.json
npm ci
cd mobile
cp .env.example .env
# отредактируй EXPO_PUBLIC_API_URL — LAN IP хоста, не 127.0.0.1
```

Узнать IP на Windows:

```powershell
ipconfig
# IPv4 Ethernet/Wi‑Fi, напр. 192.168.100.164
```

## Запуск (Expo Go — рабочий путь)

```bash
npm start
# = node ./scripts/start-expo-go.mjs → expo start --go --offline
```

1. В `.env`: `EXPO_PUBLIC_API_URL=http://<LAN-IP>:4444`
2. Телефон и ПК в одной Wi‑Fi
3. Expo Go 54 → QR из `expo-lan-qr.png` / URL `exp://<LAN-IP>:8081`

Нельзя одновременно `--offline` и `--lan`/`--tunnel`. Tunnel — только запас: `npm run start:go:tunnel`.

PowerShell без `.env`:

```powershell
$env:EXPO_PUBLIC_API_URL="http://192.168.100.164:4444"
npm start
```

## Структура (FSD-lite)

| Папка                      | Назначение                                                                |
| -------------------------- | ------------------------------------------------------------------------- |
| `app/`                     | Expo Router — экраны и навигация                                          |
| `entities/session/`        | auth API, mutations, `useAuthSessionQuery`                                |
| `entities/product/`        | каталог API, `ProductCard`, infinite query                                |
| `entities/cart/`           | `GET/PUT /cart`, server-only, badge                                       |
| `features/cart-add/`       | `AddToCartButton` на карточке товара                                      |
| `features/checkout/`       | оформление заказа в корзине                                               |
| `features/catalog-filter/` | поиск и chips категорий                                                   |
| `entities/address/`        | DaData suggest                                                            |
| `entities/order/`          | `POST /order`, `GET /order` (мои заказы)                                  |
| `features/email-verify/`   | подтверждение email in-app                                                |
| `app/orders/`              | экран «Мои заказы»                                                        |
| `shared/api/`              | `apiClient`, SecureStore, query keys                                      |
| `shared/lib/`              | `@izibuy/shared-lib` (formatters, upload URL) + `resolveUploadedMediaUrl` |
| `shared/config/`           | env, тексты ошибок, staleTime                                             |

## Buyer-critical path (G.3)

Приоритет mobile: **каталог → карточка → корзина → заказ → профиль**. Staff: freeze G.1 + legacy G.2 (§ Staff inventory).

| Шаг      | Route                              | Ключевой код                                   |
| -------- | ---------------------------------- | ---------------------------------------------- |
| Каталог  | `/(tabs)/index`, `/(tabs)/catalog` | `fetchCatalogProductsPage`, `ProductCard`      |
| Карточка | `/product/[id]`                    | `fetchCatalogProductById`, `AddToCartButton`   |
| Корзина  | `/(tabs)/cart`                     | `fetchMyCart`, `replaceMyCart`, `CheckoutForm` |
| Заказ    | `/orders` (после checkout)         | `createOrder`, `fetchMyOrders`                 |
| Профиль  | `/(tabs)/profile`, `/profile/edit` | `fetchAuthMe`, `useAuthSessionQuery`           |

Подробно: [`docs/BUYER-CRITICAL-PATH.md`](docs/BUYER-CRITICAL-PATH.md)

```bash
npm run regression:wf72      # статика wiring
npm run smoke:buyer-path     # API smoke (server + e2e seed)
```

## Staff inventory (G.2 — maintenance only)

**G.1:** новые staff-фичи — только `client/`.  
**Гибрид меню:** `PROFILE_STAFF_IN_APP_SECTION_IDS` → `/hub/<section>`; `PROFILE_STAFF_WEB_ONLY_SECTION_IDS` (3) → `openProfileStaffWebSection`. См. [`docs/STAFF-WEB-ONLY.md`](docs/STAFF-WEB-ONLY.md).

Legacy in-app не расширять; баги — P3, фикс только если ломает buyer-path.

| Section ID                            | Feature / экран                                     | Роль      | Меню / open                                         |
| ------------------------------------- | --------------------------------------------------- | --------- | --------------------------------------------------- |
| `create-raffle`                       | `features/create-raffle-page`                       | moderator | **in-app** `/hub/create-raffle`                     |
| `product-moderation`                  | `features/product-moderation-page`                  | moderator | **in-app** (web path `/moderation-products`)        |
| `intro-ad-moderation`                 | `features/intro-ad-moderation-page`                 | moderator | **in-app**                                          |
| `product-reports`                     | `features/product-reports-page` (+ story reports)   | moderator | **in-app**                                          |
| `product-promotions`                  | `features/product-promotions-staff-page`            | moderator | **in-app**                                          |
| `data-confirmation-requests`          | `features/data-confirmation-requests-page`          | moderator | **in-app**                                          |
| `safe-deal-moderation`                | hub legacy                                          | moderator | **in-app** (order) / deep link                      |
| `installment-disputes`                | `features/installment-disputes-page`                | moderator | **in-app**                                          |
| `shipment-disputes`                   | hub / WEB_ONLY deep                                 | moderator | **in-app** order; deep often null                   |
| `shipping-carriers`                   | hub / WEB_ONLY deep                                 | admin     | **in-app** management order                         |
| `admin-orders`                        | `features/admin-orders-page`                        | admin     | **in-app**                                          |
| `search-synonyms-admin`               | `features/search-synonyms-admin-page`               | admin     | **in-app**                                          |
| `category-tree-admin`                 | `features/category-tree-admin-page`                 | admin     | **in-app**                                          |
| `app-intro-admin`                     | `features/app-intro-admin-page`                     | admin     | **in-app**                                          |
| `site-header-banner-admin`            | `features/site-header-banner-admin-page`            | admin     | **in-app**                                          |
| `popular-products-admin`              | `features/popular-products-admin-page`              | admin     | **in-app**                                          |
| `raffles`                             | `features/raffles-staff-page` (legacy)              | moderator | **web-only** меню → `/staff-raffles`                |
| `seller-personal-category-moderation` | `features/seller-personal-category-moderation-page` | moderator | **web-only** меню → `/moderation-seller-categories` |
| `courier-moderation`                  | —                                                   | moderator | **web-only** меню → `/courier-moderation`           |

**Связанный legacy-код (не hub, тоже maintenance):**

| Область          | Путь                                                                                       | Назначение                                           |
| ---------------- | ------------------------------------------------------------------------------------------ | ---------------------------------------------------- |
| Hub wiring       | `features/profile-hub/ui/HubSectionContent.tsx`                                            | switch staff → legacy pages (обходится G.1 redirect) |
| Badge API        | `features/profile-hub/api/staffBadgeApi.ts`                                                | счётчики staff в меню                                |
| Каталог admin UI | `features/catalog-browser/ui/EditCategoryDisplayModal.tsx`, `EditFeedTileDisplayModal.tsx` | правка отображения категорий/плиток (admin)          |
| Shared UI        | `shared/ui/StaffModerationActions.tsx`, `shared/theme/staffQueueStyles.ts`                 | кнопки очередей                                      |
| Entities         | `entities/*/…Staff*.ts`, `*Moderation*.ts`, `*Admin*.ts`                                   | API + mutations для таблиц выше                      |

**Активная разработка mobile:** buyer/seller trade (`my-products`, `create-product`, корзина, заказы, каталог, профиль) — см. §6 audit [`docs/quality/client-mobile-consolidation-audit.md`](../docs/quality/client-mobile-consolidation-audit.md).

## Скрипты

| Команда                     | Описание                                                   |
| --------------------------- | ---------------------------------------------------------- |
| `npm start` / `start:go`    | Expo Go LAN offline (`scripts/start-expo-go.mjs`)          |
| `npm run start:go:clear`    | то же + `--clear`                                          |
| `npm run start:go:tunnel`   | Expo Go через tunnel                                       |
| `npm run start:dev`         | Metro для **dev client** после EAS build                   |
| `npm run android:install`   | Сборка + установка на Samsung по USB (Android Studio)      |
| `npm run build:dev:android` | EAS APK → sideload на Samsung                              |
| `npm run android`           | эмулятор / устройство Android                              |
| `npm run lint`              | ESLint                                                     |
| `npm run regression:wf72`   | static regression (routes, hub, deep links, upload wiring) |
| `npm run smoke:buyer-path`  | API smoke buyer path (G.3)                                 |

## Dev-заметки

- **Windows:** iOS Simulator недоступен → iPhone + Expo Go или EAS Build (облако).
- **HTTP на Android:** cleartext для LAN — понадобится dev build (фаза 5); Expo Go обычно ок для `http://192.168.x.x`.
- **Auth:** Bearer + SecureStore + auto-refresh при 401. Экран логина — фаза 3.

## Сборка (фаза 5)

```bash
npm run eas -- login
npm run eas -- build:configure   # один раз, если проект не привязан к Expo
npm run build:dev:android
npm run build:preview:android
npm run build:production
```

Поддерживаемый запуск CLI: `npm run eas -- <args>` → `npx --yes eas-cli@20.1.0`. Не ставить `eas-cli` в зависимости проекта и не опираться на глобальную версию.

Профили в `eas.json`: `development` (dev client), `preview` (internal APK), `production` (AAB/IPA).

Перед prod: `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_UPLOAD_BASE_URL` и `EXPO_PUBLIC_WEB_APP_URL` = `https://gitorg.ru` (профиль `production` в `eas.json`). Установка зависимостей EAS в monorepo идёт из корня (`resolveWorkspaceRoot` → корневой `package-lock.json`, `npm ci`).
