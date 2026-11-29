// popup.js - Pure Extension Controller (Direct Gemini API, 0 Servers)

const STORAGE_API_KEY = "reelintel_gemini_api_key";
const STORAGE_HISTORY_KEY = "reelintel_pure_history";

let activeApiKey = "";
let geminiClient = null;

const els = {
  apiKeyStatusPill: document.getElementById("apiKeyStatusPill"),
  toggleSettingsBtn: document.getElementById("toggleSettingsBtn"),
  settingsDrawer: document.getElementById("settingsDrawer"),
  apiKeyInput: document.getElementById("apiKeyInput"),
  saveApiKeyBtn: document.getElementById("saveApiKeyBtn"),
  tabExtractBtn: document.getElementById("tabExtractBtn"),
  tabHistoryBtn: document.getElementById("tabHistoryBtn"),
  historyCount: document.getElementById("historyCount"),
  panelExtract: document.getElementById("panelExtract"),
  panelHistory: document.getElementById("panelHistory"),
  analyzeForm: document.getElementById("analyzeForm"),
  urlInput: document.getElementById("urlInput"),
  langSelect: document.getElementById("langSelect"),
  pasteBtn: document.getElementById("pasteBtn"),
  currentTabBtn: document.getElementById("currentTabBtn"),
  extractBtn: document.getElementById("extractBtn"),
  progressBox: document.getElementById("progressBox"),
  progressStep: document.getElementById("progressStep"),
  progressFill: document.getElementById("progressFill"),
  errorBox: document.getElementById("errorBox"),
  keyBanner: document.getElementById("keyBanner"),
  openSettingsBannerBtn: document.getElementById("openSettingsBannerBtn"),
  resultsBox: document.getElementById("resultsBox"),
  resultAuthor: document.getElementById("resultAuthor"),
  resultTitle: document.getElementById("resultTitle"),
  resultSummary: document.getElementById("resultSummary"),
  clearBtn: document.getElementById("clearBtn"),
  keyPointsCard: document.getElementById("keyPointsCard"),
  keyPointsList: document.getElementById("keyPointsList"),
  toolkitCard: document.getElementById("toolkitCard"),
  toolkitCount: document.getElementById("toolkitCount"),
  toolkitList: document.getElementById("toolkitList"),
  linksCard: document.getElementById("linksCard"),
  linksCount: document.getElementById("linksCount"),
  linksList: document.getElementById("linksList"),
  historyList: document.getElementById("historyList"),
  clearHistoryBtn: document.getElementById("clearHistoryBtn")
};

document.addEventListener("DOMContentLoaded", async () => {
  setupTabs();
  setupSettings();
  setupActions();
  loadHistory();
  await loadApiKey();
  await detectActiveTabUrl();
});

// Load API key from Chrome local storage
async function loadApiKey() {
  chrome.storage.local.get([STORAGE_API_KEY], async (res) => {
    if (res[STORAGE_API_KEY]) {
      activeApiKey = res[STORAGE_API_KEY].trim();
      els.apiKeyInput.value = activeApiKey;
      geminiClient = new GeminiClient(activeApiKey);
      updateKeyStatus(true);
      els.keyBanner.classList.add("hidden");
    } else {
      updateKeyStatus(false);
      els.keyBanner.classList.remove("hidden");
    }
  });
}

function updateKeyStatus(hasKey) {
  if (hasKey) {
    els.apiKeyStatusPill.className = "status-pill status-online";
    els.apiKeyStatusPill.textContent = "AI Ready";
  } else {
    els.apiKeyStatusPill.className = "status-pill status-ready";
    els.apiKeyStatusPill.textContent = "Key Needed";
  }
}

// Settings Drawer
function setupSettings() {
  els.toggleSettingsBtn.addEventListener("click", () => {
    els.settingsDrawer.classList.toggle("hidden");
  });

  els.openSettingsBannerBtn.addEventListener("click", () => {
    els.settingsDrawer.classList.remove("hidden");
    els.apiKeyInput.focus();
  });

  els.saveApiKeyBtn.addEventListener("click", async () => {
    const key = els.apiKeyInput.value.trim();
    if (!key) {
      showError("Please enter a valid Gemini API key.");
      return;
    }

    try {
      showProgress("Validating API key with Google...", 40);
      const testClient = new GeminiClient(key);
      await testClient.testConnection();

      activeApiKey = key;
      geminiClient = testClient;

      chrome.storage.local.set({ [STORAGE_API_KEY]: key }, () => {
        hideProgress();
        hideError();
        updateKeyStatus(true);
        els.settingsDrawer.classList.add("hidden");
        els.keyBanner.classList.add("hidden");
      });
    } catch (e) {
      hideProgress();
      showError(`Invalid Gemini API Key: ${e.message}`);
    }
  });
}

