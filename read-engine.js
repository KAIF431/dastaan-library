document.addEventListener("DOMContentLoaded", () => {
    // 1. Dastaan Gold Cursor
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

    // 2. Reader Toast
    function showReaderToast(text) {
        let t = document.getElementById("themeToast");
        if (!t) {
            t = document.createElement("div");
            t.id = "themeToast";
            t.setAttribute("role", "status");
            t.setAttribute("aria-live", "polite");
            document.body.appendChild(t);
        }
        t.textContent = text;
        requestAnimationFrame(() => t.classList.add("show"));
        clearTimeout(window.__readerToastTimer);
        window.__readerToastTimer = setTimeout(() => t.classList.remove("show"), 2200);
    }

    // 3. Drawers, Contact Modal & Focus Mode
    const openChaptersBtn = document.getElementById("openChapters");
    const closeChaptersBtn = document.getElementById("closeChapters");
    const chapterDrawer = document.getElementById("chapterDrawer");
    const contactModal = document.getElementById("contactModal");
    const overlay = document.getElementById("settingsOverlay");
    const openContactLink = document.getElementById("openContactLink");
    const closeContactBtn = document.getElementById("closeContact");

    window.closeAllDrawers = function () {
        if (chapterDrawer) chapterDrawer.classList.remove("active");
        if (contactModal) contactModal.classList.remove("active");
        if (overlay) overlay.classList.remove("active");
        document.documentElement.classList.remove("settings-open");
    };

    window.openChapters = function (e) {
        if (e) e.preventDefault();
        window.closeAllDrawers();
        if (chapterDrawer) chapterDrawer.classList.add("active");
        if (overlay) overlay.classList.add("active");
        document.documentElement.classList.add("settings-open");
    };

    window.openContact = function (e) {
        if (e) e.preventDefault();
        window.closeAllDrawers();
        if (contactModal) contactModal.classList.add("active");
        if (overlay) overlay.classList.add("active");
        document.documentElement.classList.add("settings-open");
    };

    if (openChaptersBtn) openChaptersBtn.addEventListener("click", window.openChapters);
    if (closeChaptersBtn) closeChaptersBtn.addEventListener("click", window.closeAllDrawers);
    if (openContactLink) openContactLink.addEventListener("click", window.openContact);
    if (closeContactBtn) closeContactBtn.addEventListener("click", window.closeAllDrawers);
    if (overlay) overlay.addEventListener("click", window.closeAllDrawers);

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            if ((chapterDrawer && chapterDrawer.classList.contains("active")) || (contactModal && contactModal.classList.contains("active"))) {
                window.closeAllDrawers();
            }
        }
    });

    const focusBtn = document.getElementById("focusModeBtn");
    if (focusBtn) {
        focusBtn.addEventListener("click", () => {
            document.body.classList.toggle("focus-mode");
            const on = document.body.classList.contains("focus-mode");
            focusBtn.classList.toggle("active", on);
            focusBtn.textContent = on ? "✨ Exit Focus" : "👁️ Focus";
        });
    }

    // 4. Scroll Progress & Back to Top
    const progressBar = document.getElementById("progress-bar");
    const railFill = document.getElementById("railProgressFill");
    const railPct = document.getElementById("railProgressPct");
    const backToTop = document.getElementById("backToTop");

    function updateScrollUI() {
        const scrollTop = window.scrollY || document.documentElement.scrollTop;
        const docHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
        const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
        if (progressBar) progressBar.style.width = `${pct}%`;
        if (railFill) railFill.style.width = `${pct}%`;
        if (railPct) railPct.textContent = `${Math.round(pct)}%`;
        if (backToTop) backToTop.classList.toggle("show", scrollTop > 400);
    }
    window.addEventListener("scroll", updateScrollUI, { passive: true });
    if (backToTop) {
        backToTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
    }

    // 5. Contact Form (Web3Forms)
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
            .then((r) => r.json())
            .then((data) => {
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

    // 6. Character Tooltip & Text Highlighter Helpers
    function setupCharacterPopovers(chars) {
        if (!Array.isArray(chars) || !chars.length) return;
        const map = {};
        const names = [];
        chars.forEach((c) => {
            if (!c || !c.name || !c.name.trim()) return;
            const key = c.name.trim().toLowerCase();
            map[key] = { name: c.name.trim(), desc: c.shortHint || c.bio || c.role || "" };
            names.push(c.name.trim());
        });
        if (!names.length) return;

        // Sort longer names first so multi-word names match before first-word fragments
        names.sort((a, b) => b.length - a.length);
        const escaped = names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
        const regex = new RegExp(`\\b(${escaped.join("|")})\\b`, "gi");

        document.querySelectorAll(".story-body p").forEach((p) => {
            const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT, null);
            const textNodes = [];
            let node;
            while ((node = walker.nextNode())) {
                if (node.parentElement && node.parentElement.closest(".highlight-name")) continue;
                textNodes.push(node);
            }
            textNodes.forEach((tn) => {
                const text = tn.nodeValue;
                regex.lastIndex = 0;
                if (!regex.test(text)) return;
                regex.lastIndex = 0;
                const frag = document.createDocumentFragment();
                let lastIdx = 0;
                let m;
                while ((m = regex.exec(text)) !== null) {
                    if (m.index > lastIdx) {
                        frag.appendChild(document.createTextNode(text.slice(lastIdx, m.index)));
                    }
                    const span = document.createElement("span");
                    span.className = "highlight-name";
                    span.setAttribute("data-char", m[0].toLowerCase());
                    span.textContent = m[0];
                    frag.appendChild(span);
                    lastIdx = regex.lastIndex;
                }
                if (lastIdx < text.length) {
                    frag.appendChild(document.createTextNode(text.slice(lastIdx)));
                }
                tn.parentNode.replaceChild(frag, tn);
            });
        });

        let popover = document.getElementById("charPopover");
        if (!popover) {
            popover = document.createElement("div");
            popover.id = "charPopover";
            popover.className = "char-popover";
            popover.innerHTML = `<h4 id="charName"></h4><p id="charDesc"></p>`;
            document.body.appendChild(popover);
        }
        const popName = document.getElementById("charName");
        const popDesc = document.getElementById("charDesc");

        document.body.addEventListener("mouseover", (e) => {
            const target = e.target.closest(".highlight-name");
            if (!target) return;
            const info = map[target.getAttribute("data-char")];
            if (!info) return;
            if (popName) popName.textContent = info.name;
            if (popDesc) popDesc.textContent = info.desc;
            const rect = target.getBoundingClientRect();
            let leftPos = rect.left + (rect.width / 2) - 140;
            let topPos = rect.top - 88;
            if (leftPos < 10) leftPos = 10;
            if (topPos < 10) topPos = rect.bottom + 10;
            popover.style.left = `${leftPos}px`;
            popover.style.top = `${topPos}px`;
            popover.classList.add("active");
        });
        document.body.addEventListener("mouseout", (e) => {
            if (e.target.closest(".highlight-name")) popover.classList.remove("active");
        });
    }

    function appendFormattedParagraphText(pEl, rawText) {
        const parts = rawText.split(/(\*\*[^*]+\*\*)/g);
        parts.forEach((seg) => {
            if (seg.startsWith("**") && seg.endsWith("**") && seg.length > 4) {
                const strong = document.createElement("strong");
                strong.textContent = seg.slice(2, -2);
                pEl.appendChild(strong);
            } else {
                pEl.appendChild(document.createTextNode(seg));
            }
        });
    }

    // 7. User Highlighter & Share Bar
    let activeSlug = "";
    let activeChapterNum = 1;
    let activeNovelTitle = "";
    let userHighlights = [];

    function getHighlightKey() {
        return `user_highlights_${activeSlug}_ch${activeChapterNum}`;
    }

    function loadHighlights() {
        try {
            const saved = localStorage.getItem(getHighlightKey());
            userHighlights = saved ? JSON.parse(saved) : [];
        } catch (e) { userHighlights = []; }
        if (!Array.isArray(userHighlights)) userHighlights = [];
        applyHighlights();
    }

    function applyHighlights() {
        if (!userHighlights.length) return;
        document.querySelectorAll(".story-body p").forEach((p) => {
            userHighlights.forEach((snippet) => {
                if (!snippet || snippet.length < 3) return;
                if (!p.textContent.includes(snippet)) return;
                const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT, null);
                const nodes = [];
                let n;
                while ((n = walker.nextNode())) {
                    if (n.parentElement && n.parentElement.closest("mark.user-highlight")) continue;
                    if (n.nodeValue.includes(snippet)) nodes.push(n);
                }
                nodes.forEach((tn) => {
                    const idx = tn.nodeValue.indexOf(snippet);
                    if (idx === -1) return;
                    const frag = document.createDocumentFragment();
                    if (idx > 0) frag.appendChild(document.createTextNode(tn.nodeValue.slice(0, idx)));
                    const mark = document.createElement("mark");
                    mark.className = "user-highlight";
                    mark.setAttribute("data-hl-text", snippet);
                    mark.title = "Click to remove highlight";
                    mark.textContent = snippet;
                    frag.appendChild(mark);
                    if (idx + snippet.length < tn.nodeValue.length) {
                        frag.appendChild(document.createTextNode(tn.nodeValue.slice(idx + snippet.length)));
                    }
                    tn.parentNode.replaceChild(frag, tn);
                });
            });
        });
    }

    const shareBar = document.createElement("div");
    shareBar.id = "textShareBar";
    shareBar.className = "text-share-bar";
    shareBar.innerHTML = `
        <button type="button" id="highlightBtn" title="Highlight Line">🖍️ Highlight</button>
        <button type="button" id="copyQuoteBtn" title="Copy Quote">📋 Copy</button>
        <button type="button" id="shareWaBtn" title="Share on WhatsApp">💬 WhatsApp</button>
    `;
    document.body.appendChild(shareBar);

    function handleSelectionChange() {
        const selection = window.getSelection();
        const selectedText = selection ? selection.toString().trim() : "";
        if (selectedText.length > 5 && selectedText.length < 500 && selection.rangeCount > 0) {
            const range = selection.getRangeAt(0);
            if (!range.commonAncestorContainer.parentElement || !range.commonAncestorContainer.parentElement.closest(".story-body")) {
                shareBar.classList.remove("active");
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
            shareBar.classList.add("active");

            document.getElementById("shareWaBtn").onclick = (e) => {
                e.stopPropagation();
                window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(`"${selectedText}" — ${activeNovelTitle}`)}`, "_blank");
            };
            document.getElementById("copyQuoteBtn").onclick = (e) => {
                e.stopPropagation();
                navigator.clipboard.writeText(`"${selectedText}" — ${activeNovelTitle}`);
                showReaderToast("📋 Quote copied!");
                shareBar.classList.remove("active");
            };
            document.getElementById("highlightBtn").onclick = (e) => {
                e.stopPropagation();
                if (!userHighlights.includes(selectedText)) {
                    userHighlights.push(selectedText);
                    localStorage.setItem(getHighlightKey(), JSON.stringify(userHighlights));
                    applyHighlights();
                    showReaderToast("✨ Quote highlighted!");
                }
                selection.removeAllRanges();
                shareBar.classList.remove("active");
            };
        } else {
            shareBar.classList.remove("active");
        }
    }

    document.addEventListener("mouseup", handleSelectionChange);
    let selTimer;
    document.addEventListener("selectionchange", () => {
        clearTimeout(selTimer);
        selTimer = setTimeout(handleSelectionChange, 180);
    });

    document.addEventListener("click", (e) => {
        const hl = e.target.closest("mark.user-highlight");
        if (!hl) return;
        const txt = hl.getAttribute("data-hl-text") || hl.textContent;
        userHighlights = userHighlights.filter((t) => t !== txt);
        localStorage.setItem(getHighlightKey(), JSON.stringify(userHighlights));
        hl.replaceWith(document.createTextNode(hl.textContent));
        showReaderToast("🗑️ Highlight removed");
    });

    // 8. Load Novel + Chapter Content
    const params = new URLSearchParams(window.location.search);
    const slug = (params.get("n") || "").trim();
    const chParam = parseInt(params.get("c") || "1", 10);

    function showError(title, desc) {
        document.getElementById("readFallback").style.display = "flex";
        document.getElementById("fallbackTitle").textContent = title;
        document.getElementById("fallbackDesc").textContent = desc;
        document.getElementById("fallbackBackBtn").style.display = "inline-flex";
    }

    if (!slug) {
        showError("No Novel Selected", "Choose a novel from the Dastaan library.");
        return;
    }

    if (slug === "parda-aur-mijaaz") {
        const targetCh = isNaN(chParam) || chParam < 1 || chParam > 12 ? 1 : chParam;
        window.location.replace(`parda-aur-mijaaz/chapter${targetCh}.html`);
        return;
    }

    Promise.all([
        fetch("data/novels.json").then((r) => { if (!r.ok) throw new Error("catalog"); return r.json(); }),
        fetch(`content/${encodeURIComponent(slug)}/chapters.json`).then((r) => { if (!r.ok) throw new Error("chapters"); return r.json(); })
    ])
    .then(([novels, chapterData]) => {
        const novel = Array.isArray(novels) ? novels.find((item) => item && item.slug === slug) : null;
        if (!novel || !chapterData || !Array.isArray(chapterData.chapters) || !chapterData.chapters.length) {
            showError("Chapter Not Found", "We could not find this chapter in the archive.");
            return;
        }
        renderChapter(novel, chapterData.chapters);
    })
    .catch(() => {
        showError("Could Not Load Chapter", "Please return to the library and try again.");
    });

    function updateChapterStats() {
        const activePart = document.querySelector(".part-content.active") || document.querySelector(".story-body");
        const text = activePart ? (activePart.innerText || activePart.textContent || "") : "";
        const words = text.trim().split(/\s+/).filter((w) => w.length > 0).length;
        const mins = Math.ceil(words / 150) || 1;
        document.getElementById("word-count").textContent = `${words} Words`;
        document.getElementById("read-time").textContent = `${mins} Min Read`;
    }

    const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function setupParagraphReveals() {
        if (reduceMotion || !("IntersectionObserver" in window)) return;
        const activePart = document.querySelector(".part-content.active") || document.querySelector(".story-body");
        if (!activePart) return;
        const ps = activePart.querySelectorAll("p");
        const io = new IntersectionObserver((entries) => {
            entries.forEach((en) => {
                if (en.isIntersecting) {
                    en.target.classList.add("visible");
                    io.unobserve(en.target);
                }
            });
        }, { threshold: 0.08, rootMargin: "0px 0px -20px 0px" });
        ps.forEach((p, idx) => {
            if (idx < 3 || p.getBoundingClientRect().top < window.innerHeight) {
                p.classList.add("visible");
            } else {
                p.classList.add("reveal-p");
                io.observe(p);
            }
        });
    }

    function renderChapter(novel, chapters) {
        activeSlug = novel.slug;
        activeNovelTitle = novel.title;
        const totalChapters = chapters.length;
        activeChapterNum = isNaN(chParam) || chParam < 1 ? 1 : Math.min(chParam, totalChapters);

        const chapterObj = chapters.find((c) => Number(c.number) === activeChapterNum) || chapters[activeChapterNum - 1];
        const parts = Array.isArray(chapterObj.parts) && chapterObj.parts.length
            ? chapterObj.parts.filter((arr) => Array.isArray(arr) && arr.length > 0)
            : [Array.isArray(chapterObj.paragraphs) ? chapterObj.paragraphs : []];
        const totalParts = parts.length;

        document.title = `Chapter ${activeChapterNum} — ${novel.title}`;
        const overviewHref = `novel.html?n=${encodeURIComponent(novel.slug)}`;

        const headerLogo = document.getElementById("headerNovelLogo");
        headerLogo.textContent = novel.title;
        headerLogo.href = overviewHref;
        document.getElementById("headerOverviewLink").href = overviewHref;

        document.getElementById("drawerNovelKicker").textContent = novel.title;
        document.getElementById("railNovelName").textContent = novel.title;
        document.getElementById("railChapterTitle").textContent = `Chapter ${activeChapterNum}`;

        // Footer links
        document.getElementById("footerNovelTitle").textContent = novel.title;
        document.getElementById("footerNovelDesc").textContent = novel.heroDescription || novel.cardTagline || "";
        document.getElementById("footerStoryLink").href = `${overviewHref}#about`;
        document.getElementById("footerCharsLink").href = `${overviewHref}#characters`;
        document.getElementById("footerAuthorLink").href = `${overviewHref}#author`;
        document.getElementById("footerBottom").textContent = `© ${novel.year || "2026"} ${novel.title} · Dastaan Sukoon-e-Dil.`;
        document.getElementById("contactSubject").value = `New Message from ${novel.title} Chapter ${activeChapterNum}`;

        // Drawer list
        try {
            localStorage.setItem(`completed_${novel.slug}_ch${activeChapterNum}`, "true");
            localStorage.setItem(`last_read_novel_${novel.slug}`, JSON.stringify({ chapter: activeChapterNum, title: `Chapter ${activeChapterNum}` }));
            localStorage.setItem("dastaan_last_read_any", JSON.stringify({
                slug: novel.slug,
                title: novel.title,
                chapter: activeChapterNum,
                href: `read.html?n=${encodeURIComponent(novel.slug)}&c=${activeChapterNum}`
            }));
        } catch (e) {}

        const drawerList = document.getElementById("drawerChapterList");
        drawerList.textContent = "";
        for (let i = 1; i <= totalChapters; i++) {
            const a = document.createElement("a");
            a.className = "chapter-link" + (i === activeChapterNum ? " active" : "");
            a.href = `read.html?n=${encodeURIComponent(novel.slug)}&c=${i}`;
            const numSpan = document.createElement("span");
            numSpan.className = "ch-num";
            numSpan.textContent = i < 10 ? "0" + i : String(i);
            const lblSpan = document.createElement("span");
            lblSpan.className = "ch-label";
            lblSpan.textContent = `Chapter ${i}`;
            a.appendChild(numSpan);
            a.appendChild(lblSpan);
            try {
                if (localStorage.getItem(`completed_${novel.slug}_ch${i}`)) {
                    const badge = document.createElement("span");
                    badge.className = "completion-badge";
                    badge.style.cssText = "margin-left: auto; color: var(--accent-gold); font-size: 10px; font-weight: 700;";
                    badge.textContent = "✓ Read";
                    a.appendChild(badge);
                }
            } catch (e) {}
            drawerList.appendChild(a);
        }

        // Build Part Tabs & Story Paragraphs
        const partTabsContainer = document.getElementById("partTabsContainer");
        const storyBody = document.getElementById("storyBody");
        partTabsContainer.textContent = "";
        storyBody.textContent = "";

        parts.forEach((pList, pIdx) => {
            const partNum = pIdx + 1;
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "part-tab" + (partNum === 1 ? " active" : "");
            btn.textContent = `Part ${partNum}`;
            btn.addEventListener("click", () => switchPart(partNum, true));
            partTabsContainer.appendChild(btn);

            const div = document.createElement("div");
            div.id = `part-${partNum}`;
            div.className = "part-content" + (partNum === 1 ? " active" : "");
            div.style.display = partNum === 1 ? "block" : "none";

            pList.forEach((rawLine, lineIdx) => {
                const line = (rawLine || "").trim();
                if (!line) return;
                const p = document.createElement("p");
                if (partNum === 1 && lineIdx === 0 && (line.startsWith('"') || line.startsWith("“"))) {
                    p.className = "drop-cap";
                }
                appendFormattedParagraphText(p, line);
                div.appendChild(p);
            });
            storyBody.appendChild(div);
        });

        // Bottom Prev / Next Chapter navigation
        const prevBtn = document.getElementById("prevChapterBtn");
        if (activeChapterNum === 1) {
            prevBtn.href = overviewHref;
            prevBtn.textContent = "← Overview";
        } else {
            prevBtn.href = `read.html?n=${encodeURIComponent(novel.slug)}&c=${activeChapterNum - 1}`;
            prevBtn.textContent = `← Chapter ${activeChapterNum - 1}`;
        }

        const nextBtn = document.getElementById("nextChapterBtn");
        if (activeChapterNum >= totalChapters) {
            nextBtn.href = "allnovel.html";
            nextBtn.innerHTML = 'Explore Dastaan Library <span class="arrow">→</span>';
        } else {
            nextBtn.href = `read.html?n=${encodeURIComponent(novel.slug)}&c=${activeChapterNum + 1}`;
            nextBtn.innerHTML = `Continue to Chapter ${activeChapterNum + 1} <span class="arrow">→</span>`;
        }

        function switchPart(partNumber, scrollToStart) {
            const allParts = document.querySelectorAll(".part-content");
            const allTabs = document.querySelectorAll(".part-tab");
            allParts.forEach((p) => { p.classList.remove("active"); p.style.display = "none"; });

            const targetPart = document.getElementById(`part-${partNumber}`);
            if (targetPart) {
                targetPart.style.display = "block";
                targetPart.classList.add("active");
            }
            allTabs.forEach((t, idx) => t.classList.toggle("active", idx + 1 === partNumber));

            document.getElementById("railPartLabel").textContent = `Parts · ${partNumber} / ${totalParts}`;

            const contWrap = document.getElementById("partContinueWrap");
            const contBtn = document.getElementById("partContinueBtn");
            if (partNumber < totalParts) {
                const nextP = partNumber + 1;
                contWrap.style.display = "flex";
                contBtn.innerHTML = `Continue to Part ${nextP} <span class="arrow">→</span>`;
                contBtn.onclick = () => switchPart(nextP, true);
            } else {
                contWrap.style.display = "none";
            }

            try { localStorage.setItem(`activePart_${novel.slug}_ch${activeChapterNum}`, String(partNumber)); } catch (e) {}
            updateChapterStats();
            setupParagraphReveals();
            updateScrollUI();

            if (scrollToStart) {
                const readerCol = document.querySelector(".chapter-reader-col");
                if (readerCol) {
                    const nav = document.querySelector(".site-header");
                    const offset = (nav ? nav.offsetHeight : 70) + 28;
                    const y = readerCol.getBoundingClientRect().top + window.scrollY - offset;
                    window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
                }
            }
        }

        // Character tooltips + saved user highlights
        setupCharacterPopovers(novel.characters);
        loadHighlights();

        // Reveal page
        document.getElementById("readFallback").style.display = "none";
        document.getElementById("readMain").style.display = "block";
        document.getElementById("readFooter").style.display = "block";

        let savedPart = 1;
        try {
            const sp = parseInt(localStorage.getItem(`activePart_${novel.slug}_ch${activeChapterNum}`) || "1", 10);
            if (!isNaN(sp) && sp >= 1 && sp <= totalParts) savedPart = sp;
        } catch (e) {}
        switchPart(savedPart, false);

        const scrollKey = `scrollPos_${novel.slug}_ch${activeChapterNum}`;
        try {
            const savedScroll = localStorage.getItem(scrollKey);
            if (savedScroll && parseFloat(savedScroll) > 200) {
                setTimeout(() => {
                    window.scrollTo({ top: parseFloat(savedScroll), behavior: "smooth" });
                    showReaderToast("📍 Resumed from your last reading spot");
                }, 260);
            }
        } catch (e) {}

        let scrollTimer;
        window.addEventListener("scroll", () => {
            clearTimeout(scrollTimer);
            scrollTimer = setTimeout(() => {
                try {
                    if (window.scrollY > 200) localStorage.setItem(scrollKey, String(window.scrollY));
                } catch (e) {}
            }, 200);
        }, { passive: true });
    }
});
