// Background service worker for handling alarms and notifications

chrome.alarms.onAlarm.addListener(function(alarm) {
  if (alarm.name === 'nineAMAlert') {
    // Create notification
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icon128.png',
      title: 'Resy Quick Book Alert',
      message: "It's 9:00 AM! Time to book your reservation!",
      priority: 2,
      requireInteraction: true
    });

    // Send message to content script
    chrome.tabs.query({url: 'https://resy.com/*'}, function(tabs) {
      tabs.forEach(tab => {
        chrome.tabs.sendMessage(tab.id, {action: 'nineAMAlert'});
      });
    });

    // Play sound
    chrome.storage.sync.get(['soundAlert'], function(items) {
      if (items.soundAlert) {
        // Notification sound is handled by the notification itself
      }
    });
  }
});

// Listen for installation
chrome.runtime.onInstalled.addListener(function() {
  console.log('Resy Quick Book extension installed');
});
