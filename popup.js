// Load saved settings
document.addEventListener('DOMContentLoaded', function() {
  chrome.storage.sync.get({
    partySize: '2',
    preferredTime: '19:00',
    autoRefresh: '2',
    autoHighlight: true,
    soundAlert: true,
    keyboardShortcuts: true
  }, function(items) {
    document.getElementById('partySize').value = items.partySize;
    document.getElementById('preferredTime').value = items.preferredTime;
    document.getElementById('autoRefresh').value = items.autoRefresh;
    document.getElementById('autoHighlight').checked = items.autoHighlight;
    document.getElementById('soundAlert').checked = items.soundAlert;
    document.getElementById('keyboardShortcuts').checked = items.keyboardShortcuts;
  });

  updateCountdown();
  setInterval(updateCountdown, 1000);
});

// Save settings
document.getElementById('save').addEventListener('click', function() {
  const settings = {
    partySize: document.getElementById('partySize').value,
    preferredTime: document.getElementById('preferredTime').value,
    autoRefresh: document.getElementById('autoRefresh').value,
    autoHighlight: document.getElementById('autoHighlight').checked,
    soundAlert: document.getElementById('soundAlert').checked,
    keyboardShortcuts: document.getElementById('keyboardShortcuts').checked
  };

  chrome.storage.sync.set(settings, function() {
    const status = document.getElementById('status');
    status.textContent = 'Settings saved!';
    status.className = 'status success';
    setTimeout(() => {
      status.textContent = '';
      status.className = 'status';
    }, 2000);
  });
});

// Set 9 AM alarm
document.getElementById('setAlarm').addEventListener('click', function() {
  const now = new Date();
  const target = new Date();
  target.setHours(9, 0, 0, 0);
  
  // If 9 AM already passed today, set for tomorrow
  if (now >= target) {
    target.setDate(target.getDate() + 1);
  }

  chrome.alarms.create('nineAMAlert', {
    when: target.getTime()
  });

  const status = document.getElementById('status');
  status.textContent = 'Alert set for tomorrow at 9:00 AM!';
  status.className = 'status success';
  
  setTimeout(() => {
    status.textContent = '';
    status.className = 'status';
  }, 3000);
});

// Update countdown display
function updateCountdown() {
  const now = new Date();
  const target = new Date();
  target.setHours(9, 0, 0, 0);
  
  if (now >= target) {
    target.setDate(target.getDate() + 1);
  }

  const diff = target - now;
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((diff % (1000 * 60)) / 1000);

  document.getElementById('countdown').textContent = 
    `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
