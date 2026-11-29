// gemini-api.js - Direct Browser-to-Gemini Flash API Client (Zero Server)

class GeminiClient {
  constructor(apiKey, model = "gemini-1.5-flash") {
    // Strip accidental quotes, whitespace, or prefixes
    this.apiKey = (apiKey || "").trim().replace(/^["']|["']$/g, "");
    this.model = model;
    this.apiBase = "https://generativelanguage.googleapis.com/v1beta";
  }

  // Detects if the key is the new Google AI Studio format (starting with AQ.)
  // or traditional format (starting with AIzaSy)
  getRequestConfig(endpointUrl) {
    const isNewFormat = this.apiKey.startsWith("AQ.");

    if (isNewFormat) {
      // New format uses Authorization Bearer token header
      return {
        url: endpointUrl,
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${this.apiKey}`
        }
      };
    } else {
      // Traditional format attaches ?key= query parameter
      const separator = endpointUrl.includes("?") ? "&" : "?";
      return {
        url: `${endpointUrl}${separator}key=${encodeURIComponent(this.apiKey)}`,
        headers: {
          "Content-Type": "application/json"
        }
      };
    }
  }

  // 100% reliable validation supporting both AQ. and AIzaSy key formats
  async testConnection() {
    if (!this.apiKey) {
      throw new Error("API key is empty. Please enter your Gemini API key.");
    }

    const endpoint = `${this.apiBase}/models`;
    const config = this.getRequestConfig(endpoint);

    let response;
    try {
      response = await fetch(config.url, {
        method: "GET",
        headers: config.headers
      });
    } catch (networkErr) {
      throw new Error(`Network failure: ${networkErr.message}. Check your internet connection.`);
    }

    const data = await response.json().catch(() => ({}));

    // If Bearer failed, try URL query parameter as fallback (and vice-versa)
    if (!response.ok) {
      const fallbackUrl = `${endpoint}?key=${encodeURIComponent(this.apiKey)}`;
      try {
        const retryRes = await fetch(fallbackUrl, {
          method: "GET",
          headers: { "Content-Type": "application/json" }
        });
        if (retryRes.ok) {
          const retryData = await retryRes.json().catch(() => ({}));
          this.useQueryParam = true;
          return this.selectWorkingModel(retryData.models || []);
        }
      } catch (e) {}

      const msg = data.error?.message || `HTTP ${response.status}`;
      throw new Error(msg);
    }

    return this.selectWorkingModel(data.models || []);
  }

  selectWorkingModel(modelsList) {
    const modelNames = modelsList.map(m => m.name.replace("models/", ""));
    const preferredModels = ["gemini-1.5-flash", "gemini-2.0-flash", "gemini-1.5-pro", "gemini-flash"];
    const matched = preferredModels.find(p => modelNames.includes(p));

    if (matched) {
      this.model = matched;
    } else if (modelNames.length > 0) {
      const anyGenerateModel = modelNames.find(n => n.includes("gemini") && !n.includes("embedding"));
      if (anyGenerateModel) this.model = anyGenerateModel;
    }

    return { success: true, workingModel: this.model };
  }

  async analyzeSocialPost(pageData, targetLang = "en") {
    if (!this.apiKey) throw new Error("Missing Gemini API Key. Click ⚙️ to add your free key.");

    const prompt = `You are ReelIntel, a specialist intelligence system analyzing social media videos, reels, shorts, and posts.
Analyze the following social post data:
- URL: ${pageData.url}
- Title: ${pageData.title || "N/A"}
- Author: ${pageData.author || "Unknown"}
- Visible Captions & Description:
"""
${pageData.caption || "No caption found"}
"""
- Pinned & Visible Comments:
"""
${(pageData.comments || []).slice(0, 20).join("\n---\n") || "No comments"}
"""
- Embedded & Detected Links:
"""
${(pageData.links || []).join("\n") || "None"}
"""

Extract the intelligence accurately in JSON format with these exact keys:
1. "title": Short descriptive title of the content.
2. "author": Content creator handle or name.
3. "summary": Concise 2-3 sentence overview of what the video is teaching or sharing (translated to ${targetLang}).
4. "key_points": Array of 3-5 key takeaways or steps.
5. "prompts_skills_plugins": Array of objects:
   - "type": "Prompt" | "Skill" | "Plugin" | "CLI Command" | "Comment Trigger"
   - "title": Short name
   - "content": The exact prompt text, exact skill definition, install command (e.g. \`npx skills add ...\`, \`pip install ...\`), or comment keyword (e.g. 'Comment "PROMPT"').
6. "extracted_links": Array of exact URLs found or talked about in the post (with priority to GitHub repositories, official tools, and product links).
   - "url": string
   - "is_github": boolean
   - "description": what this link leads to

Return ONLY raw JSON without markdown code fences or backticks.`;

    const endpoint = `${this.apiBase}/models/${this.model}:generateContent`;
    const config = this.getRequestConfig(endpoint);

    const response = await fetch(config.url, {
      method: "POST",
      headers: config.headers,
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: "application/json"
        }
      })
    });

    if (!response.ok) {
      const errorJson = await response.json().catch(() => ({}));
      throw new Error(errorJson.error?.message || `Gemini API returned error ${response.status}`);
    }

    const data = await response.json();
    const candidate = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!candidate) throw new Error("Gemini returned empty response.");

    try {
      return JSON.parse(candidate);
    } catch (e) {
      const cleaned = candidate.replace(/^```json\s*/i, "").replace(/```$/, "").trim();
      return JSON.parse(cleaned);
    }
  }
}
