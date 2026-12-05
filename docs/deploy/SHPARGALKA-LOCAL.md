# Шпаргалка: локальный запуск (этот ПК)

Рабочая копия: `e:\coding\molhaAptekaFullStackApp`  
Docker здесь нет. Mongo только на `127.0.0.1:27017`, replica set `rs0`.

Прод / SSH / выкат → [`SHPARGALKA-SERVER.md`](SHPARGALKA-SERVER.md).

## Канон Expo Go (iPhone / Android) — не менять

**Проверено 2026-12-02 (iPhone открывается):** только так.

```text
npx expo start --go --offline --port 8081
```

Через скрипт (обязательно для агента и людям):

```powershell
npm run start:go --prefix mobile
```

Скрипт: `mobile/scripts/start-expo-go.mjs`  
→ `REACT_NATIVE_PACKAGER_HOSTNAME` из `EXPO_PUBLIC_API_URL`  
→ QR: `exp://<LAN-IP>:8081` → `mobile/expo-lan-qr.png`

| Делать | Не делать |
| --- | --- |
| `--go --offline` | `--host lan` / `--tunnel` **вместе** с offline |
| LAN IP в `mobile/.env` (`EXPO_PUBLIC_API_URL`) | `127.0.0.1` / `localhost` в API URL |
| Телефон и ПК в одной Wi‑Fi; **VPN на телефоне выкл** | `expo login` «обязателен» (для offline не нужен) |
| `npm run start:go` | `expo start --tunnel`, ручной `--host lan` без offline |

## Важно: `npm run start:dev` ≠ весь проект

`start:dev` есть **только в `server/`** — поднимает API (nodemon, порт 4444).  
Сайт (`client`) и Expo (`mobile`) — отдельные команды.

## Одним махом (рекомендуется агенту)

Из **корня репо**:

```powershell
powershell -File scripts/start-local.ps1
```

Порядок: Mongo → API → Vite → Expo Go (`npm run start:go` = **offline**).

Перед повторным запуском: убить порты `4444` / `5173` / `8081` и при необходимости `mongod`.

## Порядок полного стека (4 терминала)

### 1. MongoDB

`start-mongo.cmd` в Cursor/PowerShell часто ломает кириллицу — **сразу PowerShell**:

```powershell
Start-Process "C:\Users\Izna\mongodb\extract\MongoDB\Server\8.2\bin\mongod.exe" `
  -ArgumentList "--replSet","rs0","--bind_ip","127.0.0.1","--port","27017",`
  "--dbpath","C:\Users\Izna\mongodb\data",`
  "--logpath","C:\Users\Izna\mongodb\log\mongod.log","--logappend" `
  -WindowStyle Hidden
```

Проверка: порт `27017` слушает. Лог: `C:\Users\Izna\mongodb\log\mongod.log`.

### 2. API (порт 4444)

```powershell
cd server
npm run start:dev
```

`.env` лежит в `server/`. В логе: `api.listening` / port `4444`.

### 3. Сайт (Vite, порт 5173)

```powershell
npm run dev --prefix client
```

Открыть: [http://127.0.0.1:5173](http://127.0.0.1:5173)

### 4. Мобильное приложение (Expo Go — канон)

```powershell
npm run start:go --prefix mobile
```

- QR / URL: `mobile/expo-lan-qr.png`, `mobile/expo-connect-url.txt`
- iPhone: Expo Go → Scan QR или Enter URL `exp://<LAN>:8081`
- Перед стартом сам соберёт `packages/shared-lib` (`prestart`)

## Быстрый чеклист

| Что | Команда / URL |
| --- | --- |
| Всё | `powershell -File scripts/start-local.ps1` |
| Mongo | PowerShell `mongod.exe …` → `:27017` |
| API | `cd server; npm run start:dev` → `:4444` |
| Web | `npm run dev --prefix client` → `:5173` |
| Mobile | `npm run start:go --prefix mobile` → QR `expo-lan-qr.png` (**offline**) |

## Остановка

- Ctrl+C в терминалах API / client / mobile.
- Mongo: `Stop-Process -Name mongod`.

## Типичные грабли

1. API без Mongo → сначала Mongo.
2. `npm install` только из **корня** репо.
3. VPN на телефоне → бандл не качается (`Failed to download remote update`).
4. Ethernet/Wi‑Fi Public в Windows → правила файрвола на Private; держи сеть **Private** или правила на все профили.
5. Деплой/прод — только [`SHPARGALKA-SERVER.md`](SHPARGALKA-SERVER.md).
