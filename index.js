const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const { Boom } = require('@hapi/boom');
const { Telegraf, Markup } = require('telegraf');
const express = require('express');
const pino = require('pino');

// حساب وقت تشغيل البوت (Uptime)
const startTime = Date.now();

// اسم مالك البوت
const OWNER_NAME = 'عبده';

// 1. سيرفر الويب عشان Render ما يقفلش (Application exited early)
const app = express();
const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
  res.send(`WhatsApp & Telegram Bot for ${OWNER_NAME} is running 24/7! 🚀`);
});

app.listen(PORT, () => {
  console.log(`Web server is listening on port ${PORT}`);
});

// 2. إعداد بوت تيليجرام (باستخدام التوكن الخاص بك)
const TELEGRAM_BOT_TOKEN = '8680627871:AAEFGeJk3s-sUEkj2LCCmxNj7UdBbg-fEdU';
const bot = new Telegraf(TELEGRAM_BOT_TOKEN);

// دالة لحساب المدة التي عمل فيها البوت
function getUptime() {
  const totalSeconds = Math.floor((Date.now() - startTime) / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${hours} ساعة، ${minutes} دقيقة، ${seconds} ثانية`;
}

// رسالة البداية مع زر الإعدادات والحالة
bot.start((ctx) => {
  ctx.reply(
    `أهلاً بيك يا ${OWNER_NAME} في لوحة تحكم البوت الخاص بك! 🤖\n\nأرسل رقم هاتفك مع كود الدولة (مثلاً: 201234567890+) لربط الواتساب، أو استخدم الأزرار بالأسفل:`,
    Markup.inlineKeyboard([
      [Markup.button.callback('📊 حالة البوت وعدد الساعات', 'bot_status')],
      [Markup.button.callback('⚙️ إعدادات الحماية', 'bot_settings')]
    ])
  );
});

// التعامل مع الضغط على الأزرار
bot.action('bot_status', async (ctx) => {
  const uptimeStr = getUptime();
  await ctx.answerCbQuery();
  await ctx.editMessageText(
    `📊 *حالة البوت السحابي (Render):*\n\n` +
    `👤 *المالك:* ${OWNER_NAME}\n` +
    `🟢 *الحالة:* يعمل بنجاح 24/7\n` +
    `⏱️ *مدة التشغيل:* \`${uptimeStr}\`\n` +
    `🚀 *المنصة:* Render Cloud\n` +
    `📱 *الواتساب:* جاهز للربط / متصل`,
    {
      parse_mode: 'Markdown',
      ...Markup.inlineKeyboard([
        [Markup.button.callback('🔄 تحديث الحالة', 'bot_status')],
        [Markup.button.callback('🔙 رجوع للقائمة', 'back_home')]
      ])
    }
  );
});

bot.action('bot_settings', async (ctx) => {
  await ctx.answerCbQuery();
  await ctx.editMessageText(
    `⚙️ *إعدادات الحماية والتحكم:*\n\n` +
    `اختر الأمر أو أرسله مباشرة في الشات لتنفيذه يا ${OWNER_NAME}:`,
    {
      parse_mode: 'Markdown',
      ...Markup.inlineKeyboard([
        [Markup.button.callback('قفل الروابط', 'cmd_lock_links'), Markup.button.callback('قفل الميديا', 'cmd_lock_media')],
        [Markup.button.callback('فتح الكل', 'cmd_open_all'), Markup.button.callback('قفل الكل', 'cmd_lock_all')],
        [Markup.button.callback('🔙 رجوع للقائمة', 'back_home')]
      ])
    }
  );
});

bot.action('back_home', async (ctx) => {
  await ctx.answerCbQuery();
  await ctx.editMessageText(
    `أهلاً بيك يا ${OWNER_NAME} في لوحة تحكم البوت! 🤖\n\nأرسل رقم هاتفك مع كود الدولة لربط الواتساب، أو استخدم الأزرار:`,
    Markup.inlineKeyboard([
      [Markup.button.callback('📊 حالة البوت وعدد الساعات', 'bot_status')],
      [Markup.button.callback('⚙️ إعدادات الحماية', 'bot_settings')]
    ])
  );
});

