# Локальный стек Gitorg — ровно docs/deploy/SHPARGALKA-LOCAL.md
# Expo Go: только npm run start:go → --go --offline (канон, iPhone OK 2026-12-02)
# Запуск из корня репо:  powershell -File scripts/start-local.ps1
$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
if (-not (Test-Path (Join-Path $RepoRoot "server\package.json"))) {
  $RepoRoot = (Get-Location).Path
}

$Mongod = "C:\Users\Izna\mongodb\extract\MongoDB\Server\8.2\bin\mongod.exe"
$DbPath = "C:\Users\Izna\mongodb\data"
$LogPath = "C:\Users\Izna\mongodb\log\mongod.log"

function Test-Port([int]$Port) {
  return [bool](netstat -ano | Select-String ":$Port\s+.*LISTENING")
}

Write-Host "=== 1/4 Mongo :27017 ===" -ForegroundColor Cyan
if (Get-Process mongod -ErrorAction SilentlyContinue) {
  Write-Host "Mongo уже запущена"
} elseif (-not (Test-Path $Mongod)) {
  throw "Нет mongod: $Mongod (см. SHPARGALKA-LOCAL.md)"
} else {
  New-Item -ItemType Directory -Force -Path (Split-Path $DbPath), (Split-Path $LogPath) | Out-Null
  Start-Process $Mongod `
    -ArgumentList "--replSet","rs0","--bind_ip","127.0.0.1","--port","27017",`
    "--dbpath",$DbPath,"--logpath",$LogPath,"--logappend" `
    -WindowStyle Hidden
  Start-Sleep -Seconds 2
}
if (-not (Test-Port 27017)) { throw "Mongo не слушает 27017" }
Write-Host "OK 127.0.0.1:27017"

Write-Host "=== 2/4 API :4444 ===" -ForegroundColor Cyan
if (Test-Port 4444) {
  Write-Host "API уже на :4444"
} else {
  Start-Process powershell -WorkingDirectory (Join-Path $RepoRoot "server") `
    -ArgumentList "-NoExit","-Command","npm run start:dev"
  for ($i = 0; $i -lt 40; $i++) {
    if (Test-Port 4444) { break }
    Start-Sleep -Seconds 1
  }
}
if (-not (Test-Port 4444)) { throw "API не поднялся на :4444" }
Write-Host "OK http://127.0.0.1:4444"

Write-Host "=== 3/4 Web :5173 ===" -ForegroundColor Cyan
if (Test-Port 5173) {
  Write-Host "Vite уже на :5173"
} else {
  Start-Process powershell -WorkingDirectory (Join-Path $RepoRoot "client") `
    -ArgumentList "-NoExit","-Command","npm run dev"
  for ($i = 0; $i -lt 40; $i++) {
    if (Test-Port 5173) { break }
    Start-Sleep -Seconds 1
  }
}
if (-not (Test-Port 5173)) { throw "Vite не поднялся на :5173" }
Write-Host "OK http://127.0.0.1:5173"

Write-Host "=== 4/4 Expo Go :8081 ===" -ForegroundColor Cyan
if (Test-Port 8081) {
  Write-Host "Expo уже на :8081 — если QR мёртвый, закрой Metro и перезапусти: npm run start:go --prefix mobile"
} else {
  Start-Process powershell -WorkingDirectory (Join-Path $RepoRoot "mobile") `
    -ArgumentList "-NoExit","-Command","npm run start:go"
  for ($i = 0; $i -lt 60; $i++) {
    if (Test-Port 8081) { break }
    Start-Sleep -Seconds 1
  }
}
if (-not (Test-Port 8081)) { throw "Expo не поднялся на :8081" }

$QrUrl = "e:\coding\molhaAptekaFullStackApp\mobile\expo-connect-url.txt"
if (Test-Path (Join-Path $RepoRoot "mobile\expo-connect-url.txt")) {
  $QrUrl = Join-Path $RepoRoot "mobile\expo-connect-url.txt"
}
Write-Host "OK Expo"
if (Test-Path $QrUrl) { Write-Host ("QR URL: " + (Get-Content $QrUrl -Raw).Trim()) }
Write-Host "QR PNG: mobile/expo-lan-qr.png"
Write-Host "Готово." -ForegroundColor Green
