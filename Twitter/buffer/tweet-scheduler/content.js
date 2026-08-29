function findComposer() {
  const selectors = [
    'textarea[data-testid="tweetTextarea_0"]',
    'div[contenteditable="true"][role="textbox"]',
    'textarea[placeholder*="Tweet"]',
    'textarea[placeholder*="Post"]',
    'div[role="textbox"][data-testid="tweetTextarea_0"]'
  ];

  for (const selector of selectors) {
    const element = document.querySelector(selector);
    if (element) return element;
  }

  return null;
}

function findPostButton() {
  const selectors = [
    'button[data-testid="tweetButton"]',
    'button[data-testid="tweetButtonInline"]',
    'button[data-testid="postButton"]',
    'button[role="button"]'
  ];

  for (const selector of selectors) {
    const button = document.querySelector(selector);
    if (button) return button;
  }

  const buttons = [...document.querySelectorAll("button")];
  return buttons.find((button) => {
    const text = (button.textContent || "").trim();
    return text === "Post" || text === "Tweet" || text.toLowerCase().includes("post");
  }) || null;
}

function setComposerText(text) {
  const composer = findComposer();
  if (!composer) return false;

  if (composer.tagName.toLowerCase() === "textarea") {
    composer.value = text;
    composer.dispatchEvent(new Event("input", { bubbles: true }));
    composer.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }

  composer.textContent = text;
  composer.dispatchEvent(new InputEvent("input", { bubbles: true, data: text }));
  composer.dispatchEvent(new Event("change", { bubbles: true }));
  return true;
}

function clickPostButton() {
  const button = findPostButton();
  if (!button) return false;

  button.click();
  return true;
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "postTweet") {
    const tweetText = message.text || "";
    const wasSet = setComposerText(tweetText);

    if (wasSet) {
      setTimeout(() => {
        clickPostButton();
      }, 500);
    }

    sendResponse({ ok: wasSet });
    return true;
  }

  return false;
});
