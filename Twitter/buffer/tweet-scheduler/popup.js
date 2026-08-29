const STORAGE_KEY = "tweetSchedulerQueue";
const statusNode = document.getElementById("status");
const form = document.getElementById("scheduler-form");
const textarea = document.getElementById("tweet-text");
const scheduleInput = document.getElementById("schedule-time");
const listNode = document.getElementById("schedule-list");

function setStatus(message, type = "") {
  statusNode.textContent = message;
  statusNode.className = `status ${type}`.trim();
}

function formatDateTime(dateString) {
  const date = new Date(dateString);
  return Number.isNaN(date.getTime()) ? "Invalid date" : date.toLocaleString();
}

function getDefaultDateTime() {
  const now = new Date();
  now.setMinutes(now.getMinutes() + 10);
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

function renderScheduleList(items) {
  listNode.innerHTML = "";

  if (!items || items.length === 0) {
    listNode.innerHTML = "<div class='schedule-item'>No scheduled tweets yet.</div>";
    return;
  }

  items.forEach((item) => {
    const row = document.createElement("div");
    row.className = "schedule-item";
    row.innerHTML = `
      <strong>${item.text.slice(0, 80) || "Untitled tweet"}</strong>
      <span>${formatDateTime(item.scheduledAt)}</span>
    `;
    listNode.appendChild(row);
  });
}

function loadSchedule() {
  chrome.storage.local.get({ [STORAGE_KEY]: [] }, (result) => {
    const items = result[STORAGE_KEY] || [];
    renderScheduleList(items);
  });
}

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const text = textarea.value.trim();
  const scheduledAt = scheduleInput.value;

  if (!text || !scheduledAt) {
    setStatus("Please enter a tweet and a valid schedule time.", "error");
    return;
  }

  const timestamp = new Date(scheduledAt).getTime();

  if (Number.isNaN(timestamp) || timestamp <= Date.now()) {
    setStatus("Schedule time must be in the future.", "error");
    return;
  }

  chrome.storage.local.get({ [STORAGE_KEY]: [] }, (result) => {
    const existing = result[STORAGE_KEY] || [];
    const nextItem = {
      id: `${Date.now()}`,
      text,
      scheduledAt,
      createdAt: new Date().toISOString()
    };

    const updated = [...existing, nextItem];

    chrome.storage.local.set({ [STORAGE_KEY]: updated }, () => {
      chrome.runtime.sendMessage({
        type: "scheduleTweet",
        payload: nextItem
      }, () => {
        setStatus("Tweet scheduled successfully.", "success");
        form.reset();
        scheduleInput.value = getDefaultDateTime();
        textarea.value = "";
        renderScheduleList(updated);
      });
    });
  });
});

document.addEventListener("DOMContentLoaded", () => {
  textarea.value = window.TWEET_SCHEDULER_CONFIG?.defaultMessage || "";
  scheduleInput.value = getDefaultDateTime();
  loadSchedule();
});
