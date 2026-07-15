require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const fetch = require('node-fetch');
const FormData = require('form-data');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
const allowedOrigins = process.env.ALLOWED_ORIGINS 
  ? process.env.ALLOWED_ORIGINS.split(',').filter(Boolean) 
  : ['*'];

app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve static frontend files with UTF-8 encoding
app.use(express.static(path.join(__dirname, 'public'), {
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.html') || filePath.endsWith('.css') || filePath.endsWith('.js')) {
      res.setHeader('Content-Type', (filePath.endsWith('.css') ? 'text/css' : filePath.endsWith('.js') ? 'application/javascript' : 'text/html') + '; charset=utf-8');
    }
  }
}));

// Multer config for screenshot uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, 'uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const ext = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mime = allowedTypes.test(file.mimetype);
    if (ext || mime) cb(null, true);
    else cb(new Error('Only image files are allowed'));
  }
});

// Telegram notification function
async function sendToTelegram(data) {
  const token = process.env.BOT_TOKEN;
  const chatId = process.env.CHAT_ID;

  if (!token || !chatId || token.includes('your_telegram_bot_token_here')) {
    console.error('Telegram credentials not configured.');
    return null;
  }

  const dbVersion = data.db_version || '-';
  const username = data.username || '-';
  const role = data.user_role || '-';
  const interfaceName = data.interface_name || '-';
  const errorText = data.error_text || '-';
  const errorTime = data.error_time || '-';
  const actionsSequence = data.actions_sequence || '-';
  const additionalInfo = data.additional_info || '-';
  const screenshotPaths = data.screenshot_paths || [];

  // Format datetime for display
  let formattedTime = errorTime;
  if (errorTime) {
    try {
      const d = new Date(errorTime);
      if (!isNaN(d.getTime())) {
        formattedTime = d.toLocaleString('ru-RU', {
          day: '2-digit', month: '2-digit', year: 'numeric',
          hour: '2-digit', minute: '2-digit'
        });
      }
    } catch (e) { /* keep original */ }
  }

  let caption = `\uD83D\uDD34 <b>Заявка об ошибке в ITSM</b>\n\n`;
  caption += `\uD83D\uDCE5 <b>Информация о системе:</b>\n`;
  caption += `   \uD83D\uDBB7 Версия БД: ${dbVersion}\n`;
  caption += `   \uD83D\uDC64 Пользователь: ${username}\n`;
  caption += `   \uD83D\uDCB4 Роль: ${role}\n\n`;
  caption += `\uD83D\uDDA5\uFE0F <b>Интерфейс:</b>\n`;
  caption += `   ${interfaceName}\n\n`;
  caption += `\uD83D\uDD52 <b>Время ошибки:</b>\n`;
  caption += `   ${formattedTime}\n\n`;
  caption += `\u274C <b>Текст ошибки:</b>\n`;
  caption += `   ${errorText}\n\n`;
  caption += `\uD83D\uDCCB <b>Последовательность действий:</b>\n`;
  caption += `   ${actionsSequence}\n\n`;
  caption += `\uD83D\uDD1F <b>Доп. информация:</b>\n`;
  caption += `   ${additionalInfo || 'Не указана'}\n`;

  const url = `https://api.telegram.org/bot${token}/sendMessage`;

  try {
    const msgResponse = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: caption,
        parse_mode: 'HTML'
      })
    });

    const msgData = await msgResponse.json();
    const messageId = msgData.result?.message_id;

    if (screenshotPaths.length > 0) {
      for (const screenshotPath of screenshotPaths) {
        if (fs.existsSync(screenshotPath)) {
          const form = new FormData();
          form.append('chat_id', chatId);
          form.append('photo', fs.createReadStream(screenshotPath));
          if (messageId) {
            form.append('reply_to_message_id', messageId);
          }
          await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, {
            method: 'POST',
            headers: form.getHeaders(),
            body: form
          });
        }
      }
    }

    return { success: true, messageId };
  } catch (error) {
    console.error('Telegram error:', error.message);
    return null;
  }
}

// API endpoint to submit form
app.post('/api/submit', upload.array('screenshots', 5), async (req, res) => {
  try {
    const {
      db_version,
      username,
      user_role,
      interface_name,
      error_text,
      error_time,
      actions_sequence,
      additional_info
    } = req.body;

    const errors = [];
    if (!db_version) errors.push('Укажите версию базы данных');
    if (!username) errors.push('Укажите имя пользователя');
    if (!interface_name) errors.push('Укажите интерфейс');
    if (!error_text) errors.push('Укажите текст ошибки');
    if (!error_time) errors.push('Укажите время ошибки');
    if (!actions_sequence) errors.push('Укажите последовательность действий');

    if (errors.length > 0) {
      return res.status(400).json({ success: false, errors });
    }

    const screenshotPaths = req.files ? req.files.map(f => f.path) : [];

    const formData = {
      db_version,
      username,
      user_role: user_role || 'Главный диспетчер',
      interface_name,
      error_text,
      error_time,
      actions_sequence,
      additional_info: additional_info || '',
      screenshot_paths: screenshotPaths,
      submitted_at: new Date().toISOString(),
      ip_address: req.ip
    };

    const telegramResult = await sendToTelegram(formData);

    // Save logs
    const logDir = path.join(__dirname, 'logs');
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }
    const logFile = path.join(logDir, `reports-${new Date().toISOString().split('T')[0]}.json`);
    const logEntry = { ...formData, screenshot_paths: screenshotPaths.map(p => path.basename(p)) };
    
    let reports = [];
    if (fs.existsSync(logFile)) {
      reports = JSON.parse(fs.readFileSync(logFile, 'utf8'));
    }
    reports.push(logEntry);
    fs.writeFileSync(logFile, JSON.stringify(reports, null, 2));

    res.json({
      success: true,
      message: 'Заявка успешно создана!',
      sent_to_telegram: !!telegramResult
    });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ success: false, message: 'Произошла ошибка при отправке' });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`\uD83D\uDE80 Server running on port ${PORT}`);
});
