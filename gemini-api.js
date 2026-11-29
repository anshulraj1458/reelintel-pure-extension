// gemini-api.js - Direct Browser-to-Gemini Flash API Client (Zero Server)

class GeminiClient {
  constructor(apiKey, model = "gemini-1.5-flash") {
    this.apiKey = apiKey;
    this.model = model;
    this.endpoint = "https://generativelanguage.googleapis.com/v1beta/models";
  }

  async testConnection() {
    if (!this.apiKey) throw new Error("Please enter your Gemini API Key.");

    // Models to try in order of availability on Google AI Studio
    const candidateModels = [this.model, "gemini-1.5-flash", "gemini-2.0-flash", "gemini-1.5-pro"];
    let lastError = null;

    for (const m of candidateModels) {
      try {
        const url = `${this.endpoint}/${m}:generateContent?key=${encodeURIComponent(this.apiKey)}`;
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: "ping" }] }]
          })
        });

        if (res.ok) {
          this.model = m;
          return { success: true, workingModel: m };
        } else {
          const errData = await res.json().catch(() => ({}));
          lastError = errData.error?.message || `API error (${res.status})`;
        }
      } catch (err) {
        lastError = err.message;
      }
    }

    throw new Error(lastError || "Could not connect with provided API key.");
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

    // Try primary model, fallback if needed
    const modelsToTry = [this.model, "gemini-1.5-flash", "gemini-2.0-flash"];
    let lastError = null;

    for (const m of modelsToTry) {
      try {
        const url = `${this.endpoint}/${m}:generateContent?key=${encodeURIComponent(this.apiKey)}`;
        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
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
      } catch (err) {
        lastError = err;
        if (err.message && (err.message.includes("404") || err.message.includes("not found") || err.message.includes("available"))) {
          continue;
        }
        throw err;
      }
    }

    throw lastError || new Error("Failed to analyze social video with available Gemini models.");
  }
}
