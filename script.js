// script.js
document.addEventListener('DOMContentLoaded', () => {
  const htmlElement = document.documentElement;
  const colorSchemeMeta = document.querySelector('meta[name="color-scheme"]');
  const themeToggleBtns = document.querySelectorAll('.theme-toggle');
  const systemDarkQuery = window.matchMedia('(prefers-color-scheme: dark)');

  function getStoredScheme() {
    try {
      const value = localStorage.getItem('color-scheme');
      return value === 'light' || value === 'dark' ? value : null;
    } catch {
      return null;
    }
  }

  function getResolvedScheme() {
    const stored = getStoredScheme();
    if (stored) return stored;
    return systemDarkQuery.matches ? 'dark' : 'light';
  }

  function applyTheme(storedOverride) {
    const resolved = storedOverride || (systemDarkQuery.matches ? 'dark' : 'light');

    htmlElement.classList.remove('light', 'dark');
    htmlElement.classList.add(resolved);

    if (colorSchemeMeta) {
      colorSchemeMeta.setAttribute('content', storedOverride || 'light dark');
    }

    themeToggleBtns.forEach((btn) => {
      const icon = btn.querySelector('.material-symbols-outlined');
      const isDark = resolved === 'dark';
      if (icon) {
        icon.textContent = isDark ? 'light_mode' : 'dark_mode';
      }
      btn.setAttribute('aria-pressed', String(isDark));
      btn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
      btn.setAttribute('title', isDark ? 'Switch to light mode' : 'Switch to dark mode');
    });
  }

  applyTheme(getStoredScheme());

  themeToggleBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const currentResolved = getResolvedScheme();
      const target = currentResolved === 'dark' ? 'light' : 'dark';
      const systemDefault = systemDarkQuery.matches ? 'dark' : 'light';

      try {
        if (target === systemDefault) {
          localStorage.removeItem('color-scheme');
          applyTheme(null);
        } else {
          localStorage.setItem('color-scheme', target);
          applyTheme(target);
        }
      } catch {
        applyTheme(target);
      }
    });
  });

  systemDarkQuery.addEventListener('change', () => {
    if (!getStoredScheme()) {
      applyTheme(null);
    }
  });

  window.addEventListener('storage', (event) => {
    if (event.key === 'color-scheme') {
      applyTheme(getStoredScheme());
    }
  });

  // Mobile navigation drawer (<dialog>)
  const navDrawer = document.getElementById('mobile-nav-drawer');
  const navOpenBtn = document.getElementById('mobile-nav-open');
  const navCloseBtn = document.getElementById('mobile-nav-close');

  if (navDrawer && navOpenBtn) {
    navOpenBtn.addEventListener('click', () => {
      if (typeof navDrawer.showModal === 'function') {
        navDrawer.showModal();
      } else {
        navDrawer.setAttribute('open', '');
      }
      navOpenBtn.setAttribute('aria-expanded', 'true');
    });

    const closeDrawer = () => {
      if (typeof navDrawer.close === 'function') {
        navDrawer.close();
      } else {
        navDrawer.removeAttribute('open');
      }
      navOpenBtn.setAttribute('aria-expanded', 'false');
    };

    if (navCloseBtn) {
      navCloseBtn.addEventListener('click', closeDrawer);
    }

    navDrawer.addEventListener('click', (event) => {
      if (event.target === navDrawer) {
        closeDrawer();
      }
    });

    navDrawer.addEventListener('close', () => {
      navOpenBtn.setAttribute('aria-expanded', 'false');
    });
  }

  // Fallback for Invoker Commands (<button commandfor="..." command="show-modal">)
  if (!('commandForElement' in HTMLButtonElement.prototype)) {
    document.querySelectorAll('button[commandfor]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = document.getElementById(btn.getAttribute('commandfor'));
        const cmd = btn.getAttribute('command');
        if (!target) return;
        if (cmd === 'show-modal' && typeof target.showModal === 'function') {
          target.showModal();
        } else if (cmd === 'close' && typeof target.close === 'function') {
          target.close();
        }
      });
    });
  }

  // Close site-modal dialogs when clicking backdrop
  document.querySelectorAll('dialog.site-modal').forEach((dialog) => {
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog && typeof dialog.close === 'function') {
        dialog.close();
      }
    });
  });

  // Print / Save as PDF buttons (CV and Statement of Purpose)
  const printCvBtn = document.getElementById('print-cv-btn');
  if (printCvBtn) {
    printCvBtn.addEventListener('click', () => window.print());
  }

  const printSopBtn = document.getElementById('print-sop-btn');
  if (printSopBtn) {
    printSopBtn.addEventListener('click', () => window.print());
  }

  // Share portfolio button (index.html footer)
  const shareBtn = document.getElementById('share-portfolio-btn');
  const shareStatus = document.getElementById('share-status');
  if (shareBtn) {
    shareBtn.addEventListener('click', async () => {
      const shareData = {
        title: document.title,
        text: 'Portfolio of Y. L. Daham H. Yakandawala — The Strategic Scholar',
        url: window.location.href
      };
      try {
        if (navigator.share) {
          await navigator.share(shareData);
          if (shareStatus) shareStatus.textContent = 'Shared successfully.';
        } else if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(window.location.href);
          if (shareStatus) shareStatus.textContent = 'Link copied to clipboard.';
        }
      } catch {
        // User cancelled share or clipboard blocked
      }
    });
  }

  // Contact form validation and mailto/copy workflow (contact.html)
  const contactForm = document.getElementById('contact-form');
  if (contactForm) {
    const fields = Array.from(contactForm.querySelectorAll('input, select, textarea'));
    const statusBox = document.getElementById('form-status');
    const statusMessage = document.getElementById('form-status-message');
    const copyDraftBtn = document.getElementById('copy-draft-btn');
    let lastFormattedMessage = '';

    const validateField = (field) => {
      const errorEl = document.getElementById(`${field.id}-error`);
      const valid = field.checkValidity();
      field.setAttribute('aria-invalid', String(!valid));
      if (errorEl) {
        if (!valid) {
          if (field.validity.valueMissing) {
            errorEl.textContent = 'This field is required.';
          } else if (field.validity.typeMismatch) {
            errorEl.textContent = 'Please enter a valid email address.';
          } else if (field.validity.tooShort) {
            errorEl.textContent = `Please enter at least ${field.minLength} characters.`;
          } else {
            errorEl.textContent = field.validationMessage;
          }
          errorEl.classList.remove('hidden');
        } else {
          errorEl.textContent = '';
          errorEl.classList.add('hidden');
        }
      }
      return valid;
    };

    fields.forEach((field) => {
      field.addEventListener('blur', () => {
        if (field.value.trim() !== '' || field.getAttribute('aria-invalid') === 'true') {
          validateField(field);
        }
      });
      field.addEventListener('input', () => {
        if (field.getAttribute('aria-invalid') === 'true') {
          validateField(field);
        }
      });
    });

    contactForm.addEventListener('submit', (event) => {
      event.preventDefault();
      let firstInvalid = null;
      let allValid = true;

      fields.forEach((field) => {
        const ok = validateField(field);
        if (!ok && !firstInvalid) {
          firstInvalid = field;
          allValid = false;
        }
      });

      if (!allValid && firstInvalid) {
        firstInvalid.focus();
        return;
      }

      const data = new FormData(contactForm);
      const name = String(data.get('name') || '').trim();
      const email = String(data.get('email') || '').trim();
      const subject = String(data.get('subject') || 'Inquiry').trim();
      const message = String(data.get('message') || '').trim();

      const mailSubject = `[Portfolio Inquiry] ${subject} — ${name}`;
      const mailBody = `From: ${name} (${email})\nCategory: ${subject}\n\n${message}`;
      lastFormattedMessage = `To: dahamharshana@icloud.com\nSubject: ${mailSubject}\n\n${mailBody}`;

      const mailtoUrl = `mailto:dahamharshana@icloud.com?subject=${encodeURIComponent(mailSubject)}&body=${encodeURIComponent(mailBody)}`;
      window.location.href = mailtoUrl;

      if (statusBox && statusMessage) {
        statusMessage.textContent =
          'Your email application has been opened with your message pre-filled. If no mail client opened, use the button below to copy your draft.';
        statusBox.classList.remove('hidden');
      }
    });

    if (copyDraftBtn) {
      copyDraftBtn.addEventListener('click', async () => {
        if (!lastFormattedMessage) return;
        try {
          await navigator.clipboard.writeText(lastFormattedMessage);
          copyDraftBtn.textContent = 'Copied to clipboard';
          setTimeout(() => {
            copyDraftBtn.textContent = 'Copy message draft';
          }, 2500);
        } catch {
          copyDraftBtn.textContent = 'Email: dahamharshana@icloud.com';
        }
      });
    }
  }

  // Graceful fallback if external remote image fails to load offline
  document.querySelectorAll('img').forEach((img) => {
    img.addEventListener('error', () => {
      img.classList.add('opacity-0');
    });
  });
});
