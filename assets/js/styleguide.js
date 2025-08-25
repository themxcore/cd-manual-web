/**
 * TRIOTRONIK Styleguide JavaScript
 * Bootstrap 5.3.x optimized
 */

// Initialize AOS animations (safe)
try {
  if (window.AOS && typeof AOS.init === 'function') {
    AOS.init({ duration: 800, easing: 'ease-in-out', once: true, offset: 100 });
  }
} catch (_) {}

// TRIOTRONIK Styleguide Utilities
const TRIOTRONIKStyleguide = {
  // Initialize all components
  init() {
    this.ensureBootstrapFallback();
    this.initTooltips();
    this.installTooltipOnDemand();
    this.initFormValidation();
    this.initFontPreview();
    this.initDarkMode();
    this.initToasts();
    this.initModalPortal();
  },

  // Internal helper: determine if a tooltip element should auto-init
  _shouldAutoInitTooltip(el) {
    // Preferred attribute
    const autoInitAttr = el.getAttribute('data-tooltip-auto-init');
    if (autoInitAttr !== null) {
      const v = autoInitAttr.trim().toLowerCase();
      if (v === 'false' || v === '0' || v === 'off' || v === 'no') return false;
      return true; // any other value or empty means allow
    }
    // Backward-compat: legacy attribute from previous iteration
    const legacy = (el.getAttribute('data-tt-tooltip') || '').trim().toLowerCase();
    if (legacy === 'manual' || legacy === 'off' || legacy === 'false' || legacy === '0' || legacy === 'no') return false;
    return true;
  },

  // Initialize Bootstrap tooltips with sensible defaults
  initTooltips(options = {}) {
    if (!window.bootstrap || !bootstrap.Tooltip) {
      // Defer until Bootstrap is available
      return;
    }

    const defaults = {
      container: 'body',
      boundary: 'viewport',
      placement: 'top',
      trigger: 'hover focus',
      delay: { show: 120, hide: 70 }
    };

    const nodes = document.querySelectorAll('[data-bs-toggle="tooltip"]');
    if (!this._ttLogged) {
      this._ttLogged = true;
      try { console.info(`[TT] bootstrap.Tooltip ready=${!!(window.bootstrap && bootstrap.Tooltip)} | candidates=${nodes.length}`); } catch(e) {}
    }
    nodes.forEach(el => {
      if (!this._shouldAutoInitTooltip(el)) return;

      // Ensure title is present for (re)inits (Bootstrap stores it in data-bs-original-title)
      const existingTitle = el.getAttribute('data-bs-title') || el.getAttribute('title') || el.getAttribute('data-bs-original-title');
      if (existingTitle && !el.getAttribute('data-bs-title')) {
        el.setAttribute('data-bs-title', existingTitle);
      }

      // Compose custom class based on user-provided class and current theme
      const userClass = (el.getAttribute('data-bs-custom-class') || '').trim();
      const isDark = document.body.classList.contains('dark-mode');
      const themeClass = isDark ? 'tt-tooltip-dark' : '';
      const customClass = [userClass || 'tt-tooltip', themeClass].filter(Boolean).join(' ');

      // Respect element data attributes
      const trigger = el.getAttribute('data-bs-trigger') || defaults.trigger;
      const placement = el.getAttribute('data-bs-placement') || defaults.placement;
      const html = el.hasAttribute('data-bs-html');

      const config = { ...defaults, ...options, customClass, trigger, placement };
      if (html) {
        config.html = true;
        config.sanitize = false; // doc content controlled
      }

      try {
        const existing = bootstrap.Tooltip.getInstance(el);
        if (existing) existing.dispose();
        new bootstrap.Tooltip(el, config);
      } catch (err) {
        console.error('Failed to init tooltip for element', el, err);
      }
    });
  },

  // Helper to reinitialize tooltips on dynamic content areas
  refreshTooltipsWithin(root = document) {
    if (!window.bootstrap || !bootstrap.Tooltip) return;
    const scope = root instanceof Element ? root : document;
    const nodes = scope.querySelectorAll('[data-bs-toggle="tooltip"]');
    nodes.forEach(el => {
      if (!this._shouldAutoInitTooltip(el)) return;

      try {
        const existing = bootstrap.Tooltip.getInstance(el);
        if (existing) existing.dispose();

        // Ensure title is present when re-initializing
        const existingTitle = el.getAttribute('data-bs-title') || el.getAttribute('title') || el.getAttribute('data-bs-original-title');
        if (existingTitle && !el.getAttribute('data-bs-title')) {
          el.setAttribute('data-bs-title', existingTitle);
        }

        const userClass = (el.getAttribute('data-bs-custom-class') || '').trim();
        const isDark = document.body.classList.contains('dark-mode');
        const themeClass = isDark ? 'tt-tooltip-dark' : '';
        const customClass = [userClass || 'tt-tooltip', themeClass].filter(Boolean).join(' ');

        const trigger = el.getAttribute('data-bs-trigger') || 'hover focus';
        const placement = el.getAttribute('data-bs-placement') || 'top';
        const html = el.hasAttribute('data-bs-html');
        const cfg = { container: 'body', boundary: 'viewport', placement, trigger, delay: { show: 120, hide: 70 }, customClass };
        if (html) { cfg.html = true; cfg.sanitize = false; }
        new bootstrap.Tooltip(el, cfg);
      } catch (err) {
        console.error('Failed to refresh tooltip for element', el, err);
      }
    });
  },

  // Install on-demand initializer to ensure tooltips exist when hovered/focused
  installTooltipOnDemand() {
    if (!window.bootstrap || !bootstrap.Tooltip) return;
    const ensure = (startEl, evtType) => {
      const el = (startEl && startEl.closest) ? startEl.closest('[data-bs-toggle="tooltip"]') : null;
      if (!el) return;
      if (!this._shouldAutoInitTooltip(el)) return;
      let tip = bootstrap.Tooltip.getInstance(el);
      let created = false;
      if (!tip) {
        try {
          // Ensure title is present for first-time init
          const existingTitle = el.getAttribute('data-bs-title') || el.getAttribute('title') || el.getAttribute('data-bs-original-title');
          if (existingTitle && !el.getAttribute('data-bs-title')) {
            el.setAttribute('data-bs-title', existingTitle);
          }
          const userClass = (el.getAttribute('data-bs-custom-class') || '').trim();
          const isDark = document.body.classList.contains('dark-mode');
          const themeClass = isDark ? 'tt-tooltip-dark' : '';
          const customClass = [userClass || 'tt-tooltip', themeClass].filter(Boolean).join(' ');
          const trigger = el.getAttribute('data-bs-trigger') || 'hover focus';
          const placement = el.getAttribute('data-bs-placement') || 'top';
          const html = el.hasAttribute('data-bs-html');
          const cfg = { container: 'body', boundary: 'viewport', placement, trigger, delay: { show: 120, hide: 70 }, customClass };
          if (html) { cfg.html = true; cfg.sanitize = false; }
          tip = new bootstrap.Tooltip(el, cfg);
          created = true;
        } catch (err) {
          console.error('On-demand tooltip init failed', el, err);
        }
      }
      if (tip && created && (evtType === 'mouseover' || evtType === 'focusin')) {
        try { tip.show(); } catch(_) {}
      }
    };
    document.addEventListener('mouseover', (e) => ensure(e.target, 'mouseover'), { passive: true });
    document.addEventListener('focusin', (e) => ensure(e.target, 'focusin'));
  },

  // Form validation with UX & accessibility improvements
  initFormValidation() {
    const forms = document.querySelectorAll('.needs-validation');

    const getLabelText = (field) => {
      // Try associated label via for= or closest form-floating label/legend
      let text = '';
      if (field.id) {
        const lbl = field.form && field.form.querySelector(`label[for="${field.id}"]`);
        if (lbl) text = lbl.textContent.trim();
      }
      if (!text) {
        const wrap = field.closest('.form-floating, .mb-4, fieldset');
        const lbl2 = wrap ? wrap.querySelector('label, legend') : null;
        if (lbl2) text = lbl2.textContent.trim();
      }
      return text || field.name || field.id || 'Feld';
    };

    const setFieldValidityState = (field) => {
      // Handle radio groups: consider the first of the group
      if (field.type === 'radio') {
        const group = field.form.querySelectorAll(`input[type=\"radio\"][name=\"${field.name}\"]`);
        const anyChecked = Array.from(group).some(r => r.checked);
        group.forEach(r => {
          r.setAttribute('aria-invalid', String(!anyChecked));
        });
        const fieldset = field.closest('fieldset') || field.parentElement;
        const errEl = fieldset && fieldset.querySelector('.invalid-feedback');
        if (errEl) {
          errEl.style.display = anyChecked ? 'none' : '';
        }
        return !anyChecked;
      }

      const invalid = !field.checkValidity();
      field.classList.toggle('is-invalid', invalid);
      field.classList.toggle('is-valid', !invalid);
      field.setAttribute('aria-invalid', String(invalid));
      // Ensure aria-describedby includes the error element id if present
      const err = field.closest('.position-relative, .form-floating, div').querySelector('.invalid-feedback');
      if (err && err.id) {
        const ids = new Set((field.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean));
        ids.add(err.id);
        field.setAttribute('aria-describedby', Array.from(ids).join(' '));
      }
      return invalid;
    };

    const buildErrorSummary = (form) => {
      const summary = form.querySelector('.tt-error-summary');
      if (!summary) return;
      const list = summary.querySelector('ul');
      if (!list) return;
      list.innerHTML = '';
      const invalidFields = Array.from(form.querySelectorAll(':invalid'));
      invalidFields.forEach(f => {
        // Skip hidden elements
        const style = window.getComputedStyle(f);
        if (style && style.display === 'none') return;
        const li = document.createElement('li');
        const a = document.createElement('a');
        const targetId = f.id || f.name;
        if (targetId) a.setAttribute('href', `#${targetId}`);
        a.textContent = getLabelText(f);
        a.addEventListener('click', (e) => {
          e.preventDefault();
          const target = form.querySelector(`#${targetId}`) || f;
          target.scrollIntoView({ behavior: 'smooth', block: 'center' });
          target.focus({ preventScroll: true });
        });
        li.appendChild(a);
        list.appendChild(li);
      });
      summary.classList.toggle('d-none', invalidFields.length === 0);
      if (invalidFields.length > 0) {
        summary.focus();
      }
    };

    forms.forEach(form => {
      // Live validation on blur/input for better UX
      form.addEventListener('input', (e) => {
        const t = e.target;
        if (!(t instanceof HTMLInputElement || t instanceof HTMLSelectElement || t instanceof HTMLTextAreaElement)) return;
        setFieldValidityState(t);
      });
      form.addEventListener('blur', (e) => {
        const t = e.target;
        if (!(t instanceof HTMLInputElement || t instanceof HTMLSelectElement || t instanceof HTMLTextAreaElement)) return;
        setFieldValidityState(t);
      }, true);

      form.addEventListener('submit', event => {
        event.preventDefault();
        event.stopPropagation();

        // Evaluate all inputs/selects/textarea
        const fields = form.querySelectorAll('input, select, textarea');
        let hasInvalid = false;
        fields.forEach(f => { if (setFieldValidityState(f)) hasInvalid = true; });

        if (hasInvalid || !form.checkValidity()) {
          const firstInvalid = form.querySelector(':invalid, .is-invalid');
          buildErrorSummary(form);
          if (firstInvalid) {
            firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
            try { firstInvalid.focus(); } catch(_) {}
          }
        } else {
          // Clear summary and proceed
          const summary = form.querySelector('.tt-error-summary');
          if (summary) summary.classList.add('d-none');
          this.handleFormSubmit(form);
        }

        form.classList.add('was-validated');
      }, false);
    });
  },

  // Handle successful form submission
  handleFormSubmit(form) {
    const progressWrapper = form.querySelector('.progress');
    const progressBar = form.querySelector('.progress-bar');
    
    if (progressWrapper && progressBar) {
      progressWrapper.classList.remove('d-none');
      this.animateProgress(progressBar);
    } else {
      this.showSuccessToast('Formular erfolgreich gesendet!');
    }
  },

  // Animate progress bar
  animateProgress(progressBar) {
    let progress = 0;
    const interval = setInterval(() => {
      progress += 10;
      progressBar.style.width = `${progress}%`;
      progressBar.textContent = `${progress}%`;
      
      if (progress >= 100) {
        clearInterval(interval);
        setTimeout(() => {
          progressBar.textContent = "Abgeschlossen!";
          progressBar.classList.replace('bg-success', 'bg-primary');
        }, 500);
      }
    }, 200);
  },

  // Initialize font preview functionality
  initFontPreview() {
    const fontSelect = document.getElementById('fontSelect');
    const fontSize = document.getElementById('fontSize');
    const fontStyle = document.getElementById('fontStyle');
    const previewText = document.getElementById('previewText');
    const output = document.getElementById('fontPreviewOutput');

    if (!fontSelect || !fontSize || !fontStyle || !previewText || !output) {
      return; // Elements not found, skip initialization
    }

    const updateFontPreview = () => {
      const fontVar = getComputedStyle(document.documentElement)
        .getPropertyValue(fontSelect.value.replace('var(', '').replace(')', ''))
        .trim();
      
      output.style.fontFamily = fontVar;
      output.style.fontSize = fontSize.value;
      
      const style = fontStyle.value;
      output.style.fontWeight = style.includes('bold') ? 'bold' : 'normal';
      output.style.fontStyle = style.includes('italic') ? 'italic' : 'normal';
      
      output.textContent = previewText.value;
    };

    // Event listeners
    fontSelect.addEventListener('change', updateFontPreview);
    fontSize.addEventListener('change', updateFontPreview);
    fontStyle.addEventListener('change', updateFontPreview);
    previewText.addEventListener('input', updateFontPreview);

    // Initial preview update
    updateFontPreview();

    // Theme toggle for preview
    const themeToggle = document.getElementById('fontPreviewThemeToggle');
    const fontPreviewContainer = document.getElementById('fontPreviewContainer');
    
    if (themeToggle && fontPreviewContainer) {
      themeToggle.addEventListener('change', function () {
        if (this.checked) {
          fontPreviewContainer.classList.remove('bg-light', 'text-dark');
          fontPreviewContainer.classList.add('bg-dark', 'text-white');
        } else {
          fontPreviewContainer.classList.remove('bg-dark', 'text-white');
          fontPreviewContainer.classList.add('bg-light', 'text-dark');
        }
      });
    }
  },

  // Initialize dark mode toggle
  initDarkMode() {
    const globalThemeToggle = document.getElementById('globalThemeToggle');
    
    if (globalThemeToggle) {
      const applyTheme = (enabled) => {
        document.body.classList.toggle('dark-mode', enabled);
        // Also set Bootstrap's theme attribute so native components adapt
        const theme = enabled ? 'dark' : 'light';
        try { document.documentElement.setAttribute('data-bs-theme', theme); } catch(_) {}
        // Re-init tooltips to apply theme class
        TRIOTRONIKStyleguide.refreshTooltipsWithin(document);
      };

      globalThemeToggle.addEventListener('change', () => {
        const enabled = globalThemeToggle.checked;
        localStorage.setItem('darkMode', enabled);
        applyTheme(enabled);
      });
      
      // Load saved preference
      const savedDarkMode = localStorage.getItem('darkMode') === 'true';
      globalThemeToggle.checked = savedDarkMode;
      applyTheme(savedDarkMode);
    }
  },

  // Ensure modals are portaled to <body> to avoid stacking contexts (e.g., AOS transforms)
  initModalPortal() {
    const modals = document.querySelectorAll('.modal');
    modals.forEach(modalEl => {
      modalEl.addEventListener('show.bs.modal', () => {
        if (modalEl.parentElement !== document.body) {
          document.body.appendChild(modalEl);
        }
      });
    });
  },

  // Initialize toast notifications (demo welcome toast)
  initToasts() {
    // Build default containers for common placements on-demand
    const defaultPlacements = ['bottom-end'];
    defaultPlacements.forEach(p => this.getToastContainer(p));
  },

  // Public helpers
  showSuccessToast(message, opts = {}) { this.showToast({ message, type: 'success', ...opts }); },
  showErrorToast(message, opts = {})   { this.showToast({ message, type: 'danger',  ...opts }); },
  showInfoToast(message, opts = {})    { this.showToast({ message, type: 'info',    ...opts }); },
  showWarningToast(message, opts = {}) { this.showToast({ message, type: 'warning', ...opts }); },

  /**
   * showToast(options)
   * options: {
   *   title?: string,
   *   message: string,
   *   type?: 'success'|'info'|'warning'|'danger'|'neutral',
   *   placement?: 'top-start'|'top-center'|'top-end'|'bottom-start'|'bottom-center'|'bottom-end',
   *   delay?: number (ms), autohide?: boolean,
   *   icon?: string (Bootstrap Icon class),
   *   action?: { label: string, onClick: Function }
   * }
   */
  showToast({ title = '', message = '', type = 'neutral', placement = 'bottom-end', delay = 4000, autohide = true, icon = '', action = null } = {}) {
    if (!message) return;

    const container = this.getToastContainer(placement);

    const id = `tt-toast-${Date.now()}-${Math.floor(Math.random()*1000)}`;
    const iconHTML = icon ? `<i class="bi ${icon} me-2"></i>` : '';
    const titleHTML = title ? `<strong class="me-auto">${iconHTML}${title}</strong>` : '';
    const typeAttr = `data-type="${type}"`;

    const toastHTML = `
      <div id="${id}" class="toast tt-toast position-relative" ${typeAttr} role="status" aria-live="polite" aria-atomic="true">
        ${title || action ? `
        <div class="toast-header">
          ${titleHTML}
          ${action ? `<button class="btn btn-sm btn-light ms-2 tt-toast-action">${action.label}</button>` : ''}
          <button type="button" class="btn-close ms-auto" data-bs-dismiss="toast" aria-label="Schließen"></button>
        </div>` : ''}
        <div class="toast-body">${!title && icon ? iconHTML : ''}${message}</div>
        <div class="tt-toast-progress"></div>
      </div>`;

    container.insertAdjacentHTML('beforeend', toastHTML);
    const el = container.lastElementChild;

    const toast = new bootstrap.Toast(el, { delay, autohide });
    toast.show();

    // Progress bar animation (only when autohide)
    if (autohide && delay > 0) {
      const bar = el.querySelector('.tt-toast-progress');
      if (bar) {
        // use tiny timeout so transition can apply
        setTimeout(() => { bar.style.transitionDuration = `${delay}ms`; bar.style.transform = 'scaleX(0)'; }, 30);
      }
    }

    // Handle custom action
    if (action && typeof action.onClick === 'function') {
      const btn = el.querySelector('.tt-toast-action');
      if (btn) {
        btn.addEventListener('click', () => action.onClick(el));
      }
    }

    // Cleanup after hide
    el.addEventListener('hidden.bs.toast', () => el.remove());
  },

  // Create or get a toast container for a placement
  getToastContainer(placement = 'bottom-end') {
    let container = document.querySelector(`.tt-toast-container[data-placement="${placement}"]`);
    if (!container) {
      container = document.createElement('div');
      container.className = 'tt-toast-container';
      container.dataset.placement = placement;
      document.body.appendChild(container);
    }
    return container;
  }
};

