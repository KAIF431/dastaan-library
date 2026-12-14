// Global Theme, Font & Text Size Functions
window.applyTheme = function(themeName) {
    if (!themeName) return;
    const t = (themeName === 'default') ? 'dark' : themeName;
    document.documentElement.setAttribute('data-theme', t);
    if (document.body) document.body.setAttribute('data-theme', t);
    localStorage.setItem('selectedTheme', t);
    localStorage.setItem('parda_theme', t);
};

window.applyFont = function(fontName) {
    if (!fontName) return;
    document.documentElement.setAttribute('data-font', fontName);
    if (document.body) document.body.setAttribute('data-font', fontName);
    localStorage.setItem('selectedFont', fontName);
    localStorage.setItem('parda_font', fontName);
};

window.applySize = function(sizeName) {
    if (!sizeName) return;
    document.documentElement.setAttribute('data-size', sizeName);
    if (document.body) document.body.setAttribute('data-size', sizeName);
    localStorage.setItem('selectedSize', sizeName);
    localStorage.setItem('parda_size', sizeName);
};

function loadSavedHomeHighlights() {
    try {
        const saved = localStorage.getItem("user_highlights_" + window.location.pathname);
        if (!saved) return;
        const highlights = JSON.parse(saved);
        if (!Array.isArray(highlights)) return;
        const bodyElements = document.querySelectorAll('.hero-excerpt p, .about-content p, .section-subtitle, .quote-text, .m-desc');
        highlights.forEach(textSnippet => {
            if (!textSnippet || textSnippet.length < 3) return;
            bodyElements.forEach(p => {
                if (p.textContent.includes(textSnippet) && !p.querySelector(`mark.user-highlight[data-hl-text="${CSS.escape(textSnippet)}"]`)) {
                    const regex = new RegExp(`(${textSnippet.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'g');
                    p.innerHTML = p.innerHTML.replace(regex, `<mark class="user-highlight" data-hl-text="${textSnippet}" title="Click to remove highlight">$1</mark>`);
                }
            });
        });
    } catch(e) {}
}

// Global Drawer & Modal Toggles (clean CSS class toggles so animated glass sidebar runs smoothly)
window.closeAllDrawers = function() {
    const panel = document.getElementById('settingsPanel');
    const drawer = document.getElementById('chapterDrawer');
    const overlay = document.getElementById('settingsOverlay');
    const modal = document.getElementById('contactModal');

    if (panel) panel.classList.remove('active');
    if (drawer) drawer.classList.remove('active');
    if (overlay) overlay.classList.remove('active');
    if (modal) modal.classList.remove('active');
    document.documentElement.classList.remove('settings-open');
};

window.openSettings = function(e) {
    if (e && e.preventDefault) e.preventDefault();
    window.closeAllDrawers();
    const panel = document.getElementById('settingsPanel');
    const overlay = document.getElementById('settingsOverlay');
    if (panel) panel.classList.add('active');
    if (overlay) overlay.classList.add('active');
};

window.openChapters = function(e) {
    if (e && e.preventDefault) e.preventDefault();
    window.closeAllDrawers();
    const drawer = document.getElementById('chapterDrawer');
    const overlay = document.getElementById('settingsOverlay');
    if (drawer) drawer.classList.add('active');
    if (overlay) overlay.classList.add('active');
    document.documentElement.classList.add('settings-open');
};

window.openContact = function(e) {
    if (e && e.preventDefault) e.preventDefault();
    window.closeAllDrawers();
    const modal = document.getElementById('contactModal');
    const overlay = document.getElementById('settingsOverlay');
    if (modal) modal.classList.add('active');
    if (overlay) overlay.classList.add('active');
    document.documentElement.classList.add('settings-open');
};

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        const drawer = document.getElementById('chapterDrawer');
        const modal = document.getElementById('contactModal');
        if ((drawer && drawer.classList.contains('active')) || (modal && modal.classList.contains('active'))) {
            window.closeAllDrawers();
        }
    }
});

// ==========================================
// SECRET PASSWORD LOCK SYSTEM (Session-only: locks again when tab closes)
// ==========================================

try { localStorage.removeItem("novel_unlocked"); } catch (e) {}

function isValidNovelPassword(val) {
    const s = (val || "").trim().toLowerCase();
    let h1 = 2166136261, h2 = 5381;
    for (let i = 0; i < s.length; i++) {
        h1 = Math.imul(h1 ^ s.charCodeAt(i), 16777619) >>> 0;
        h2 = (((h2 << 5) + h2) ^ s.charCodeAt(i)) >>> 0;
    }
    return h1 === 1534978354 && h2 === 375001494;
}

function isNovelUnlocked() {
    try { return sessionStorage.getItem("parda_session_unlocked") === "true"; } catch (e) { return false; }
}

function promptNovelUnlock(targetHref) {
    if (isNovelUnlocked()) {
        if (targetHref) window.location.href = targetHref;
        return true;
    }

    let lockModal = document.getElementById("novelLockModal");

    if (!lockModal) {

        lockModal = document.createElement("div");
        lockModal.id = "novelLockModal";
        lockModal.className = "novel-lock-modal active";

        lockModal.style.cssText = "position: fixed; inset: 0; background: rgba(12, 9, 7, 0.95); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); display: flex; align-items: center; justify-content: center; z-index: 999999; padding: 1rem; pointer-events: auto;";

        lockModal.innerHTML = `
            <div class="novel-lock-card" style="background: #16100c; border: 2px solid #e2b857; border-radius: 20px; padding: 2.5rem 1.8rem; width: 100%; max-width: 440px; text-align: center; box-shadow: 0 20px 50px rgba(0,0,0,0.9), 0 0 30px rgba(226,184,87,0.3);">

                <div class="novel-lock-icon" style="font-size: 3rem; margin-bottom: 0.8rem;">
                    🔒
                </div>

                <div class="novel-lock-title" style="font-family: 'Cormorant Garamond', serif; font-size: 1.8rem; color: #e2b857; margin-bottom: 0.4rem;">
                    Chapter Locked
                </div>

                <div class="novel-lock-desc" style="font-family: 'Inter', sans-serif; font-size: 0.88rem; color: #a09585; margin-bottom: 0.8rem; line-height: 1.5;">
                    This chapter is protected by a Secret Access Password.
                </div>

                <div style="font-family: 'Inter', sans-serif; font-size: 0.82rem; color: #e2b857; margin-bottom: 1.5rem; line-height: 1.5;">
                    If you are important person for Kaif, you know the password.
                </div>

                <form id="novelLockForm" class="novel-lock-form" style="display: flex; flex-direction: column; gap: 1rem;">

                    <input
                        type="password"
                        id="novelLockInput"
                        class="novel-lock-input"
                        placeholder="Enter Secret Password"
                        required
                        autocomplete="off"
                        autocorrect="off"
                        autocapitalize="none"
                        spellcheck="false"
                        style="width: 100%; box-sizing: border-box; padding: 0.9rem 1.2rem; border-radius: 12px; border: 1px solid #3a2e22; background: #0c0907; color: #f4ede2; font-family: 'Inter', sans-serif; font-size: 16px; text-align: center; letter-spacing: 2px; outline: none;"
                    >

                    <button
                        type="submit"
                        class="novel-lock-btn"
                        style="width: 100%; padding: 0.9rem; border-radius: 12px; border: none; background: #e2b857; color: #000000; font-family: 'Inter', sans-serif; font-weight: bold; font-size: 0.95rem; cursor: pointer; touch-action: manipulation; position: relative; z-index: 1000000; pointer-events: auto;"
                    >
                        Unlock Chapter 🔓
                    </button>

                </form>

                <div
                    id="novelLockError"
                    class="novel-lock-error"
                    style="color: #ff6b6b; font-size: 0.82rem; font-family: 'Inter', sans-serif; margin-top: 0.8rem; display: none;"
                >
                    ❌ Incorrect Password! Try again.
                </div>

                <button
                    type="button"
                    onclick="closeLockModal()"
                    style="background: none; border: none; color: #a09585; margin-top: 1rem; cursor: pointer; font-size: 0.8rem; text-decoration: underline; padding: 10px; touch-action: manipulation; position: relative; z-index: 1000000; pointer-events: auto;"
                >
                    Cancel / Return
                </button>

            </div>
        `;

        document.body.appendChild(lockModal);

        const lockForm =
            document.getElementById("novelLockForm");

        const unlockButton =
            document.querySelector("#novelLockModal .novel-lock-btn");

        function checkNovelPassword(e) {

            if (e) {
                e.preventDefault();
                e.stopPropagation();
            }

            const inputField =
                document.getElementById("novelLockInput");

            const errorMsg =
                document.getElementById("novelLockError");

            if (!inputField) return;

            const inputVal =
                inputField.value.trim();

            if (isValidNovelPassword(inputVal)) {
                sessionStorage.setItem("parda_session_unlocked", "true");
                updateChapterLockBadges();

                const pendingUrl =
                    lockModal.getAttribute("data-pending-url");

                lockModal.style.display = "none";

                if (pendingUrl) {
                    window.location.href = pendingUrl;
                } else {
                    window.location.reload();
                }

            } else {

                if (errorMsg) {
                    errorMsg.style.display = "block";
                    errorMsg.innerText =
                        "❌ Incorrect Password! Try again.";
                }

                inputField.value = "";

                setTimeout(function() {
                    inputField.focus();
                }, 50);
            }

            return false;
        }

        // PC + Mobile
        if (unlockButton) {

            unlockButton.addEventListener(
                "pointerup",
                checkNovelPassword,
                false
            );

        }

        // Keyboard / Enter
        if (lockForm) {

            lockForm.addEventListener(
                "submit",
                checkNovelPassword,
                false
            );

        }
    }

    if (targetHref) {
        lockModal.setAttribute(
            "data-pending-url",
            targetHref
        );
    }

    lockModal.style.display = "flex";

    const inputField =
        document.getElementById("novelLockInput");

    const errorMsg =
        document.getElementById("novelLockError");

    if (errorMsg) {
        errorMsg.style.display = "none";
    }

    if (inputField) {
        inputField.value = "";

        setTimeout(function() {
            inputField.focus();
        }, 100);
    }

    return false;
}

window.closeLockModal = function() {

    const lockModal =
        document.getElementById("novelLockModal");

    if (lockModal) {
        lockModal.style.display = "none";
    }
};


// ==========================================
// LOCK DIRECT CHAPTER PAGES
// ==========================================

function enforcePageAccessLock() {

    const currentPath =
        window.location.pathname;

    const isLockedChapterPage =
        /chapter([2-9]|1[0-2])\.html$/i.test(
            currentPath
        );

    if (isLockedChapterPage) {

        if (document.readyState === "loading") {

            document.addEventListener(
                "DOMContentLoaded",
                function() {
                    promptNovelUnlock();
                }
            );

        } else {

            promptNovelUnlock();
        }
    }
}

enforcePageAccessLock();


// ==========================================
// CHAPTER LOCK BADGES
// ==========================================

function updateChapterLockBadges() {
    const unlocked = isNovelUnlocked();

    document
        .querySelectorAll(".chapter-link")
        .forEach(function(link) {

            const href =
                link.getAttribute("href") || "";

            const isLockedChapter =
                /chapter([2-9]|1[0-2])\.html$/i.test(
                    href
                );

            if (!isLockedChapter) return;

            let badge =
                link.querySelector(".lock-badge");

            if (!badge) {

                badge =
                    document.createElement("span");

                badge.className = "lock-badge";

                badge.style.cssText =
                    "margin-left: auto; font-size: 0.75rem; font-weight: bold;";

                link.appendChild(badge);
            }

            if (unlocked) {
                badge.style.color = "#52b788";
                badge.textContent = "🔓 Unlocked";
            } else {
                badge.style.color = "var(--accent-gold)";
                badge.textContent = "🔒 Locked";
            }
        });
}


// ==========================================
// CHAPTER NAVIGATION LOCK
// ==========================================

document.addEventListener("click", function(e) {

    const link =
        e.target.closest(
            "a[href*='chapter'], .chapter-link"
        );

    if (!link) return;

    const href =
        link.getAttribute("href") || "";

    if (
        !href ||
        href === "#" ||
        href.startsWith("#")
    ) {
        return;
    }

    const isLockedChapter =
        /chapter([2-9]|1[0-2])\.html$/i.test(
            href
        );

    if (isLockedChapter && !isNovelUnlocked()) {

        e.preventDefault();
        e.stopPropagation();

        promptNovelUnlock(href);
    }

});

function updateContinueReadingButton() {
    const btn = document.getElementById("mainReadBtn");
    if (!btn) return;
    const label = btn.querySelector(".btn-label");
    let lastCh = "";
    try {
        lastCh = localStorage.getItem("last_read_chapter") || "";
    } catch (e) {}

    const m = lastCh.match(/^chapter([1-9]|1[0-2])\.html$/i);
    if (m) {
        btn.setAttribute("href", lastCh);
        if (label) label.textContent = `Continue Reading (Ch ${m[1]})`;
    } else {
        btn.setAttribute("href", "chapter1.html");
        if (label) label.textContent = "Continue Reading";
    }
}

document.addEventListener("DOMContentLoaded", () => {
    loadSavedHomeHighlights();
    updateChapterLockBadges();
    updateContinueReadingButton();

    const contactForm = document.getElementById("contactForm");
    if (contactForm) {
        contactForm.addEventListener("submit", function (e) {
            e.preventDefault();
            const submitBtn = contactForm.querySelector('button[type="submit"]');
            const statusEl = document.getElementById("contactStatus");
            const originalText = submitBtn ? submitBtn.textContent : "Send Message";

            if (submitBtn) {
                submitBtn.textContent = "Sending...";
                submitBtn.disabled = true;
            }
            if (statusEl) statusEl.textContent = "";

            fetch("https://api.web3forms.com/submit", {
                method: "POST",
                body: new FormData(contactForm)
            })
            .then(response => response.json())
            .then(data => {
                if (data && data.success) {
                    if (statusEl) statusEl.textContent = "Message sent successfully! Thank you.";
                    contactForm.reset();
                    setTimeout(() => {
                        if (statusEl) statusEl.textContent = "";
                        window.closeAllDrawers();
                    }, 1600);
                } else {
                    if (statusEl) statusEl.textContent = "Could not send message. Please try again.";
                }
            })
            .catch(() => {
                if (statusEl) statusEl.textContent = "Network error. Please check your connection and try again.";
            })
            .finally(() => {
                if (submitBtn) {
                    submitBtn.textContent = originalText;
                    submitBtn.disabled = false;
                }
            });
        });
    }
});

// Coming from the library's "Explore 12 Chapters": open the chapter list straight away
window.addEventListener("load", () => {
    if (window.location.hash === "#chapters" && typeof window.openChapters === "function") window.openChapters();
});
window.addEventListener("pageshow", updateContinueReadingButton);