// Navigation Tabs
function setupTabs() {
  els.tabExtractBtn.addEventListener("click", () => {
    els.tabExtractBtn.classList.add("active");
    els.tabHistoryBtn.classList.remove("active");
    els.panelExtract.classList.remove("hidden");
    els.panelHistory.classList.add("hidden");
  });

  els.tabHistoryBtn.addEventListener("click", () => {
    els.tabHistoryBtn.classList.add("active");
    els.tabExtractBtn.classList.remove("active");
    els.panelHistory.classList.remove("hidden");
    els.panelExtract.classList.add("hidden");
    loadHistory();
  });
}

// Actions
function setupActions() {
  els.pasteBtn.addEventListener("click", async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text && (text.startsWith("http://") || text.startsWith("https://"))) {
        els.urlInput.value = text.trim();
        hideError();
      } else {
        showError("Clipboard doesn't contain a valid URL.");
      }
    } catch (e) {
      showError("Clipboard permission denied or empty.");
    }
  });

  els.currentTabBtn.addEventListener("click", detectActiveTabUrl);

  els.clearBtn.addEventListener("click", () => {
    els.resultsBox.classList.add("hidden");
    els.urlInput.value = "";
    hideError();
  });

  els.clearHistoryBtn.addEventListener("click", () => {
    chrome.storage.local.set({ [STORAGE_HISTORY_KEY]: [] }, loadHistory);
  });

  els.analyzeForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const url = els.urlInput.value.trim();
    if (!url) return;
    await executePureAnalysis(url);
  });
}

async function detectActiveTabUrl() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.url && !tab.url.startsWith("chrome://")) {
      els.urlInput.value = tab.url;
    }
  } catch (e) {
    console.warn("Could not query tab:", e);
  }
}

// Main Extraction (Client Side + Direct Gemini API)
async function executePureAnalysis(targetUrl) {
  if (!activeApiKey || !geminiClient) {
    els.settingsDrawer.classList.remove("hidden");
    showError("Please enter your free Gemini API key first.");
    return;
  }

  hideError();
  els.resultsBox.classList.add("hidden");
  showProgress("Inspecting active page content...", 25);

  try {
    let pageData = null;

    // Check if the current tab matches targetUrl
    const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (activeTab && activeTab.id && activeTab.url && isMatchingDomain(activeTab.url, targetUrl)) {
      showProgress("Extracting captions, descriptions & comments...", 50);
      const results = await chrome.scripting.executeScript({
        target: { tabId: activeTab.id },
        files: ["content-extractor.js"]
      });

      if (results && results[0] && results[0].result) {
        pageData = results[0].result;
      }
    }

    if (!pageData) {
      pageData = {
        url: targetUrl,
        title: "",
        author: "",
        caption: "",
        comments: [],
        links: []
      };
    }

    showProgress("Calling Gemini Flash AI directly from browser...", 75);
    const result = await geminiClient.analyzeSocialPost(pageData, els.langSelect.value);

    // Attach metadata
    result.url = targetUrl;
    result.timestamp = new Date().toISOString();

    saveToHistory(result);
    renderResults(result);
  } catch (err) {
    console.error("Analysis failed:", err);
    showError(err.message || "Failed to analyze social video.");
  } finally {
    hideProgress();
  }
}

