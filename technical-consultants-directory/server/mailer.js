const fs = require('node:fs');
const path = require('node:path');
const nodemailer = require('nodemailer');

let envLoaded = false;

function loadDotEnvIfNeeded() {
  if (envLoaded) return;
  envLoaded = true;
  const envPath = path.join(__dirname, '..', '.env');
  if (!fs.existsSync(envPath)) return;
  try {
    const raw = fs.readFileSync(envPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (key && !(key in process.env)) {
        process.env[key] = val;
      }
    }
  } catch {
    // Ignore malformed .env read errors gracefully
  }
}

loadDotEnvIfNeeded();

function getSmtpConfig(getDbSettings) {
  loadDotEnvIfNeeded();
  const envUser = String(process.env.SMTP_USER || '').trim();
  const envPass = String(process.env.SMTP_PASS || '').trim();
  const dbCfg = typeof getDbSettings === 'function' ? (getDbSettings() || {}) : {};

  if (envUser && envPass) {
    const port = Number(process.env.SMTP_PORT || 465);
    const secure = process.env.SMTP_SECURE !== undefined
      ? String(process.env.SMTP_SECURE).toLowerCase() === 'true'
      : port === 465;
    return {
      source: 'env',
      host: String(process.env.SMTP_HOST || 'smtp.gmail.com').trim(),
      port,
      secure,
      user: envUser,
      pass: envPass,
      from: String(process.env.SMTP_FROM || `StackBridge <${envUser}>`).trim()
    };
  }

  const dbUser = String(dbCfg.user || '').trim();
  const dbPass = String(dbCfg.pass || '').trim();
  const port = Number(dbCfg.port || 465);
  const secure = dbCfg.secure !== undefined ? Boolean(dbCfg.secure) : port === 465;
  return {
    source: dbUser && dbPass ? 'database' : 'unconfigured',
    host: String(dbCfg.host || 'smtp.gmail.com').trim(),
    port,
    secure,
    user: dbUser,
    pass: dbPass,
    from: String(dbCfg.from || (dbUser ? `StackBridge <${dbUser}>` : 'StackBridge <no-reply@stackbridge.io>')).trim()
  };
}

function isTestRun() {
  return process.env.NODE_ENV === 'test' || String(process.env.DB_PATH || '').includes('test-directory');
}

async function sendOutboundEmail({ toEmail, toName, subject, html, getDbSettings, forceSend = false }) {
  if (!toEmail) {
    return { ok: false, skipped: true, reason: 'missing_recipient' };
  }
  if (!forceSend && isTestRun()) {
    return { ok: false, skipped: true, reason: 'test_mode' };
  }

  const cfg = getSmtpConfig(getDbSettings);
  if (!cfg.user || !cfg.pass) {
    return { ok: false, skipped: true, reason: 'smtp_not_configured' };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      auth: {
        user: cfg.user,
        pass: cfg.pass
      }
    });

    const cleanName = String(toName || '').replace(/["\r\n]/g, '').trim();
    const toHeader = cleanName ? `"${cleanName}" <${toEmail}>` : toEmail;

    const info = await transporter.sendMail({
      from: cfg.from,
      to: toHeader,
      subject,
      html
    });

    return {
      ok: true,
      skipped: false,
      messageId: info.messageId || '',
      response: info.response || 'Accepted by SMTP server'
    };
  } catch (err) {
    return {
      ok: false,
      skipped: false,
      error: err?.message || 'SMTP send failed'
    };
  }
}

module.exports = {
  getSmtpConfig,
  sendOutboundEmail
};
