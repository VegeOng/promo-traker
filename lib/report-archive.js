// lib/report-archive.js
// 把 AI 总监的报告存进 Supabase 的 ai_reports 表，让 Claude Duet 每天读取。
//
// 需要在 Vercel 加环境变量 SUPABASE_SERVICE_ROLE_KEY（Supabase → Project Settings → API Keys
// 里的 service_role / secret key）。这把钥匙只放在 Vercel，不要写进代码，因为这个仓库是公开的。
// 没设这把钥匙或存档失败时，只记 log，Telegram 照常发送。
//
// Telegram 开关：在 Vercel 加环境变量 VEGE_TELEGRAM_OFF=true，就不再发给 vege 的 Telegram，
// 其他收件人（TELEGRAM_CHAT_ID_2）照常收到。删掉这个变量或改成 false 就恢复。

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://wjhgezvrxlhpexocfsea.supabase.co';

// 马来西亚日期（UTC+8），格式 YYYY-MM-DD
function mytDate(d = new Date()) {
  return new Date(d.getTime() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

async function saveReport({ director, reportType, source, content, reportDate }) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) {
    console.warn('[report-archive] 没有设置 SUPABASE_SERVICE_ROLE_KEY，跳过存档');
    return false;
  }
  try {
    const headers = { apikey: key, 'Content-Type': 'application/json', Prefer: 'return=minimal' };
    // 旧式 service_role 钥匙是 JWT（eyJ 开头），要放 Authorization；新式 sb_secret_ 钥匙只放 apikey
    if (key.startsWith('eyJ')) headers.Authorization = `Bearer ${key}`;
    const r = await fetch(`${SUPABASE_URL}/rest/v1/ai_reports`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        director,
        report_type: reportType,
        source,
        content,
        report_date: reportDate || mytDate(),
      }),
    });
    if (!r.ok) {
      console.warn(`[report-archive] 存档失败 ${r.status}: ${await r.text()}`);
      return false;
    }
    console.log(`[report-archive] 已存档 ${director} ${reportType}`);
    return true;
  } catch (e) {
    console.warn('[report-archive] 存档失败:', e.message);
    return false;
  }
}

function vegeTelegramOff() {
  return String(process.env.VEGE_TELEGRAM_OFF || '').toLowerCase() === 'true';
}

module.exports = { saveReport, vegeTelegramOff, mytDate };
