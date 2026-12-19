# Запуск Eternity на Render (Mini App + Python-бот)

## 1. Безопасность (обязательно перед запуском)
Поскольку старый токен был отправлен в чат, сначала перевыпустите его в **@BotFather**:
1. Отправьте `@BotFather` команду `/revoke`
2. Выберите вашего бота и получите новый токен
3. Никогда не сохраняйте токен в коде или на GitHub — добавляйте его только в переменные окружения Render

## 2. Рекомендуемый вариант: один сервис через Docker (один URL для всего)
Этот вариант раздаёт и витрину Mini App, и API, и Telegram webhook с одного адреса (например, `https://eternity-shop.onrender.com`):

1. Залейте весь репозиторий на GitHub (включая `Dockerfile`, `.dockerignore`, `backend/`, `src/`, `public/`, `render.yaml`).
2. В существующем сервисе Render откройте **Settings → Language / Runtime** и выберите **Docker** (или создайте **Blueprint** из `render.yaml`).
3. Проверьте переменные окружения (**Environment**):
   - `TELEGRAM_BOT_TOKEN` = ваш **новый** токен из `@BotFather`
   - `ADMIN_TELEGRAM_ID` = ваш Telegram ID (число)
   - `MINI_APP_URL` = ваш Render URL, например `https://eternity-shop.onrender.com`
   - `WEBHOOK_SECRET` = длинная случайная строка
   - `DATABASE_PATH` = `data/eternity.sqlite3`
4. Нажмите **Manual Deploy → Deploy latest commit**.

*(Альтернатива без Docker: оставить бэкенд как `Python 3`, а фронтенд выложить отдельным **Static Site** с Build Command `npm run build`, Publish Directory `dist` и переменной `VITE_API_BASE_URL=https://eternity-shop.onrender.com`, после чего указать URL Static Site в `MINI_APP_URL` и в `@BotFather`.)*

## 3. Подключение webhook к боту
После деплоя откройте в браузере (подставив свои значения):
```
https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/setWebhook?url=https://<ВАШ-RENDER-URL>/webhook/telegram&secret_token=<WEBHOOK_SECRET>
```

## 4. Как начислить звёзды только себе
- Напишите своему боту в личку команду:
  `/addstars 5000`
- Команда работает **строго только для `ADMIN_TELEGRAM_ID`** и не отображается другим пользователям.
- Также доступны команды `/start` (кнопка открытия магазина) и `/balance`.
