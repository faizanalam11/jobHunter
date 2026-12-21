importScripts(
  "../shared/defaults.js",
  "../shared/aliases.js",
  "../shared/profile.js"
);

chrome.runtime.onInstalled.addListener(function () {
  JobHunter.loadProfile().then(function (profile) {
    return JobHunter.saveProfile(profile);
  });
});
