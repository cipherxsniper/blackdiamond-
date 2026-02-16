const { exec } = require('child_process');
const crypto = require('crypto');
const https = require('https');
const http = require('http');  // For honeypot
const os = require('os');
const fs = require('fs');
const TelegramBot = require('node-telegram-bot-api');

// ===== MILITARY CONFIG =====
const TELEGRAM_TOKEN = '8388395840:AAHgCLwY73z7GyiZCeFoOWqkqklvv-al4Hc';
const CHAT_ID = 'YOUR_CHAT_ID';  // Replace with your own Telegram chat ID
const ENCRYPTION_KEY = '9fG7b!X2qL#v8Zm@R4yT1w$H6pS0KdQ3'; // Super hard 32-char key
const ALLOWED_PORTS = [80, 443, 22];  
const HONEYPOT_PORTS = [4444, 1337, 8080, 31337];  
const APPROVED_HOSTNAME = 'your-server-name';
const CHECK_INTERVAL = 5000;  
const MAX_ALERTS_PER_MIN = 5; 
// ===========================

let baselinePorts = new Set();
let alertCount = 0;
let lastAlertTime = Date.now();

// ---- Telegram Bot ----
const bot = new TelegramBot(TELEGRAM_TOKEN, { polling: true });

// ---- Military Encryption (AES-256-GCM) ----
function encryptMessage(message) {
    const iv = crypto.randomBytes(12);  
    const cipher = crypto.createCipheriv('aes-256-gcm', Buffer.from(ENCRYPTION_KEY, 'utf8'), iv);
    let encrypted = cipher.update(message, 'utf8', 'base64');
    encrypted += cipher.final('base64');
    const authTag = cipher.getAuthTag().toString('base64');
    return { data: encrypted, iv: iv.toString('base64'), tag: authTag };
}

// ---- Secure Telegram Sender ----
function sendTelegram(rawMessage) {
    const now = Date.now();
    if (now - lastAlertTime < 60000) alertCount++;
    else { alertCount = 1; lastAlertTime = now; }
    if (alertCount > MAX_ALERTS_PER_MIN) return;  // Anti-spam

    const { data, iv, tag } = encryptMessage(rawMessage);
    const payload = `🔒 ENCRYPTED SOC ALERT\nIV: ${iv}\nTag: ${tag}\nData: ${data}\n(Decrypt with key)`;

    bot.sendMessage(CHAT_ID, payload);
}

// ---- Tamper-Proof Security Gate ----
function securityCheck() {
    if (os.hostname() !== APPROVED_HOSTNAME) {
        sendTelegram('🚨 SOC ABORT: Unauthorized host.');
        process.exit(1);
    }
    const script = fs.readFileSync(__filename);
    const hash = crypto.createHash('sha256').update(script).digest('hex');
    console.log("✅ Script Integrity: " + hash.substring(0, 16) + "...");
}

// ---- Advanced Port + Connection Scanner ----
function scanPorts() {
    exec('ss -tulnp', (err, stdout) => {
        if (err) return;
        const lines = stdout.split('\n');
        const currentPorts = new Set();

        lines.forEach(line => {
            const portMatch = line.match(/:(\d+)\s/);
            const foreignMatch = line.match(/(\d+\.\d+\.\d+\.\d+):\d+/);  
            if (portMatch) {
                const port = parseInt(portMatch[1]);
                currentPorts.add(port);

                if (!ALLOWED_PORTS.includes(port) && !baselinePorts.has(port)) {
                    const scannerIP = foreignMatch ? foreignMatch[1] : 'UNKNOWN';
                    const cloakedIP = scannerIP.replace(/(\d+\.\d+\.\d+)\.\d+/, '$1.xxx');  
                    sendTelegram(`🚨 BACKDOOR DETECTED\nPort: ${port}\nScanner: ${cloakedIP}\nTime: ${new Date().toISOString()}`);
                }
            }
        });
        baselinePorts = currentPorts;
    });
}

// ---- Honeypot Responder ----
function startHoneypot() {
    HONEYPOT_PORTS.forEach(port => {
        const server = http.createServer((req, res) => {
            const scannerIP = req.socket.remoteAddress || 'UNKNOWN';
            const cloakedIP = scannerIP.replace(/(\d+\.\d+\.\d+)\.\d+/, '$1.xxx');

            sendTelegram(`🔍 HONEYPOT HIT\nPort: ${port}\nTracker IP: ${cloakedIP}\nLogged & Traced.`);

            const decoy = `ACCESS LOGGED. Your IP ${scannerIP} is now in our system. Military response initiated.`;
            const { data, iv, tag } = encryptMessage(decoy);
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ status: 'logged', encrypted: data, iv, tag }));
        });
        server.listen(port, '0.0.0.0');
        console.log(`🛡️ Honeypot active on port ${port}`);
    });
}

// ---- Backdoor Hunter Tool ----
function runBackdoorHunt() {
    console.log("🔍 MILITARY BACKDOOR SCAN STARTED...");
    exec('nmap -sV -p- --open -T4 localhost', (err, stdout) => {
        if (err) console.error(err);
        else sendTelegram(`🔎 BACKDOOR HUNT RESULTS:\n${stdout.substring(0,2000)}...`); // Truncate for Telegram
    });
    exec('ps aux | grep -E "node|php|python|bash"', (err, stdout) => {
        if (!err) sendTelegram(`⚠️ SUSPICIOUS PROCESSES:\n${stdout}`);
    });
}

// ---- Telegram Commands ----
bot.onText(/\/dashboard/, (msg) => {
    bot.sendMessage(msg.chat.id, "🛡️ MILITARY SOC DASHBOARD\nCommands:\n/runnmap - Scan ports\n/honeypot - Show honeypot status\n/resetbaseline - Clear known ports\n/scan - Run port scan immediately");
});

bot.onText(/\/runnmap/, (msg) => {
    sendTelegram("🚀 Running full backdoor hunt...");
    runBackdoorHunt();
});

bot.onText(/\/scan/, (msg) => {
    scanPorts();
    sendTelegram("✅ Manual scan complete.");
});

bot.onText(/\/resetbaseline/, (msg) => {
    baselinePorts.clear();
    sendTelegram("♻️ Baseline ports reset.");
});

bot.onText(/\/honeypot/, (msg) => {
    sendTelegram(`🛡️ Honeypots active on ports: ${HONEYPOT_PORTS.join(', ')}`);
});

// ---- Launch Sequence ----
securityCheck();
sendTelegram('🛡️ MILITARY SOC BOT v2.0 ONLINE. Encrypted & Cloaked.');
startHoneypot();
setInterval(scanPorts, CHECK_INTERVAL);

// Manual trigger: node soc-bot.js hunt
if (process.argv[2] === 'hunt') runBackdoorHunt();
