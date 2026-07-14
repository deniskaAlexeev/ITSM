# 📋 Заявка на ошибку в ITSM

Система сбора заявок об ошибках в ITSM-системе с уведомлениями через Telegram.

## 📁 Структура проекта

```
├── frontend/           # Статический фронтенд (GitHub Pages)
│   ├── index.html      # Главная страница с формой
│   ├── styles.css      # Стили
│   └── app.js          # Клиентская логика
├── backend/            # Node.js бэкенд (Render / Railway / VPS)
│   ├── server.js       # Express-сервер
│   ├── package.json    # Зависимости
│   └── .env.example    # Пример конфигурации
└── README.md
```

## 🚀 Быстрый старт

### 1. Настройка Telegram-бота

1. Откройте [@BotFather](https://t.me/BotFather) в Telegram
2. Отправьте `/newbot`, следуйте инструкциям
3. Получите **API Token** (например: `123456789:ABCdefGHIjklMNOpqrsTUVwxyz`)
4. Откройте [@userinfobot](https://t.me/userinfobot) и отправьте `/my_id`
5. Получите ваш **Chat ID** (например: `123456789`)

### 2. Настройка бэкенда

```bash
cd backend
npm install

# Создайте файл .env
cp .env.example .env

# Заполните .env:
# BOT_TOKEN=ваш_токен_от_BotFather
# CHAT_ID=ваш_chat_id
```

### 3. Запуск локально

```bash
cd backend
npm start
# Сервер запустится на http://localhost:3000
```

Откройте `http://localhost:3000` в браузере.

---

## 🌐 Деплой

### Фронтенд — GitHub Pages

1. Создайте новый репозиторий на GitHub
2. Загрузите папку `frontend/` в репозиторий
3. Перейдите в **Settings → Pages → Source: main branch → / (root)**
4. Ваш сайт будет доступен по адресу: `https://ваш-пользователь.github.io/имя-репозитория/`

### Бэкенд — Render.com (бесплатно)

1. Создайте аккаунт на [render.com](https://render.com)
2. Подключите ваш GitHub-репозиторий
3. Нажмите **New + → Web Service**
4. Настройте:
   - **Name**: itsm-error-backend
   - **Root Directory**: `backend`
   - **Build Command**: `cd backend && npm install`
   - **Start Command**: `cd backend && npm start`
5. Добавьте переменные окружения:
   - `BOT_TOKEN` = ваш токен бота
   - `CHAT_ID` = ваш chat ID
   - `PORT` = `3000`
6. Нажмите **Create Web Service**

### Обновление URL фронтенда

После деплоя бэкенда, замените в `frontend/app.js` строку:

```javascript
const response = await fetch('/api/submit', {
```

на:

```javascript
const response = await fetch('https://ваш-бэкенд.onrender.com/api/submit', {
```

Или настройте CORS и используйте относительный путь, если фронтенд и бэкенд на одном домене.

---

## 🔧 Переменные окружения (.env)

```env
BOT_TOKEN=123456789:ABCdefGHIjklMNOpqqrsTUVwxyz
CHAT_ID=123456789
PORT=3000
```

## 📝 Что приходит в Telegram

При каждой отправке формы приходит красиво оформленное сообщение:

```
🔴 НОВАЯ ЗАЯВКА: Ошибка в ITSM

━━━━━━━━━━━━━━━━━━
📋 Информация о системе:
   БД: 26-27
   Пользователь: Иванов И.И.
   Роль: Главный диспетчер

🖥 Интерфейс:
   Панель управления

⏰ Время ошибки:
   2026-07-14 15:30

❌ Текст ошибки:
   [полный текст ошибки]

🔄 Последовательность действий:
   [описание шагов]

━━━━━━━━━━━━━━━━━━
ℹ️ Доп. информация:
   [дополнительные детали]
```

+ скриншоты ошибок (если прикреплены).

## 🛠 Технологии

- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Backend**: Node.js, Express.js
- **Notifications**: Telegram Bot API
- **Deployment**: GitHub Pages + Render / Railway / любой хостинг с Node.js

## 📄 Лицензия

MIT
"# ITSM" 
