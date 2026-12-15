document.addEventListener('DOMContentLoaded', () => {
    // 1. Dastaan gold cursor
    const dot = document.getElementById("cursorDot");
    const outline = document.getElementById("cursorOutline");
    if (dot && outline) {
        window.addEventListener("mousemove", (e) => {
            document.body.classList.add("cursor-ready");
            dot.style.left = e.clientX + "px";
            dot.style.top = e.clientY + "px";
            outline.animate({ left: `${e.clientX}px`, top: `${e.clientY}px` }, { duration: 400, fill: "forwards" });
        });
    }

    const logoLink = document.querySelector("a.logo, a.dn-logo");
    if (logoLink) logoLink.setAttribute("href", "home.html");

    // 2. Character tooltip highlighter
    const characterData = {
        fahad: { name: "Fahad", desc: "Main Protagonist. Quiet, hardworking, and deeply spiritual." },
        aamina: { name: "Aamina", desc: "A thoughtful girl whose name unexpectedly becomes part of Fahad's prayer." }
    };

    function autoHighlightCharacters() {
        const storyBody = document.querySelectorAll('.story-body');
        if (!storyBody.length) return;
        storyBody.forEach(body => {
            body.querySelectorAll('p').forEach(p => {
                if (p.getAttribute('data-highlighted') === 'true') return;
                let html = p.innerHTML;
                html = html.replace(/\bFahad\b/g, '<span class="highlight-name" data-char="fahad">Fahad</span>');
                html = html.replace(/\bAamina\b/g, '<span class="highlight-name" data-char="aamina">Aamina</span>');
                p.innerHTML = html;
                p.setAttribute('data-highlighted', 'true');
            });
        });
        setupPopoverDelegation();
    }

    function setupPopoverDelegation() {
        let popover = document.getElementById('charPopover');
        if (!popover) {
            popover = document.createElement('div');
            popover.id = 'charPopover';
            popover.className = 'char-popover';
            popover.innerHTML = `<h4 id="charName"></h4><p id="charDesc"></p>`;
            document.body.appendChild(popover);
        }
        const popName = document.getElementById('charName');
        const popDesc = document.getElementById('charDesc');

        document.body.addEventListener('mouseover', (e) => {
            const target = e.target.closest('.highlight-name');
            if (!target) return;
            const key = target.getAttribute('data-char');
            if (characterData[key]) {
                if (popName) popName.innerText = characterData[key].name;
                if (popDesc) popDesc.innerText = characterData[key].desc;
                const rect = target.getBoundingClientRect();
                let leftPos = rect.left + (rect.width / 2) - 140;
                let topPos = rect.top - 82;
                if (leftPos < 10) leftPos = 10;
                if (topPos < 10) topPos = rect.bottom + 10;
                popover.style.left = `${leftPos}px`;
                popover.style.top = `${topPos}px`;
                popover.classList.add('active');
            }
        });
        document.body.addEventListener('mouseout', (e) => {
            if (e.target.closest('.highlight-name')) popover.classList.remove('active');
        });
    }

    autoHighlightCharacters();

    // 3. Word count & read time
    window.updateChapterStats = function() {
        const activePart = document.querySelector('.part-content.active') || document.querySelector('.story-body');
        const activeText = activePart ? (activePart.innerText || activePart.textContent || "") : "";
        const words = activeText.trim().split(/\s+/).filter(w => w.length > 0).length;
        const mins = Math.ceil(words / 150) || 1;
        const wordCountEl = document.getElementById('word-count');
        const readTimeEl = document.getElementById('read-time');
        if (wordCountEl) wordCountEl.innerText = `${words} Words`;
        if (readTimeEl) readTimeEl.innerText = `${mins} Min Read`;
    };
    window.updateChapterStats();

    // 4. Paragraph scroll reveal inside active part
    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function setupParagraphReveals() {
        if (reduceMotion || !('IntersectionObserver' in window)) return;
        const activePart = document.querySelector('.part-content.active') || document.querySelector('.story-body');
        if (!activePart) return;
        const ps = activePart.querySelectorAll('p');
        const io = new IntersectionObserver((entries) => {
            entries.forEach(en => {
                if (en.isIntersecting) {
                    en.target.classList.add('visible');
                    io.unobserve(en.target);
                }
            });
        }, { threshold: 0.08, rootMargin: '0px 0px -20px 0px' });
        ps.forEach((p, idx) => {
            if (idx < 3 || p.getBoundingClientRect().top < window.innerHeight) {
                p.classList.add('visible');
            } else {
                p.classList.add('reveal-p');
                io.observe(p);
            }
        });
    }
    window.setupParagraphReveals = setupParagraphReveals;

    // 5. Chapter Drawer & Contact Modal toggles
    const openChaptersBtn = document.getElementById('openChapters');
    const closeChaptersBtn = document.getElementById('closeChapters');
    const chapterDrawer = document.getElementById('chapterDrawer');
    const contactModal = document.getElementById('contactModal');
    const overlay = document.getElementById('settingsOverlay');

    window.closeAllDrawers = function() {
        if (chapterDrawer) chapterDrawer.classList.remove('active');
        if (contactModal) contactModal.classList.remove('active');
        if (overlay) overlay.classList.remove('active');
        document.documentElement.classList.remove('settings-open');
    };

    window.openChapters = function(e) {
        if (e && e.preventDefault) e.preventDefault();
        window.closeAllDrawers();
        if (chapterDrawer) chapterDrawer.classList.add('active');
        if (overlay) overlay.classList.add('active');
        document.documentElement.classList.add('settings-open');
    };

    window.openContact = function(e) {
        if (e && e.preventDefault) e.preventDefault();
        window.closeAllDrawers();
        if (contactModal) contactModal.classList.add('active');
        if (overlay) overlay.classList.add('active');
        document.documentElement.classList.add('settings-open');
    };

    if (openChaptersBtn) openChaptersBtn.addEventListener('click', window.openChapters);
    if (closeChaptersBtn) closeChaptersBtn.addEventListener('click', window.closeAllDrawers);
    if (overlay) overlay.addEventListener('click', window.closeAllDrawers);
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if ((chapterDrawer && chapterDrawer.classList.contains('active')) || (contactModal && contactModal.classList.contains('active'))) {
                window.closeAllDrawers();
            }
        }
    });

    // 6. Scroll progress bar & Back-to-Top button
    const progressBar = document.getElementById('progress-bar');
    const railFill = document.getElementById('railProgressFill');
    const railPct = document.getElementById('railProgressPct');
    const backToTop = document.getElementById('backToTop');

    function updateScrollUI() {
        const scrollTop = window.scrollY || document.documentElement.scrollTop;
        const docHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
        const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
        if (progressBar) progressBar.style.width = `${pct}%`;
        if (railFill) railFill.style.width = `${pct}%`;
        if (railPct) railPct.textContent = `${Math.round(pct)}%`;
        if (backToTop) backToTop.classList.toggle('show', scrollTop > 400);
    }
    window.addEventListener('scroll', updateScrollUI, { passive: true });
    window.addEventListener('load', updateScrollUI);
    if (backToTop) {
        backToTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    }

    // 7. Focus Mode toggle
    const focusBtn = document.getElementById('focusModeBtn');
    if (focusBtn) {
        focusBtn.addEventListener('click', () => {
            document.body.classList.toggle('focus-mode');
            const on = document.body.classList.contains('focus-mode');
            focusBtn.classList.toggle('active', on);
            focusBtn.textContent = on ? '✨ Exit Focus' : '👁️ Focus';
        });
    }

    // 8. Auto-bookmark, read badges & Part restore
    const currentChapterKey = "bookmark_" + window.location.pathname;
    const currentPartKey = "activePart_" + window.location.pathname;

    const curPageFile = window.location.pathname.split('/').pop();
    const isCurLocked = /chapter([2-9]|1[0-2])\.html$/i.test(curPageFile) && !isNovelUnlocked();
    if (!isCurLocked && curPageFile) {
        localStorage.setItem("completed_" + curPageFile, "true");
    }

    function updateDrawerChapterBadges() {
        const unlocked = isNovelUnlocked();
        document.querySelectorAll('.chapter-link').forEach(link => {
            const href = link.getAttribute('href') || '';
            const filename = href.split('/').pop();
            const isLocked = /chapter([2-9]|1[0-2])\.html$/i.test(href) && !unlocked;
            if (!isLocked && localStorage.getItem("completed_" + filename)) {
                if (!link.querySelector('.completion-badge') && !link.querySelector('.lock-badge')) {
                    const badge = document.createElement('span');
                    badge.className = 'completion-badge';
                    badge.style.cssText = "margin-left: auto; color: var(--accent-gold); font-size: 10px; font-weight: 700;";
                    badge.textContent = "✓ Read";
                    link.appendChild(badge);
                }
            }
        });
    }
    updateDrawerChapterBadges();

    const savedPart = localStorage.getItem(currentPartKey);
    switchPart(savedPart ? parseInt(savedPart, 10) : 1, false);

    const savedPosition = localStorage.getItem(currentChapterKey);
    if (savedPosition) {
        setTimeout(() => {
            window.scrollTo({ top: parseFloat(savedPosition), behavior: "smooth" });
            showReaderToast("📍 Resumed from your last reading spot");
        }, 280);
    }

    let scrollSaveTimer;
    window.addEventListener("scroll", () => {
        clearTimeout(scrollSaveTimer);
        scrollSaveTimer = setTimeout(() => {
            if (window.scrollY > 200) localStorage.setItem(currentChapterKey, window.scrollY);
        }, 200);
    }, { passive: true });

    // 9. Contact Us Form (Web3Forms)
    const contactForm = document.getElementById("contactForm");
    if (contactForm) {
        contactForm.addEventListener("submit", function (e) {
            e.preventDefault();
            const submitBtn = contactForm.querySelector('button[type="submit"]');
            const statusEl = document.getElementById("contactStatus");
            const originalText = submitBtn ? submitBtn.textContent : "Send Message";
            if (submitBtn) { submitBtn.textContent = "Sending..."; submitBtn.disabled = true; }
            if (statusEl) statusEl.textContent = "";

            fetch("https://api.web3forms.com/submit", {
                method: "POST",
                body: new FormData(contactForm)
            })
            .then(r => r.json())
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
                if (statusEl) statusEl.textContent = "Network error. Please try again.";
            })
            .finally(() => {
                if (submitBtn) { submitBtn.textContent = originalText; submitBtn.disabled = false; }
            });
        });
    }

    loadSavedUserHighlights();
});

