import { ensureDailyWallpaper } from "./lib/wallpaper.js";

const ALARM_NAME = "daily-wallpaper-refresh";

chrome.runtime.onInstalled.addListener(() => {
  void ensureDailyWallpaper();
  void chrome.alarms.create(ALARM_NAME, { periodInMinutes: 60 });
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM_NAME) {
    void ensureDailyWallpaper();
  }
});

chrome.runtime.onStartup.addListener(() => {
  void ensureDailyWallpaper();
});
