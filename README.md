# 🤖 WhatsApp Llama Bot

Replies to your WhatsApp messages automatically using your local **Llama 3.1** model via Ollama. Completely free, runs on your laptop.

---

## ⚡ Quick Setup (3 steps)

### Step 1 — Install dependencies

Make sure you have **Node.js 18+** installed. Then:

```bash
cd whatsapp-llama-bot
npm install
```

> ⚠️ First install takes a few minutes — it downloads Chromium for WhatsApp Web.

---

### Step 2 — Start Ollama (if not already running)

Open a **separate terminal** and run:

```bash
ollama serve
```

Make sure Llama 3.1 is pulled:

```bash
ollama pull llama3.1
```

---

### Step 3 — Start the bot

```bash
npm start
```

A **QR code** will appear in your terminal.

On your phone:
1. Open WhatsApp
2. Go to **Settings → Linked Devices → Link a Device**
3. Scan the QR code

✅ The bot is now live and will auto-reply to incoming messages!

---

## ⚙️ Configuration

Open `bot.js` and edit the `CONFIG` block at the top:

| Setting | Default | Description |
|---|---|---|
| `model` | `llama3.1` | Ollama model to use |
| `botPersonality` | friendly assistant | System prompt / persona |
| `allowedContacts` | `[]` (everyone) | Whitelist specific contacts |
| `ignorGroupMessages` | `true` | Skip group chats |
| `replyDelayMs` | `2000` | Delay before replying (ms) |
| `ignorePrefix` | `['!', '//', '--']` | Prefixes that suppress replies |

### Whitelist specific friends only

```js
allowedContacts: ['1234567890@c.us', '9876543210@c.us'],
```

To find a contact's ID, check the console — it's logged with each incoming message.

### Change the bot's personality

```js
botPersonality: `You are Alex's assistant. Alex is a software developer.
Keep replies brief and casual. If asked about Alex's schedule, say he's busy.`,
```

---

## 💡 Tips

- **Stop the bot**: Press `Ctrl+C` in the terminal
- **Logout / re-link**: Delete the `.wwebjs_auth` folder and restart
- **Conversation memory**: The bot remembers the last 10 messages per contact
- **Send freely yourself**: Messages you send are never auto-replied to
- **Suppress a reply**: Start your message with `!` or `//` and the bot ignores it

---

## 🛠️ Troubleshooting

| Problem | Fix |
|---|---|
| QR code doesn't appear | Make sure Node.js 18+ is installed |
| Bot connects but Ollama fails | Run `ollama serve` in a separate terminal |
| "Protocol error" on startup | Run `npm install` again |
| WhatsApp logs out | Delete `.wwebjs_auth/` and rescan QR |
| Replies are slow | Normal — Llama 3.1 on CPU takes 5–15s |

---

## 📁 Files

```
whatsapp-llama-bot/
├── bot.js          ← Main bot (edit CONFIG here)
├── package.json
├── README.md
└── .wwebjs_auth/   ← Auto-created, stores your WA session
```