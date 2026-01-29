// Content script that runs on Resy pages
let settings = {
  partySize: '2',
  preferredTime: '19:00',
  autoRefresh: '2',
  autoHighlight: true,
  soundAlert: true,
  keyboardShortcuts: true
};

console.log('Resy Quick Book: Loading extension...');

// Initialize immediately with defaults
initializeQuickBook();

// Then load saved settings
chrome.storage.sync.get({
  partySize: '2',
  preferredTime: '19:00',
  autoRefresh: '2',
  autoHighlight: true,
  soundAlert: true,
  keyboardShortcuts: true
}, function(items) {
  console.log('Resy Quick Book: Settings loaded from storage:', items);
  settings = items;
});

function initializeQuickBook() {
  console.log('Resy Quick Book: Initialized');
  console.log('Resy Quick Book: Settings loaded:', settings);
  console.log('Resy Quick Book: keyboardShortcuts setting:', settings.keyboardShortcuts);

  // Add keyboard shortcuts with multiple capture methods
  if (settings.keyboardShortcuts) {
    console.log('Quick Book: Keyboard shortcuts enabled, setting up...');
    console.log('Quick Book: Setting up keyboard shortcuts');
    
    let keysPressed = new Set();
    
    // Method 1: Capture phase on window
    const handleKeyDown = function(e) {
      // Ignore if user is typing in an input field
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable) {
        return;
      }
      
      const key = e.key;
      console.log('Quick Book: Key pressed:', key, 'Target:', e.target.tagName);
      keysPressed.add(key);
      
      // Prevent Resy from handling these keys
      if ((key >= '1' && key <= '9') || key === 'b' || key === 'B' || key === 'c' || key === 'C') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
      }
      
      // Press 1-9 to click on time slots directly
      if (key >= '1' && key <= '9') {
        const slotIndex = parseInt(key) - 1;
        
        // Find all available time slot buttons
        const timeSlots = document.querySelectorAll(
          'button[class*="ReservationButton"], ' +
          'button[data-test-id*="time-slot"], ' +
          'button[class*="time"], ' +
          '.ReservationButton button, ' +
          'button[type="button"]'
        );
        
        // Filter to only highlighted slots (those near preferred time)
        const preferredHour = parseInt(settings.preferredTime.split(':')[0]);
        
        const highlightedSlots = Array.from(timeSlots).filter(button => {
          const text = button.textContent.trim();
          const isVisible = button.offsetParent !== null;
          const notDisabled = !button.disabled;
          const hasTime = /\d{1,2}:\d{2}/.test(text) || text.match(/\d{1,2}\s*(AM|PM)/i);
          
          if (!isVisible || !notDisabled || !hasTime) return false;
          
          // Check if this slot is within 1 hour of preferred time
          const slotHour = extractHour(text);
          if (slotHour && Math.abs(slotHour - preferredHour) <= 1) {
            return true;
          }
          
          return false;
        });
        
        console.log('Quick Book: Found', highlightedSlots.length, 'highlighted time slots near', settings.preferredTime);
        
        if (highlightedSlots[slotIndex]) {
          console.log('Quick Book: Clicking time slot', slotIndex + 1, ':', highlightedSlots[slotIndex].textContent.trim());
          highlightedSlots[slotIndex].click();
        } else {
          console.log('Quick Book: Highlighted time slot', slotIndex + 1, 'not found (only', highlightedSlots.length, 'highlighted slots available)');
        }
        return;
      }
      
      // Press 'B' to quickly click the first available booking button
      if (key === 'b' || key === 'B') {
        console.log('Quick Book: B pressed, searching for Reserve button...');
        
        // Search for all buttons
        const allButtons = document.querySelectorAll('button');
        console.log('Quick Book: Found', allButtons.length, 'total buttons');
        
        let bookButton = null;
        
        // Look for buttons with reserve/book text
        for (const button of allButtons) {
          const text = button.textContent.toLowerCase().trim();
          const isVisible = button.offsetParent !== null;
          const notDisabled = !button.disabled;
          
          console.log('Quick Book: Checking button:', text, 'visible:', isVisible, 'enabled:', notDisabled);
          
          if ((text.includes('reserve now') || text.includes('reserve') || text.includes('book') || text.includes('confirm')) && 
              isVisible && notDisabled) {
            bookButton = button;
            console.log('Quick Book: FOUND MATCH!', text);
            break;
          }
        }
        
        if (bookButton) {
          console.log('Quick Book: Clicking button:', bookButton.textContent.trim());
          bookButton.click();
        } else {
          console.log('Quick Book: No booking button found');
        }
      }
      
      // Press 'C' to confirm booking
      if (key === 'c' || key === 'C') {
        const confirmButton = document.querySelector('button[type="submit"], button[class*="ConfirmButton"], button[class*="confirm"]');
        if (confirmButton && !confirmButton.disabled) {
          confirmButton.click();
          console.log('Quick Book: Confirm button clicked!');
        } else {
          console.log('Quick Book: No confirm button found');
        }
      }
    };
    
    // Attach to multiple targets with capture
    window.addEventListener('keydown', handleKeyDown, true);
    document.addEventListener('keydown', handleKeyDown, true);
    document.body.addEventListener('keydown', handleKeyDown, true);
    
    console.log('Quick Book: Keyboard shortcuts activated - listeners attached');
    console.log('Quick Book: window listener attached:', typeof window.addEventListener);
    console.log('Quick Book: Try pressing 1-9, B, or C');
  } else {
    console.log('Quick Book: Keyboard shortcuts DISABLED in settings');
  }

  // Auto-highlight available slots
  if (settings.autoHighlight) {
    observeAvailableSlots();
  }

  // Auto-select party size if on booking page
  autoFillPartySize();

  // Add visual indicator
  addQuickBookIndicator();
  
  // Set up auto-refresh if enabled
  setupAutoRefresh();
}

