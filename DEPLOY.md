# 🚀 Инструкция по деплою на Render.com

## Готово к деплою!

Весь проект теперь в **корне репозитория** — никаких вложенных папок.

### Структура:
```
AgnesCode/
├── server.js          ← бэкенд + отдаёт фронтенд
├── public/            ← фронтенд (HTML/CSS/JS)
├── package.json       ← зависимости
├── .env.example       ← пример конфигурации
├── .gitignore
└── render.yaml        ← конфиг для Render
```

---

## ШАГ 1: Закоммить и push на GitHub

```bash
cd C:\Users\DVcAlekseev\Documents\AgnesCode
git add .
git commit -m "fix: deploy structure for Render"
git push origin main
```

⚠️ **ВАЖНО:** Файл `.env` НЕ должен попадать в git — он в `.gitignore`.

---

## ШАГ 2: Настрой Render

1. Зайди на [render.com](https://render.com)
2. **New + → Web Service**
3. Выбери репозиторий `deniskaAlexeev/ITSM`
4. Настройки:
   - **Name**: `itsm-errors` (или любое другое)
   - **Root Directory**: оставь **пустым** (корень репо)
   - **Environment**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `node server.js`
5. **Environment Variables**:
   - `BOT_TOKEN` = `123456789:ABCdefGHI...` (твой токен)
   - `CHAT_ID` = `123456789` (твой ID)
   - `NODE_ENV` = `production`
6. Нажми **Create Web Service**

---

## ШАГ 3: Проверь

Через 2-3 минуты сайт будет доступен по адресу:
```
https://itsm-errors.onrender.com
```

Проверь:
- `https://itsm-errors.onrender.com/api/health` → должно вернуть `{"status":"ok"}`
- Открой главную страницу и отправь тестовую заявку

---

## Если снова ошибка "Root directory does not exist"

Значит Render всё равно ищет папку `backend`. В настройках сервиса на Render:
1. Зайди в **Settings**
2. **Root Directory** — оставь **пустым** (не `backend`)
3. Сохрани и сделай **Manual Deploy**