// Render Results
function renderResults(data) {
  els.resultAuthor.textContent = data.author ? `@${data.author}` : "@creator";
  els.resultTitle.textContent = data.title || "Video Analysis";
  els.resultSummary.textContent = data.summary || "No summary returned.";

  // Key Points
  if (data.key_points && data.key_points.length > 0) {
    els.keyPointsList.innerHTML = data.key_points.map(pt => `<li>${escapeHtml(pt)}</li>`).join("");
    els.keyPointsCard.classList.remove("hidden");
  } else {
    els.keyPointsCard.classList.add("hidden");
  }

  // Prompts, Skills & Plugins
  const toolkit = data.prompts_skills_plugins || [];
  if (toolkit.length > 0) {
    els.toolkitCount.textContent = toolkit.length;
    els.toolkitList.innerHTML = toolkit.map(item => `
      <div class="toolkit-item">
        <span class="toolkit-type">${escapeHtml(item.type || "TOOL")}</span>
        <div style="font-weight:600; font-size:11px; margin-bottom:2px;">${escapeHtml(item.title || "")}</div>
        <div class="toolkit-code">${escapeHtml(item.content || "")}</div>
      </div>
    `).join("");
    els.toolkitCard.classList.remove("hidden");
  } else {
    els.toolkitCard.classList.add("hidden");
  }

  // Exact Links
  const links = data.extracted_links || [];
  if (links.length > 0) {
    els.linksCount.textContent = links.length;
    els.linksList.innerHTML = links.map(l => `
      <div class="link-item">
        <div style="flex:1; overflow:hidden;">
          <a href="${escapeHtml(l.url)}" target="_blank" class="link-title" title="${escapeHtml(l.url)}">
            ${l.is_github ? "🐙 " : "🔗 "}${escapeHtml(l.url)}
          </a>
          ${l.description ? `<div class="link-desc">${escapeHtml(l.description)}</div>` : ""}
        </div>
        <button class="btn btn-tiny copy-link-btn" data-url="${escapeHtml(l.url)}">Copy</button>
      </div>
    `).join("");

    els.linksList.querySelectorAll(".copy-link-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        navigator.clipboard.writeText(btn.dataset.url);
        btn.textContent = "Copied!";
        setTimeout(() => btn.textContent = "Copy", 1500);
      });
    });

    els.linksCard.classList.remove("hidden");
  } else {
    els.linksCard.classList.add("hidden");
  }

  els.resultsBox.classList.remove("hidden");
}

function showProgress(step, pct) {
  els.progressStep.textContent = step;
  els.progressFill.style.width = `${pct}%`;
  els.progressBox.classList.remove("hidden");
  els.extractBtn.disabled = true;
}

function hideProgress() {
  els.progressBox.classList.add("hidden");
  els.extractBtn.disabled = false;
}

function showError(msg) {
  els.errorBox.textContent = msg;
  els.errorBox.classList.remove("hidden");
}

function hideError() {
  els.errorBox.classList.add("hidden");
}

function isMatchingDomain(urlA, urlB) {
  try {
    return new URL(urlA).hostname === new URL(urlB).hostname;
  } catch (e) {
    return false;
  }
}

function escapeHtml(str) {
  if (!str) return "";
  return str.replace(/[&<>"']/g, m => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[m]));
}

// Local History
function saveToHistory(item) {
  chrome.storage.local.get([STORAGE_HISTORY_KEY], (res) => {
    let list = res[STORAGE_HISTORY_KEY] || [];
    list.unshift(item);
    if (list.length > 40) list = list.slice(0, 40);
    chrome.storage.local.set({ [STORAGE_HISTORY_KEY]: list }, () => {
      updateHistoryBadge(list.length);
    });
  });
}

function loadHistory() {
  chrome.storage.local.get([STORAGE_HISTORY_KEY], (res) => {
    const list = res[STORAGE_HISTORY_KEY] || [];
    updateHistoryBadge(list.length);

    if (list.length === 0) {
      els.historyList.innerHTML = `<div class="empty-state">No saved extractions yet.</div>`;
      return;
    }

    els.historyList.innerHTML = list.map((item, idx) => `
      <div class="history-item" data-idx="${idx}">
        <div style="font-weight: 600; color: #fff; font-size: 11px;">
          ${escapeHtml(item.title || item.author || "Video")}
        </div>
        <div style="color: #3b82f6; font-size: 10px; margin-top: 2px;">
          ${(item.extracted_links || []).length} Links &bull; ${(item.prompts_skills_plugins || []).length} Prompts
        </div>
      </div>
    `).join("");

    els.historyList.querySelectorAll(".history-item").forEach(el => {
      el.addEventListener("click", () => {
        const idx = parseInt(el.dataset.idx, 10);
        renderResults(list[idx]);
        els.tabExtractBtn.click();
      });
    });
  });
}

function updateHistoryBadge(count) {
  els.historyCount.textContent = count;
}