function observeAvailableSlots() {
  const observer = new MutationObserver(function(mutations) {
    highlightAvailableSlots();
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });

  // Initial highlight
  setTimeout(highlightAvailableSlots, 500);
}

function highlightAvailableSlots() {
  // Find all time slot buttons
  const slots = document.querySelectorAll('button[class*="ReservationButton"], button[data-test-id*="time-slot"]');
  
  const preferredHour = parseInt(settings.preferredTime.split(':')[0]);
  
  slots.forEach(slot => {
    const timeText = slot.textContent;
    const slotHour = extractHour(timeText);
    
    if (slotHour && Math.abs(slotHour - preferredHour) <= 1) {
      slot.style.outline = '3px solid #d32f2f';
      slot.style.outlineOffset = '2px';
      slot.style.animation = 'pulse 1.5s infinite';
    }
  });
}

function extractHour(timeText) {
  const match = timeText.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (match) {
    let hour = parseInt(match[1]);
    const period = match[3].toUpperCase();
    
    if (period === 'PM' && hour !== 12) {
      hour += 12;
    } else if (period === 'AM' && hour === 12) {
      hour = 0;
    }
    
    return hour;
  }
  return null;
}

function autoFillPartySize() {
  const partySizeSelectors = [
    'select[name="party_size"]',
    'select[id*="party"]',
    'button[aria-label*="party size"]'
  ];

  partySizeSelectors.forEach(selector => {
    const element = document.querySelector(selector);
    if (element && element.tagName === 'SELECT') {
      element.value = settings.partySize;
      element.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });
}

function addQuickBookIndicator() {
  const indicator = document.createElement('div');
  indicator.id = 'quick-book-indicator';
  indicator.innerHTML = `
    <div style="position: fixed; top: 10px; right: 10px; z-index: 10000; background: #d32f2f; color: white; padding: 8px 12px; border-radius: 4px; font-size: 12px; font-weight: bold; box-shadow: 0 2px 8px rgba(0,0,0,0.2);">
      ⚡ Quick Book Active
      <div style="font-size: 10px; margin-top: 4px; opacity: 0.9;">
        1-9: Select slot | B: Book | C: Confirm
      </div>
    </div>
  `;
  document.body.appendChild(indicator);

  // Remove after 5 seconds
  setTimeout(() => {
    indicator.style.opacity = '0';
    indicator.style.transition = 'opacity 0.5s';
    setTimeout(() => indicator.remove(), 500);
  }, 5000);
}

// Listen for messages from background script
chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
  if (request.action === 'nineAMAlert') {
    showAlertNotification();
  }
});

function showAlertNotification() {
  const alertBox = document.createElement('div');
  alertBox.innerHTML = `
    <div style="position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); z-index: 10001; background: white; padding: 30px; border-radius: 8px; box-shadow: 0 4px 20px rgba(0,0,0,0.3); text-align: center; min-width: 300px;">
      <div style="font-size: 48px; margin-bottom: 10px;">🔔</div>
      <h2 style="margin: 0 0 10px 0; color: #d32f2f;">It's 9:00 AM!</h2>
      <p style="margin: 0; color: #666;">Time to book your reservation!</p>
      <button id="dismissAlert" style="margin-top: 20px; padding: 10px 20px; background: #d32f2f; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: bold;">
        Let's Go!
      </button>
    </div>
  `;
  
  document.body.appendChild(alertBox);

  // Play sound if enabled
  if (settings.soundAlert) {
    const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBg==');
    audio.play().catch(e => console.log('Could not play alert sound'));
  }

  document.getElementById('dismissAlert').addEventListener('click', function() {
    alertBox.remove();
  });
}

function setupAutoRefresh() {
  const secondsBefore = parseInt(settings.autoRefresh);
  
  if (secondsBefore === 0) {
    console.log('Quick Book: Auto-refresh disabled');
    return;
  }
  
  console.log('Quick Book: Auto-refresh enabled -', secondsBefore, 'seconds before 9 AM');
  
  // Check every second if it's time to refresh
  setInterval(function() {
    const now = new Date();
    const hours = now.getHours();
    const minutes = now.getMinutes();
    const seconds = now.getSeconds();
    
    // Check if it's exactly the right time to refresh (e.g., 8:59:58 for 2 seconds before)
    if (hours === 8 && minutes === 59 && seconds === (60 - secondsBefore)) {
      console.log('Quick Book: Auto-refreshing page for 9 AM booking window!');
      location.reload();
    }
  }, 1000);
}

// Add CSS animation
const style = document.createElement('style');
style.textContent = `
  @keyframes pulse {
    0%, 100% { transform: scale(1); }
    50% { transform: scale(1.05); }
  }
`;
document.head.appendChild(style);
