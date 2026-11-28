# iziBuy Mobile — шпаргалка запуска

> Полный roadmap: [`docs/clients/mobile-development.md`](../docs/clients/mobile-development.md)  
> Samsung / adb: [`docs/SAMSUNG-ANDROID-DEV.md`](docs/SAMSUNG-ANDROID-DEV.md)

## Перед каждым сеансом

1. ПК и телефон в **одной Wi‑Fi** (VPN off).
2. Узнать LAN IP ПК:

```powershell
ipconfig
# IPv4 Wi‑Fi, напр. 192.168.100.58
```

3. В `mobile/.env` — **LAN IP**, не `127.0.0.1`:

```env
EXPO_PUBLIC_API_URL=http://192.168.100.58:4444
```

4. Windows Firewall — разрешить **Node.js** на частной сети.

---

## Терминал 1 — API (обязательно)

```powershell
cd server
npm run start:dev
```

Проверка: `http://localhost:4444` открывается на ПК.

---

## Терминал 2 — Metro + Expo Go (рабочий способ)

```powershell
cd mobile
npm start
# кэш сломан → npm run start:go:clear
```

Скрипт `scripts/start-expo-go.mjs` сам:

1. читает `EXPO_PUBLIC_API_URL` из `.env`;
2. ставит `REACT_NATIVE_PACKAGER_HOSTNAME` = LAN host;
3. запускает `expo start --go --offline` (**не** мешать с `--lan`/`--tunnel`);
4. пишет `expo-connect-url.txt`, `expo-lan-qr.png`, `expo-go-connect.html`.

### Телефон

1. **Expo Go** SDK **54** (та же major, что в `package.json`).
2. ПК и телефон в **одной Wi‑Fi** (`192.168.100.x` и т.п.).
3. Скан QR из `mobile/expo-lan-qr.png` / `expo-go-connect.html`  
   или вручную: `exp://<LAN-IP>:8081` (пример `exp://192.168.100.164:8081`).

Sentry на Go всегда stub (`initMobileSentry.native.ts`).  
Нативный Sentry только если `EXPO_PUBLIC_SENTRY_NATIVE=1` (dev-client / store).

---

## Браузер (быстрый UI)

```powershell
cd mobile
npm run web
```

> Web не заменяет телефон: нет SecureStore, image-picker, expo-video.

---

## Dev client (когда Expo Go мало)

Нужны модули вне Expo Go → EAS / USB:

```powershell
npm run build:dev:android   # EAS APK
# или
npm run android:install     # USB + Android Studio
npm run start:dev           # Metro под dev client
```

| Команда                  | Для чего                                      |
| ------------------------ | --------------------------------------------- |
| `npm start` / `start:go` | **Expo Go** LAN offline (дефолт)              |
| `npm run start:go:clear` | то же + `--clear`                             |
| `npm run start:go:tunnel`| Expo Go через tunnel (медленно, запасной)     |
| `npm run start:dev`      | Metro для **dev client**                      |
| `npm run web`            | Браузер                                       |

---

## Если не работает

| Симптом                      | Что проверить                                                                 |
| ---------------------------- | ----------------------------------------------------------------------------- |
| API недоступен с телефона    | `.env` → LAN IP (не 127.0.0.1); server :4444; та же Wi‑Fi; firewall Node.js   |
| QR / «Something went wrong»  | `npm start` (не `--lan`+`--offline`); Expo Go 54; URL `exp://<LAN>:8081`      |
| Metro ругается на `--lan`    | Нельзя вместе: `--offline` и `--lan`/`--tunnel`/`--localhost`                 |
| USB/adb reverse              | Не нужен для LAN QR; reverse только если сознательно `127.0.0.1`              |
| Завис EAS upload             | VPN off; Node 20 LTS                                                          |
| `adb` не найден              | `%LOCALAPPDATA%\Android\Sdk\platform-tools` в PATH                            |

---

## Полезные команды

```powershell
cd mobile
npm run typecheck
npm run regression:wf72
npm run build:preview:android
```

Deep links на Samsung (нужен `adb`):

```powershell
cd mobile
.\scripts\wf72-adb-deep-links.ps1 -ProductId <id> -RaffleId <id> -UserId <id> -SellerId <id>
```