// Global function for backward compatibility
window.showToast = function() {
  const toastEl = document.getElementById('liveToast');
  if (toastEl) {
    new bootstrap.Toast(toastEl).show();
  }
};

// Initialize when DOM is ready
(function initWhenReady() {
  const start = () => {
    try { TRIOTRONIKStyleguide.init(); } catch (e) { console.error('Styleguide init failed', e); }

    // Optional: observe DOM changes to auto-refresh tooltips in dynamically injected content
    const observer = new MutationObserver(mutations => {
      for (const m of mutations) {
        if (m.addedNodes && m.addedNodes.length > 0) {
          TRIOTRONIKStyleguide.refreshTooltipsWithin(document);
          break;
        }
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();

// Bootstrap fallback loader (exposed and used during init)
TRIOTRONIKStyleguide.ensureBootstrapFallback = function(){
  try {
    if (!(window.bootstrap && bootstrap.Tooltip)) {
      var s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/bootstrap/5.3.2/js/bootstrap.bundle.min.js';
      s.defer = true;
      s.onload = function(){
        try { TRIOTRONIKStyleguide.initTooltips(); TRIOTRONIKStyleguide.refreshTooltipsWithin(document); } catch(_) {}
      };
      document.head.appendChild(s);
    }
  } catch(_) {}
};

// Expose for console debugging and manual calls
try { window.TRIOTRONIKStyleguide = TRIOTRONIKStyleguide; } catch(e) {}
