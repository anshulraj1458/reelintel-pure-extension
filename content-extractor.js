// content-extractor.js - Injected directly into the active social media tab
(() => {
  function extractPageData() {
    const url = window.location.href;
    const title = document.title || "";
    let caption = "";
    let author = "";
    let comments = [];
    let links = [];

    // 1. YouTube & YouTube Shorts
    if (url.includes("youtube.com")) {
      // Shorts or standard video title/description
      const shortsTitleEl = document.querySelector("yt-formatted-string.title, h2.title yt-formatted-string, ytd-reel-player-header-renderer .yt-core-attributed-string");
      const videoTitleEl = document.querySelector("h1.ytd-watch-metadata yt-formatted-string, ytd-video-primary-info-renderer h1");
      const descEl = document.querySelector("#description-inline-expander, ytd-expandable-video-description-body-renderer, #description yt-formatted-string");
      const channelEl = document.querySelector("#channel-name a, ytd-channel-name a, ytd-reel-player-header-renderer a.ytd-channel-name");

      if (shortsTitleEl) caption += shortsTitleEl.innerText + "\n\n";
      if (videoTitleEl) caption += videoTitleEl.innerText + "\n\n";
      if (descEl) caption += descEl.innerText + "\n";
      if (channelEl) author = channelEl.innerText.trim();

      // Collect links from description
      const descLinks = document.querySelectorAll("#description a, ytd-expandable-video-description-body-renderer a");
      descLinks.forEach(a => {
        let href = a.href;
        if (href && !href.includes("youtube.com/hashtag/") && !href.includes("javascript:")) {
          // If YouTube redirect link (q=targetUrl)
          if (href.includes("youtube.com/redirect")) {
            try {
              const parsed = new URL(href);
              const q = parsed.searchParams.get("q");
              if (q) href = decodeURIComponent(q);
            } catch (e) {}
          }
          links.push(href);
        }
      });

      // Extract pinned/visible comments
      const commentEls = document.querySelectorAll("ytd-comment-thread-renderer #content-text, #comments ytd-comment-view-model");
      commentEls.forEach((c, idx) => {
        if (idx < 15) {
          comments.push(c.innerText.trim());
          const cLinks = c.querySelectorAll("a");
          cLinks.forEach(a => {
            if (a.href) links.push(a.href);
          });
        }
      });
    }

    // 2. Instagram Reels & Posts
    else if (url.includes("instagram.com")) {
      const authorEl = document.querySelector("header h2, header a, span._ap3a._aaco._aacw._aacx");
      if (authorEl) author = authorEl.innerText.trim();

      // Captions & comments in article/dialog
      const captionEl = document.querySelector("h1._ap3a, div._a9zs span, span._ap3a, ul._a9ym li span._ap3a");
      if (captionEl) caption = captionEl.innerText;

      // Extract comments
      const commentItems = document.querySelectorAll("ul._a9ym li div._a9zs");
      commentItems.forEach((el, idx) => {
        if (idx < 20) comments.push(el.innerText.trim());
      });

      // Any links inside caption/comments
      const pageLinks = document.querySelectorAll("article a, div[role='dialog'] a");
      pageLinks.forEach(a => {
        if (a.href && !a.href.includes("instagram.com/explore/") && !a.href.includes("instagram.com/accounts/")) {
          links.push(a.href);
        }
      });
    }

    // 3. TikTok
    else if (url.includes("tiktok.com")) {
      const descEl = document.querySelector("h1[data-e2e='browse-video-desc'], div[data-e2e='video-desc']");
      const authorEl = document.querySelector("span[data-e2e='browser-nickname'], h3[data-e2e='video-author-uniqueid']");
      if (descEl) caption = descEl.innerText;
      if (authorEl) author = authorEl.innerText.trim();

      const commentEls = document.querySelectorAll("p[data-e2e='comment-level-1']");
      commentEls.forEach((c, idx) => {
        if (idx < 15) comments.push(c.innerText.trim());
      });
    }

    // 4. X (Twitter)
    else if (url.includes("x.com") || url.includes("twitter.com")) {
      const tweetEl = document.querySelector("article[data-testid='tweet'] div[data-testid='tweetText']");
      const userEl = document.querySelector("article[data-testid='tweet'] div[data-testid='User-Name']");
      if (tweetEl) caption = tweetEl.innerText;
      if (userEl) author = userEl.innerText.split("\n")[0].trim();

      const tweetLinks = document.querySelectorAll("article[data-testid='tweet'] a");
      tweetLinks.forEach(a => {
        if (a.href && !a.href.includes("/status/") && !a.href.includes("/i/")) {
          links.push(a.href);
        }
      });
    }

    // Fallback: general meta tags & text
    if (!caption) {
      const ogDesc = document.querySelector('meta[property="og:description"]');
      if (ogDesc && ogDesc.content) caption = ogDesc.content;
    }

    return {
      url,
      title,
      author,
      caption: caption.trim(),
      comments,
      links: [...new Set(links)]
    };
  }

  return extractPageData();
})();