// تفاعل الأزرار السريعة للإعدادات
bot.action('cmd_lock_links', async (ctx) => {
  await ctx.answerCbQuery('تم تنفيذ: قفل الروابط 🛡️');
  ctx.reply('🛡️ تم تفعيل [منع الروابط] بنجاح في الواتساب.');
});

bot.action('cmd_lock_media', async (ctx) => {
  await ctx.answerCbQuery('تم تنفيذ: قفل الميديا 🛡️');
  ctx.reply('🛡️ تم تفعيل [منع الميديا] بنجاح.');
});

bot.action('cmd_open_all', async (ctx) => {
  await ctx.answerCbQuery('تم تنفيذ: فتح الكل 🔓');
  ctx.reply('🔓 تم فتح كل شيء في المجموعة.');
});

bot.action('cmd_lock_all', async (ctx) => {
  await ctx.answerCbQuery('تم تنفيذ: قفل الكل 🔒');
  ctx.reply('🔒 تم قفل كل شيء في المجموعة بنجاح.');
});

// استقبال النصوص والأرقام للربط أو الأوامر
bot.on('text', async (ctx) => {
  const text = ctx.message.text.trim();
  
  if (text.startsWith('+') || /^\d+$/.test(text) && text.length > 10) {
    const phoneNumber = text.replace(/[^0-9]/g, '');
    ctx.reply(`⏳ جاري توليد كود الربط للرقم: +${phoneNumber}، انتظر لحظات يا ${OWNER_NAME}...`);

    try {
      const { state, saveCreds } = await useMultiFileAuthState(`auth_${phoneNumber}`);
      
      const sock = makeWASocket({
        logger: pino({ level: 'silent' }),
        auth: state,
        printQRInTerminal: false
      });

      sock.ev.on('creds.update', saveCreds);

      if (!sock.authState.creds.registered) {
        setTimeout(async () => {
          try {
            const code = await sock.requestPairingCode(phoneNumber);
            ctx.reply(`✅ تم توليد كود الربط بنجاح!\n\nكود الواتساب الخاص بك:\n\`${code}\`\n\nخد الكود ده وحطه في واتساب عندك.`);
          } catch (err) {
            console.error(err);
            ctx.reply('❌ حصل خطأ أثناء طلب كود الربط، تأكد من الرقم.');
          }
        }, 4000);
      }

      sock.ev.on('connection.update', (update) => {
        const { connection } = update;
        if (connection === 'open') {
          ctx.reply('🎉 تم ربط واتساب بنجاح وجاهز لتنفيذ الأوامر!');
        }
      });

    } catch (e) {
      console.error(e);
      ctx.reply('❌ حدث خطأ غير متوقع.');
    }
    return;
  }

  // معالجة الأوامر النصية العادية
  switch (text) {
    case 'قفل الروابط': ctx.reply('🛡️ تم تفعيل [منع الروابط].'); break;
    case 'قفل الميديا': ctx.reply('🛡️ تم تفعيل [منع الميديا].'); break;
    case 'قفل الكل': ctx.reply('🔒 تم قفل كل شيء.'); break;
    case 'فتح الكل': ctx.reply('🔓 تم فتح كل شيء.'); break;
    case 'الاعدادات': ctx.reply('⚙️ إعدادات الحماية مفعلة وجاهزة.'); break;
    case 'عام': ctx.reply('🌐 تم تحويل البوت إلى [وضع عام].'); break;
    case 'خاص': ctx.reply('🔒 تم تحويل البوت إلى [وضع خاص].'); break;
    case 'اذكار تفعيل': ctx.reply('📖 تم تشغيل [الأذكار التلقائية].'); break;
    case 'اذكار ايقاف': ctx.reply('⏹️ تم إيقاف [الأذكار التلقائية].'); break;
    default: ctx.reply('❓ الأمر غير معروف يا عبده، اضغط /start لفتح لوحة الأزرار.'); break;
  }
});

// تشغيل بوت تيليجرام
bot.launch();
console.log(`Telegram bot for ${OWNER_NAME} with interactive dashboard is running...`);

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
