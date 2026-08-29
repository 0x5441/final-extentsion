const STORAGE_KEY = "tweetSchedulerQueue";

function getSchedulerQueue() {
  return new Promise((resolve) => {
    chrome.storage.local.get({ [STORAGE_KEY]: [] }, (result) => {
      resolve(result[STORAGE_KEY] || []);
    });
  });
}

function saveSchedulerQueue(items) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [STORAGE_KEY]: items }, () => resolve());
  });
}

async function fireScheduledTweet(scheduleItem) {
  const tabs = await chrome.tabs.query({ url: ["https://twitter.com/*", "https://x.com/*"] });

  if (!tabs.length) {
    await chrome.tabs.create({ url: "https://twitter.com" });
    setTimeout(() => {
      chrome.tabs.query({ url: ["https://twitter.com/*", "https://x.com/*"] }, (openedTabs) => {
        const targetTab = openedTabs[0];
        if (targetTab) {
          chrome.tabs.sendMessage(targetTab.id, {
            type: "postTweet",
            text: scheduleItem.text
          });
        }
      });
    }, 2500);
    return;
  }

  const targetTab = tabs[0];
  chrome.tabs.sendMessage(targetTab.id, {
    type: "postTweet",
    text: scheduleItem.text
  });
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({ [STORAGE_KEY]: [] });
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "scheduleTweet") {
    const item = message.payload;
    const scheduledAt = new Date(item.scheduledAt).getTime();

    chrome.alarms.create(`tweet-${item.id}`, {
      when: scheduledAt
    });

    sendResponse({ ok: true });
  }

  return true;
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (!alarm.name.startsWith("tweet-")) return;

  const items = await getSchedulerQueue();
  const targetItem = items.find((item) => `tweet-${item.id}` === alarm.name);

  if (!targetItem) return;

  await fireScheduledTweet(targetItem);

  const nextItems = items.filter((item) => item.id !== targetItem.id);
  await saveSchedulerQueue(nextItems);
});
