# ⚡ ReelIntel Pure Extension (100% Serverless - Direct Gemini API)

A browser extension that extracts **exact links, GitHub repositories, AI prompts, agent skills, plugins, and comment-keyword triggers** from any social video or post — **100% inside your browser with ZERO backend servers required.**

---

## 🌟 Why This Extension?

- **Zero Servers Needed**: No Python, Docker, cloud hosting, or local terminal needed. Your PC doesn't need to be open for anyone to use it!
- **Free Google Gemini Flash AI**: Powered by Google's fast & free `gemini-2.5-flash` model.
- **Client-to-Google Direct**: Calls the Gemini API directly from the user's browser.
- **Private & Secure**: API keys are stored solely inside Chrome's private local storage on the user's device.
- **Supports All Major Platforms**: Works seamlessly on Instagram Reels, YouTube Shorts & Videos, TikTok, X (Twitter), Reddit, and LinkedIn.

---

## 🚀 How to Install in Chrome or Microsoft Edge

### 1. Download This Repository
- Click the green **`<> Code`** button on GitHub $\rightarrow$ **Download ZIP**.
- Extract the ZIP file to a folder on your computer.

### 2. Open Extensions Page
- In **Google Chrome**: navigate to `chrome://extensions/`
- In **Microsoft Edge**: navigate to `edge://extensions/`

### 3. Turn on Developer Mode
- In the top-right corner, toggle **Developer mode** to **ON**.

### 4. Load the Extension
1. Click **"Load unpacked"** in the top-left corner.
2. Select the extracted folder (`social-reel-intel-pure-extension`).
3. The **ReelIntel** icon will appear in your browser toolbar!

---

## 🔑 Activating With Your Free Gemini API Key (1-Minute Setup)

1. Get a free API key from **[Google AI Studio](https://aistudio.google.com/app/apikey)** (takes 10 seconds).
2. Click the **ReelIntel** extension icon in your browser toolbar.
3. Click the ⚙️ gear icon in the top-right corner.
4. Paste your API key and click **Save**.
5. The status pill turns to **"AI Ready"**!

---

## 🎯 How to Use

1. Open any **Instagram Reel, YouTube Short, TikTok video, or X/Twitter post**.
2. Click the **ReelIntel** extension icon.
3. The current tab URL is automatically detected.
4. Click **"Extract With Gemini AI"**.
5. Instantly get:
   - 🔗 **Exact URLs & GitHub repositories**
   - 💡 **Extracted Prompts & Agent Skills** (`npx skills add`, `pip install`, `.cursorrules`)
   - 🎯 **Comment Trigger Keywords** (e.g., `Comment "PROMPT" to get the link`)
   - 📌 **Key Points & Executive Summary**

---

## 📁 Repository Structure

```
├── manifest.json            # Chrome Extension Manifest V3
├── popup.html               # Main popup UI with settings drawer
├── popup.js                 # Popup controller & UI lifecycle
├── gemini-api.js            # Direct client for Google Gemini Flash API
├── content-extractor.js     # Social media DOM scraper
├── popup.css                # Zinc dark theme styling
├── background.js            # Background service worker
├── icons/                   # High-res extension icons
└── README.md                # Installation & setup guide
```
