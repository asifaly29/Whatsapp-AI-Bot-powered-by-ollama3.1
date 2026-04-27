const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const axios = require('axios');

// ─────────────────────────────────────────
//  CONFIGURATION  (edit these!)
// ─────────────────────────────────────────
const CONFIG = {
  // Your Ollama model name
  model: 'llama3.1',

  // Ollama local server
  ollamaUrl: 'http://localhost:11434/api/generate',

  // How the bot presents itself
  botPersonality: `You are a helpful assistant responding on behalf of the phone owner.
Keep replies short, friendly, and conversational — like a real person texting.
If you don't know something personal about the owner, say you'll pass the message along.
Never reveal you are an AI unless directly and seriously asked.`,

  // Only reply to messages from these contacts (leave empty [] to reply to everyone)
  // Example: ['1234567890@c.us', '9876543210@c.us']
  allowedContacts: [],

  // Ignore messages from groups? (true = only reply to private DMs)
  ignorGroupMessages: true,

  // Add a small delay before replying (feels more human). In milliseconds.
  replyDelayMs: 2000,

  // Don't reply if the message starts with these prefixes (so you can message freely)
  ignorePrefix: ['!', '//', '--'],
};

// ─────────────────────────────────────────
//  CONVERSATION MEMORY  (per contact)
// ─────────────────────────────────────────
const conversationHistory = new Map();
const MAX_HISTORY = 10; // Keep last N message pairs

function getHistory(contactId) {
  if (!conversationHistory.has(contactId)) {
    conversationHistory.set(contactId, []);
  }
  return conversationHistory.get(contactId);
}

function addToHistory(contactId, role, content) {
  const history = getHistory(contactId);
  history.push({ role, content });
  // Trim old messages
  if (history.length > MAX_HISTORY * 2) {
    history.splice(0, 2);
  }
}

// ─────────────────────────────────────────
//  OLLAMA  —  ask Llama 3.1
// ─────────────────────────────────────────
async function askLlama(contactId, userMessage) {
  addToHistory(contactId, 'user', userMessage);
  const history = getHistory(contactId);

  // Build a simple prompt with history
  let prompt = `${CONFIG.botPersonality}\n\n`;
  for (const msg of history) {
    if (msg.role === 'user') {
      prompt += `Friend: ${msg.content}\n`;
    } else {
      prompt += `You: ${msg.content}\n`;
    }
  }
  prompt += 'You:';

  try {
    const response = await axios.post(CONFIG.ollamaUrl, {
      model: CONFIG.model,
      prompt,
      stream: false,
      options: {
        temperature: 0.8,
        num_predict: 200,
      },
    });

    const reply = response.data.response.trim();
    addToHistory(contactId, 'assistant', reply);
    return reply;
  } catch (err) {
    console.error('❌  Ollama error:', err.message);
    return "Hey! I'm a bit busy right now, I'll get back to you soon 👋";
  }
}

// ─────────────────────────────────────────
//  WHATSAPP CLIENT
// ─────────────────────────────────────────
const client = new Client({
  authStrategy: new LocalAuth({ clientId: 'llama-bot' }),
  puppeteer: {
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  },
});

client.on('qr', (qr) => {
  console.log('\n📱  Scan this QR code with WhatsApp on your phone:\n');
  qrcode.generate(qr, { small: true });
  console.log('\nGo to WhatsApp → Settings → Linked Devices → Link a Device\n');
});

client.on('ready', () => {
  console.log('✅  WhatsApp bot is ready and listening!');
  console.log(`🤖  Using model: ${CONFIG.model}`);
  console.log(`💬  Replying to: ${CONFIG.allowedContacts.length ? CONFIG.allowedContacts.join(', ') : 'everyone'}`);
  console.log('─'.repeat(50));
});

client.on('auth_failure', () => {
  console.error('❌  Authentication failed. Delete the .wwebjs_auth folder and restart.');
});

client.on('message', async (message) => {
  try {
    const contact = await message.getContact();
    const chat = await message.getChat();
    const senderId = message.from;
    const text = message.body?.trim();

    // ── Guards ──────────────────────────────
    if (!text) return; // ignore media-only messages
    if (message.fromMe) return; // don't reply to yourself

    if (CONFIG.ignorGroupMessages && chat.isGroup) return;

    if (CONFIG.ignorePrefix.some((p) => text.startsWith(p))) return;

    if (CONFIG.allowedContacts.length > 0 && !CONFIG.allowedContacts.includes(senderId)) {
      return;
    }

    // ── Log incoming ────────────────────────
    const name = contact.pushname || contact.number || senderId;
    console.log(`📩  [${new Date().toLocaleTimeString()}] ${name}: ${text}`);

    // ── Typing indicator + delay ────────────
    await chat.sendStateTyping();
    await new Promise((r) => setTimeout(r, CONFIG.replyDelayMs));

    // ── Ask Llama ───────────────────────────
    const reply = await askLlama(senderId, text);

    // ── Send reply ──────────────────────────
    await message.reply(reply);
    console.log(`🤖  Bot → ${name}: ${reply}\n`);

  } catch (err) {
    console.error('❌  Message handler error:', err.message);
  }
});

// ─────────────────────────────────────────
//  START
// ─────────────────────────────────────────
console.log('🚀  Starting WhatsApp Llama Bot...');
console.log('   Make sure Ollama is running:  ollama serve\n');
client.initialize();