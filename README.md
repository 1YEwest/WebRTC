# WebRTC Call

Десктопное приложение для видеозвонков через WebRTC. Веб-интерфейс собран на React + Vite
и упакован в Electron; установщик для Windows собирается через NSIS.

- **Приложение:** WebRTC Call
- **Автор:** E16IR
- **Платформа:** Windows 10/11 (x64)
- **Репозиторий:** https://github.com/1YEwest/WebRTC

## Установка

Скачайте `WebRTC-Call-Setup-<version>.exe` со страницы
[Releases](https://github.com/1YEwest/WebRTC/releases) и запустите установщик.
Приложение установится в отдельную папку и создаст ярлыки в меню «Пуск» и на рабочем столе.

## Разработка

```bash
npm install
npm run dev        # веб-версия в браузере
npm run build      # сборка веб-интерфейса в dist/
npm run electron   # запуск Electron поверх собранного dist/
```

Для запуска Electron с горячей перезагрузкой Vite:

```bash
npm run dev
ELECTRON_START_URL=http://localhost:5173 npm run electron
```

## Сборка установщика

Установщик Windows (NSIS) собирается автоматически в GitHub Actions при пуше тега:

```bash
git tag v1.0.0
git push origin v1.0.0
```

Готовый `.exe` появится в разделе **Releases**. Локальная сборка на Windows/macOS с Wine:

```bash
npm run dist:win
```

## Структура

- `src/` — React-интерфейс и WebRTC-логика
- `electron/main.cjs` — главный процесс Electron, окно и разрешения на камеру/микрофон
- `build/` — иконка приложения (`.ico`, `.png`)
- `.github/workflows/release.yml` — сборка NSIS-установщика и публикация релиза
