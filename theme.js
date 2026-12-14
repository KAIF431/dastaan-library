// Dastaan Settings & Theme Engine
// Two themes only: Dark Gold (default) and Cream Sepia.
// Font and text-size choices live on the novel reading pages, not here.

(function () {
    const THEME_KEY = 'selectedTheme';
    const THEMES = ['dark', 'cream'];

    function getTheme() {
        const saved = localStorage.getItem(THEME_KEY) || localStorage.getItem('parda_theme') || 'dark';
        // Old choices (Midnight, Emerald) fall back to Dark Gold
        return THEMES.includes(saved) ? saved : 'dark';
    }

    function applySettings() {
        const theme = getTheme();
        document.documentElement.setAttribute('data-theme', theme);
        // Fixed reading font (Literata); old font/size choices no longer apply
        document.documentElement.setAttribute('data-font', 'literata');
        document.documentElement.removeAttribute('data-size');
        if (document.body) {
            document.body.setAttribute('data-theme', theme);
            document.body.setAttribute('data-font', 'literata');
            document.body.removeAttribute('data-size');
        }
        document.querySelectorAll('[data-set-theme]').forEach(btn => {
            const on = btn.getAttribute('data-set-theme') === theme;
            btn.classList.toggle('active', on);
            btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
    }

    const LABELS = { dark: '🌙 Dark Gold theme on', cream: '📜 Cream Sepia theme on' };
    let toastTimer;
    function showToast(text) {
        let t = document.getElementById('themeToast');
        if (!t) {
            t = document.createElement('div');
            t.id = 'themeToast';
            t.setAttribute('role', 'status');
            t.setAttribute('aria-live', 'polite');
            document.body.appendChild(t);
        }
        t.textContent = text;
        requestAnimationFrame(() => t.classList.add('show'));
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
    }

    window.setTheme = function (themeId) {
        if (!THEMES.includes(themeId)) themeId = 'dark';
        if (themeId === getTheme() && document.documentElement.getAttribute('data-theme') === themeId) return;
        localStorage.setItem(THEME_KEY, themeId);
        const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const root = document.documentElement;
        if (!reduce && document.startViewTransition) {
            // Whole page crossfades from the old theme to the new one
            document.startViewTransition(applySettings);
        } else if (!reduce) {
            root.classList.add('theme-anim');
            applySettings();
            setTimeout(() => root.classList.remove('theme-anim'), 700);
        } else {
            applySettings();
        }
        showToast(LABELS[themeId]);
    };

    applySettings();

    let lastFocus = null;

    window.openSettingsModal = function (e) {
        if (e && e.preventDefault) e.preventDefault();
        const panel = document.getElementById('pardaSettingsPanel');
        const overlay = document.getElementById('pardaSettingsOverlay');
        if (!panel) return;
        lastFocus = document.activeElement;
        panel.classList.add('active');
        if (overlay) overlay.classList.add('active');
        document.documentElement.classList.add('settings-open');
        const closeBtn = panel.querySelector('.settings-close');
        if (closeBtn) setTimeout(() => closeBtn.focus(), 50);
    };

    window.closeSettingsModal = function () {
        const panel = document.getElementById('pardaSettingsPanel');
        const overlay = document.getElementById('pardaSettingsOverlay');
        if (panel) panel.classList.remove('active');
        if (overlay) overlay.classList.remove('active');
        document.documentElement.classList.remove('settings-open');
        if (lastFocus && lastFocus.focus) lastFocus.focus();
    };

    document.addEventListener('keydown', (e) => {
        const panel = document.getElementById('pardaSettingsPanel');
        if (e.key === 'Escape' && panel && panel.classList.contains('active')) window.closeSettingsModal();
    });

    function mountPardaSettingsSystem() {
        if (document.getElementById('pardaSettingsPanel')) return;

        const overlay = document.createElement('div');
        overlay.id = 'pardaSettingsOverlay';
        overlay.onclick = window.closeSettingsModal;

        const panel = document.createElement('div');
        panel.id = 'pardaSettingsPanel';
        panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-modal', 'true');
        panel.setAttribute('aria-labelledby', 'settingsTitle');

        const current = getTheme();

        panel.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--border-color); padding-bottom: 14px; margin-bottom: 20px;">
                <h3 id="settingsTitle" style="font-family: 'Cormorant Garamond', serif; font-size: 1.5rem; color: var(--accent-gold); margin: 0; font-style: italic;">Theme</h3>
                <button type="button" class="settings-close" onclick="window.closeSettingsModal()" aria-label="Close settings">✕</button>
            </div>

            <div class="settings-grid-options" style="margin-bottom: 0;">
                <button type="button" class="settings-opt-btn ${current === 'dark' ? 'active' : ''}" data-set-theme="dark" aria-pressed="${current === 'dark'}" onclick="window.setTheme('dark')">🌙 Dark Gold</button>
                <button type="button" class="settings-opt-btn ${current === 'cream' ? 'active' : ''}" data-set-theme="cream" aria-pressed="${current === 'cream'}" onclick="window.setTheme('cream')">📜 Cream Sepia</button>
            </div>
            <div data-install-dastaan style="margin-top: 18px; padding-top: 16px; border-top: 1px solid var(--border-color); text-align: center;">
                <button type="button" class="settings-opt-btn" style="width: 100%; border-color: var(--accent-gold); color: var(--accent-gold); font-weight: 600;">📲 Install Dastaan App</button>
            </div>
        `;

        document.body.appendChild(overlay);
        document.body.appendChild(panel);

        // Add a Settings link to the header menu if the page doesn't have one
        const navLinks = document.getElementById('navLinks');
        if (navLinks && !document.getElementById('pardaHeaderSettingsBtn')) {
            const settingsBtn = document.createElement('a');
            settingsBtn.id = 'pardaHeaderSettingsBtn';
            settingsBtn.href = '#';
            settingsBtn.className = 'hover:text-gold hover:opacity-100 transition cursor-pointer';
            settingsBtn.innerHTML = '⚙️ Settings';
            settingsBtn.onclick = window.openSettingsModal;
            navLinks.appendChild(settingsBtn);
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            applySettings();
            mountPardaSettingsSystem();
        });
    } else {
        applySettings();
        mountPardaSettingsSystem();
    }
})();