// Reader toast using Dastaan #themeToast style
function showReaderToast(text) {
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
    clearTimeout(window.__readerToastTimer);
    window.__readerToastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

// Part switcher (single top switcher + smart Continue-to-Part button + margin status)
function switchPart(partNumber, scrollToStart = true) {
    const allParts = document.querySelectorAll('.part-content');
    const allTabs = document.querySelectorAll('.part-tab');
    const totalParts = allParts.length;

    allParts.forEach(p => {
        p.classList.remove('active');
        p.style.display = 'none';
    });

    const targetPart = document.getElementById(`part-${partNumber}`);
    if (targetPart) {
        targetPart.style.display = 'block';
        targetPart.classList.add('active');
    }

    allTabs.forEach(tab => {
        const match = tab.getAttribute('onclick') && tab.getAttribute('onclick').includes(`(${partNumber})`);
        tab.classList.toggle('active', !!match);
    });

    const marginStatus = document.getElementById('railPartLabel');
    if (marginStatus && totalParts > 0) {
        marginStatus.textContent = `Parts · ${partNumber} / ${totalParts}`;
    }

    const partContWrap = document.getElementById('partContinueWrap');
    const partContBtn = document.getElementById('partContinueBtn');
    if (partContWrap && partContBtn) {
        if (partNumber < totalParts) {
            const nextPart = partNumber + 1;
            partContWrap.style.display = 'flex';
            partContBtn.innerHTML = `Continue to Part ${nextPart} <span class="arrow">→</span>`;
            partContBtn.onclick = () => switchPart(nextPart, true);
        } else {
            partContWrap.style.display = 'none';
        }
    }

    localStorage.setItem("activePart_" + window.location.pathname, partNumber);
    if (typeof window.updateChapterStats === 'function') window.updateChapterStats();
    if (typeof window.setupParagraphReveals === 'function') window.setupParagraphReveals();

    if (scrollToStart) {
        const readerCol = document.querySelector('.chapter-reader-col') || document.querySelector('.story-body');
        if (readerCol) {
            const nav = document.querySelector('.site-header');
            const offset = (nav ? nav.offsetHeight : 70) + 28;
            const y = readerCol.getBoundingClientRect().top + window.scrollY - offset;
            window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
        }
    }
}

// Text selection Share / Copy / Highlight bar (no ugly browser alert/confirm)
let userHighlights = [];
function getPageHighlightKey() { return "user_highlights_" + window.location.pathname; }

function loadSavedUserHighlights() {
    try {
        const saved = localStorage.getItem(getPageHighlightKey());
        if (saved) userHighlights = JSON.parse(saved);
    } catch (e) { userHighlights = []; }
    if (!Array.isArray(userHighlights)) userHighlights = [];
    applyUserHighlightsToDOM();
}

function applyUserHighlightsToDOM() {
    if (!userHighlights.length) return;
    document.querySelectorAll('.story-body p').forEach(p => {
        userHighlights.forEach(textSnippet => {
            if (!textSnippet || textSnippet.length < 3) return;
            if (p.textContent.includes(textSnippet) && !p.querySelector(`mark.user-highlight[data-hl-text="${CSS.escape(textSnippet)}"]`)) {
                const regex = new RegExp(`(${textSnippet.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'g');
                p.innerHTML = p.innerHTML.replace(regex, `<mark class="user-highlight" data-hl-text="${textSnippet}" title="Click to remove highlight">$1</mark>`);
            }
        });
    });
}

function saveUserHighlight(textSnippet) {
    if (!textSnippet || textSnippet.length < 3) return;
    if (!userHighlights.includes(textSnippet)) {
        userHighlights.push(textSnippet);
        localStorage.setItem(getPageHighlightKey(), JSON.stringify(userHighlights));
    }
    applyUserHighlightsToDOM();
    showReaderToast("🖍️ Line highlighted");
}

function removeUserHighlight(textSnippet) {
    userHighlights = userHighlights.filter(t => t !== textSnippet);
    localStorage.setItem(getPageHighlightKey(), JSON.stringify(userHighlights));
    document.querySelectorAll(`mark.user-highlight[data-hl-text="${CSS.escape(textSnippet)}"]`).forEach(el => {
        const parent = el.parentNode;
        parent.replaceChild(document.createTextNode(el.textContent), el);
        parent.normalize();
    });
    showReaderToast("Highlight removed");
}

document.addEventListener('click', (e) => {
    const markEl = e.target.closest('mark.user-highlight');
    if (markEl) {
        e.stopPropagation();
        const textSnippet = markEl.getAttribute('data-hl-text') || markEl.textContent.trim();
        removeUserHighlight(textSnippet);
    }
});

document.addEventListener('selectionchange', () => {
    const selection = window.getSelection();
    const selectedText = selection ? selection.toString().trim() : "";

    let shareBar = document.getElementById('textShareBar');
    if (!shareBar) {
        shareBar = document.createElement('div');
        shareBar.id = 'textShareBar';
        shareBar.className = 'text-share-bar';
        shareBar.innerHTML = `
            <button type="button" id="shareWaBtn">💬 WhatsApp</button>
            <button type="button" id="copyQuoteBtn">📋 Copy</button>
            <button type="button" id="highlightBtn">🖍️ Highlight</button>
        `;
        document.body.appendChild(shareBar);
    }

    if (selectedText.length > 4 && selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        if (!range.commonAncestorContainer.parentElement || !range.commonAncestorContainer.parentElement.closest('.story-body')) {
            shareBar.classList.remove('active');
            return;
        }
        const rect = range.getBoundingClientRect();
        let leftPos = rect.left + (rect.width / 2) - 125;
        let topPos = rect.top - 52;
        if (leftPos < 10) leftPos = 10;
        if (leftPos + 260 > window.innerWidth) leftPos = Math.max(10, window.innerWidth - 270);
        if (topPos < 10) topPos = rect.bottom + 10;
        shareBar.style.left = `${leftPos}px`;
        shareBar.style.top = `${topPos}px`;
        shareBar.classList.add('active');

        document.getElementById('shareWaBtn').onclick = (e) => {
            e.stopPropagation();
            window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent('"' + selectedText + '" — Parda Aur Mijaaz')}`, '_blank');
        };
        document.getElementById('copyQuoteBtn').onclick = (e) => {
            e.stopPropagation();
            navigator.clipboard.writeText(`"${selectedText}" — Parda Aur Mijaaz`);
            showReaderToast("📋 Quote copied!");
            shareBar.classList.remove('active');
        };
        document.getElementById('highlightBtn').onclick = (e) => {
            e.stopPropagation();
            saveUserHighlight(selectedText);
            selection.removeAllRanges();
            shareBar.classList.remove('active');
        };
    } else {
        shareBar.classList.remove('active');
    }
});

// ==========================================
// SECRET PASSWORD LOCK SYSTEM (Chapters 2 to 12, session-only)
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
        lockModal.style.cssText = "position: fixed; inset: 0; background: rgba(12, 9, 7, 0.92); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); display: flex; align-items: center; justify-content: center; z-index: 999999; padding: 1rem;";
        lockModal.innerHTML = `
            <div class="novel-lock-card" style="border-radius: 20px; padding: 2.5rem 1.8rem; width: 100%; max-width: 440px; text-align: center; box-shadow: 0 20px 50px rgba(0,0,0,0.6), 0 0 30px var(--accent-glow);">
                <div class="novel-lock-icon" style="font-size: 2.8rem; margin-bottom: 0.8rem;">🔒</div>
                <div class="novel-lock-title" style="font-family: 'Bodoni Moda', serif; font-style: italic; font-size: 1.8rem; margin-bottom: 0.4rem;">Chapters 2–12 Locked</div>
                <div class="novel-lock-desc" style="font-family: 'Inter', sans-serif; font-size: 0.88rem; margin-bottom: 1.5rem; line-height: 1.5;">
                    Chapter 1 is open to read. Enter the access password to unlock the remaining chapters:
                </div>
                <form id="novelLockForm" class="novel-lock-form" style="display: flex; flex-direction: column; gap: 1rem;">
                    <input type="password" id="novelLockInput" class="novel-lock-input" placeholder="Enter Secret Password" required autocomplete="off" style="width: 100%; padding: 0.9rem 1.2rem; border-radius: 12px; border: 1px solid; font-family: 'Inter', sans-serif; font-size: 0.95rem; text-align: center; letter-spacing: 2px; outline: none;">
                    <button type="submit" class="novel-lock-btn" style="width: 100%; padding: 0.9rem; border-radius: 999px; border: none; font-family: 'Montserrat', sans-serif; font-weight: 700; font-size: 11px; letter-spacing: 0.2em; text-transform: uppercase; cursor: pointer;">Unlock All Chapters 🔓</button>
                </form>
                <div id="novelLockError" class="novel-lock-error" style="color: #ff6b6b; font-size: 0.82rem; font-family: 'Inter', sans-serif; margin-top: 0.8rem; display: none;">❌ Incorrect password. Please try again.</div>
                <button type="button" onclick="closeLockModal()" style="background: none; border: none; color: var(--text-muted); margin-top: 1rem; cursor: pointer; font-size: 0.8rem; text-decoration: underline;">Cancel / Return</button>
            </div>
        `;
        document.body.appendChild(lockModal);

        document.getElementById("novelLockForm").addEventListener("submit", (e) => {
            e.preventDefault();
            const inputVal = document.getElementById("novelLockInput").value.trim();
            const errorMsg = document.getElementById("novelLockError");

            if (isValidNovelPassword(inputVal)) {
                sessionStorage.setItem("parda_session_unlocked", "true");
                document.documentElement.classList.remove("chapter-locked");
                const curFile = window.location.pathname.split("/").pop();
                if (/^chapter([1-9]|1[0-2])\.html$/i.test(curFile)) {
                    localStorage.setItem("last_read_chapter", curFile);
                    localStorage.setItem("completed_" + curFile, "true");
                    const chMatch = curFile.match(/chapter(\d+)\.html/i);
                    if (chMatch) localStorage.setItem("last_read_title", "Chapter " + chMatch[1]);
                }
                lockModal.style.display = "none";
                if (typeof window.updateChapterStats === 'function') window.updateChapterStats();
                if (typeof window.setupParagraphReveals === 'function') window.setupParagraphReveals();
                updateChapterLockBadges();

                const pendingUrl = lockModal.getAttribute("data-pending-url");
                if (pendingUrl) {
                    window.location.href = pendingUrl;
                } else {
                    showReaderToast("🔓 Unlocked for this session");
                }
            } else if (errorMsg) {
                errorMsg.style.display = "block";
            }
        });
    }

    if (targetHref) lockModal.setAttribute("data-pending-url", targetHref);
    lockModal.style.display = "flex";
    const inputField = document.getElementById("novelLockInput");
    if (inputField) { inputField.value = ""; inputField.focus(); }
    return false;
}

window.closeLockModal = function() {
    const isLockedChapterPage = /chapter([2-9]|1[0-2])\.html$/i.test(window.location.pathname);
    if (isLockedChapterPage && !isNovelUnlocked()) {
        window.location.replace("home.html");
        return;
    }
    const lockModal = document.getElementById("novelLockModal");
    if (lockModal) lockModal.style.display = "none";
};

function enforcePageAccessLock() {
    const isLockedChapterPage = /chapter([2-9]|1[0-2])\.html$/i.test(window.location.pathname);
    if (isLockedChapterPage && !isNovelUnlocked()) {
        document.documentElement.classList.add("chapter-locked");
        if (document.readyState === "loading") {
            document.addEventListener("DOMContentLoaded", () => promptNovelUnlock());
        } else {
            promptNovelUnlock();
        }
    }
}
enforcePageAccessLock();

function updateChapterLockBadges() {
    const unlocked = isNovelUnlocked();
    document.querySelectorAll(".chapter-link").forEach(link => {
        const href = link.getAttribute("href") || "";
        if (/chapter([2-9]|1[0-2])\.html$/i.test(href)) {
            let badge = link.querySelector(".lock-badge");
            if (!badge) {
                badge = document.createElement("span");
                badge.className = "lock-badge";
                link.appendChild(badge);
            }
            if (unlocked) {
                badge.style.color = "#52b788";
                badge.textContent = "🔓 Unlocked";
            } else {
                badge.style.color = "var(--accent-gold)";
                badge.textContent = "🔒 Locked";
            }
        }
    });
}

document.addEventListener("click", (e) => {
    const link = e.target.closest("a[href*='chapter'], .chapter-link");
    if (!link) return;
    const href = link.getAttribute("href") || "";
    if (!href || href === "#" || href.startsWith("#")) return;

    if (/chapter([2-9]|1[0-2])\.html$/i.test(href) && !isNovelUnlocked()) {
        e.preventDefault();
        e.stopPropagation();
        promptNovelUnlock(href);
    } else {
        e.preventDefault();
        e.stopPropagation();
        window.location.href = href;
    }
}, true);

document.addEventListener("DOMContentLoaded", updateChapterLockBadges);
