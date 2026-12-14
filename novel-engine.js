document.addEventListener("DOMContentLoaded", () => {
    // 1. Custom Gold Cursor & Scroll Progress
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

    const scrollProgress = document.getElementById("scrollProgress");
    if (scrollProgress) {
        const updateProgress = () => {
            const top = document.documentElement.scrollTop || document.body.scrollTop;
            const max = document.documentElement.scrollHeight - document.documentElement.clientHeight;
            scrollProgress.style.width = (max > 0 ? (top / max) * 100 : 0) + "%";
        };
        window.addEventListener("scroll", updateProgress, { passive: true });
        window.addEventListener("load", updateProgress);
    }

    // 2. Drawer & Contact Modal Controls
    const drawer = document.getElementById("chapterDrawer");
    const overlay = document.getElementById("settingsOverlay");
    const contactModal = document.getElementById("contactModal");

    window.closeAllDrawers = function () {
        if (drawer) drawer.classList.remove("active");
        if (contactModal) contactModal.classList.remove("active");
        if (overlay) overlay.classList.remove("active");
        document.documentElement.classList.remove("settings-open");
    };

    window.openChapters = function (e) {
        if (e) e.preventDefault();
        window.closeAllDrawers();
        if (drawer) drawer.classList.add("active");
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

    const chaptersBtn = document.getElementById("chaptersButton");
    const exploreBtn = document.getElementById("exploreIndexBtn");
    const closeChBtn = document.getElementById("closeChapters");
    const closeContactBtn = document.getElementById("closeContact");
    const openContactLink = document.getElementById("openContactLink");

    if (chaptersBtn) chaptersBtn.addEventListener("click", window.openChapters);
    if (exploreBtn) exploreBtn.addEventListener("click", window.openChapters);
    if (closeChBtn) closeChBtn.addEventListener("click", window.closeAllDrawers);
    if (closeContactBtn) closeContactBtn.addEventListener("click", window.closeAllDrawers);
    if (openContactLink) openContactLink.addEventListener("click", window.openContact);
    if (overlay) overlay.addEventListener("click", window.closeAllDrawers);

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            if ((drawer && drawer.classList.contains("active")) || (contactModal && contactModal.classList.contains("active"))) {
                window.closeAllDrawers();
            }
        }
    });

    // Smooth section scrolling
    document.querySelectorAll('.dn-links a[href^="#"], .footer-nav a[href^="#"]').forEach((link) => {
        link.addEventListener("click", function (e) {
            const id = this.getAttribute("href");
            if (id && id.startsWith("#")) {
                const el = document.querySelector(id);
                if (el) {
                    e.preventDefault();
                    el.scrollIntoView({ behavior: "smooth" });
                }
            }
        });
    });

    // Web3Forms Contact handler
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
                if (statusEl) statusEl.textContent = "Network error. Please check your connection and try again.";
            })
            .finally(() => {
                if (submitBtn) { submitBtn.textContent = originalText; submitBtn.disabled = false; }
            });
        });
    }

    // 3. Load Novel Data from data/novels.json
    const params = new URLSearchParams(window.location.search);
    const slug = (params.get("n") || "").trim();

    function showError(title, desc) {
        const fb = document.getElementById("novelFallback");
        const t = document.getElementById("fallbackTitle");
        const d = document.getElementById("fallbackDesc");
        const b = document.getElementById("fallbackBackBtn");
        if (fb) fb.style.display = "flex";
        if (t) t.textContent = title;
        if (d) d.textContent = desc;
        if (b) b.style.display = "inline-flex";
    }

    if (!slug) {
        showError("No Novel Selected", "Choose a novel from the Dastaan library to begin reading.");
        return;
    }

    if (slug === "parda-aur-mijaaz") {
        window.location.replace("parda-aur-mijaaz/home.html" + (window.location.hash || ""));
        return;
    }

    fetch("data/novels.json?t=" + Date.now())
        .then((res) => {
            if (!res.ok) throw new Error("Catalog fetch failed");
            return res.json();
        })
        .then((novels) => {
            const novel = Array.isArray(novels) ? novels.find((item) => item && item.slug === slug) : null;
            if (!novel) {
                showError("Novel Not Found", "This novel does not exist in the library or has not been published yet.");
                return;
            }
            renderNovel(novel);
        })
        .catch(() => {
            showError("Could Not Load Novel", "Please check your connection or return to the Dastaan library.");
        });

    function splitTitle(title, prefix, accent) {
        if (prefix !== undefined && accent !== undefined && (prefix || accent)) {
            return { head: prefix, em: accent };
        }
        const parts = (title || "Novel").trim().split(/\s+/);
        if (parts.length <= 1) return { head: "", em: title };
        if (parts.length === 2) return { head: parts[0] + " ", em: parts[1] };
        const splitAt = Math.ceil(parts.length / 2);
        return { head: parts.slice(0, splitAt).join(" ") + " ", em: parts.slice(splitAt).join(" ") };
    }

    function updateContinueButton(novelSlug, totalChapters) {
        const btn = document.getElementById("mainReadBtn");
        if (!btn) return;
        const label = btn.querySelector(".btn-label");
        let savedCh = 0;
        try {
            const raw = localStorage.getItem("last_read_novel_" + novelSlug);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && parsed.chapter >= 1 && parsed.chapter <= totalChapters) {
                    savedCh = parsed.chapter;
                }
            }
        } catch (e) {}

        if (savedCh >= 1) {
            btn.href = `read.html?n=${encodeURIComponent(novelSlug)}&c=${savedCh}`;
            if (label) label.textContent = `Continue Reading (Ch ${savedCh})`;
        } else {
            btn.href = `read.html?n=${encodeURIComponent(novelSlug)}&c=1`;
            if (label) label.textContent = "Begin Reading";
        }
    }

    function renderNovel(novel) {
        document.title = `${novel.title} — Dastaan`;
        const navLogo = document.getElementById("navNovelLogo");
        if (navLogo) {
            navLogo.textContent = novel.title;
            navLogo.href = `novel.html?n=${encodeURIComponent(novel.slug)}`;
        }

        const totalChapters = Math.max(1, Number(novel.chaptersCount) || 1);
        const year = novel.year || "2026";
        const author = novel.author || "Mohammad";

        document.getElementById("heroBadgeText").textContent = `AN URDU NOVEL BY ${author.toUpperCase()} · ${year}`;

        const heroH1 = document.getElementById("heroTitle");
        heroH1.textContent = "";
        const tp = splitTitle(novel.title, novel.titlePrefix, novel.titleAccent);
        if (tp.head) heroH1.appendChild(document.createTextNode(tp.head));
        const em = document.createElement("em");
        em.textContent = tp.em;
        heroH1.appendChild(em);

        const urduEl = document.getElementById("heroUrdu");
        if (novel.urduLine && novel.urduLine.trim()) {
            urduEl.textContent = novel.urduLine.trim();
            urduEl.style.display = "block";
        }

        document.getElementById("heroDesc").textContent = novel.heroDescription || novel.cardTagline || novel.tagline || "";
        document.getElementById("exploreIndexBtn").textContent = `Explore Index (${totalChapters} Chapter${totalChapters === 1 ? "" : "s"})`;
        document.getElementById("metaAuthor").textContent = author;
        document.getElementById("metaYear").textContent = year;
        document.getElementById("metaStatus").textContent = novel.completedLabel || `${novel.status || "Complete"} (${totalChapters} Chapters)`;

        const coverImg = document.getElementById("heroCoverImg");
        coverImg.src = novel.cover || "cover.jpg";
        coverImg.alt = `${novel.title} Cover`;

        // Core Story
        document.getElementById("coreSubtitle").textContent = novel.coreSubtitle || "Beneath the lines";
        const synContainer = document.getElementById("synopsisText");
        synContainer.textContent = "";
        if (novel.coreLead) {
            const leadP = document.createElement("p");
            leadP.className = "synopsis-lead";
            leadP.textContent = novel.coreLead;
            synContainer.appendChild(leadP);
        }
        const paras = Array.isArray(novel.coreParagraphs) ? novel.coreParagraphs : [];
        paras.forEach((pt) => {
            if (!pt || !pt.trim()) return;
            const p = document.createElement("p");
            p.textContent = pt.trim();
            synContainer.appendChild(p);
        });

        if (novel.sideQuote && novel.sideQuote.trim()) {
            document.getElementById("sideQuoteText").textContent = novel.sideQuote.trim();
            document.getElementById("sideQuoteCard").style.display = "block";
        }
        document.getElementById("progressBadgeText").textContent = novel.status === "Ongoing" ? "Ongoing" : "100% Complete";
        document.getElementById("progressSubText").textContent = `All ${totalChapters} Chapter${totalChapters === 1 ? "" : "s"} Available`;

        // Characters
        const charGrid = document.getElementById("characterGrid");
        charGrid.textContent = "";
        const chars = Array.isArray(novel.characters) ? novel.characters : [];
        chars.forEach((ch, idx) => {
            if (!ch || !ch.name) return;
            const card = document.createElement("article");
            card.className = "character-card dastaan-card reveal active";

            const header = document.createElement("div");
            header.className = "character-card-header";
            const mono = document.createElement("div");
            mono.className = "character-monogram";
            mono.textContent = ch.name.trim().charAt(0).toUpperCase();
            const role = document.createElement("span");
            role.className = "character-role";
            role.textContent = ch.role || `Character · 0${idx + 1}`;
            header.appendChild(mono);
            header.appendChild(role);

            const h3 = document.createElement("h3");
            h3.textContent = ch.name;
            const bioP = document.createElement("p");
            bioP.textContent = ch.bio || "";

            card.appendChild(header);
            card.appendChild(h3);
            card.appendChild(bioP);
            charGrid.appendChild(card);
        });

        if (chars.length >= 2) {
            document.getElementById("relNodeA").textContent = chars[0].name;
            document.getElementById("relNodeB").textContent = chars[1].name;
            document.getElementById("relDynamicText").textContent = novel.relDynamic || "Unspoken Understanding & Destiny";
            document.getElementById("relMapWrapper").style.display = "block";
        }

        // Author
        document.getElementById("authorInitial").textContent = author.trim().charAt(0).toUpperCase();
        document.getElementById("authorName").textContent = author;
        document.getElementById("authorTagline").textContent = novel.authorTagline || "Writer & Storyteller";
        const authBio = document.getElementById("authorBio");
        authBio.textContent = "";
        const authParas = Array.isArray(novel.authorBio) && novel.authorBio.length
            ? novel.authorBio
            : [`${author} writes Urdu stories rooted in emotion, faith, and the silent choices that shape human destiny.`];
        authParas.forEach((ap) => {
            if (!ap || !ap.trim()) return;
            const p = document.createElement("p");
            p.textContent = ap.trim();
            authBio.appendChild(p);
        });

        // Quote Band
        const sigQuote = (novel.signatureQuote || novel.tagline || "").trim();
        if (sigQuote) {
            document.getElementById("quoteBandText").textContent = sigQuote.startsWith('"') ? sigQuote : `"${sigQuote}"`;
            document.getElementById("quoteBandAuthor").textContent = `${novel.title} · ${author}`;
            document.getElementById("quoteBand").style.display = "block";
        }

        // Footer & Contact Subject
        document.getElementById("footerNovelTitle").textContent = novel.title;
        document.getElementById("footerNovelDesc").textContent = novel.heroDescription || novel.cardTagline || "";
        document.getElementById("footerBottom").textContent = `© ${year} ${novel.title} · Dastaan Sukoon-e-Dil.`;
        document.getElementById("drawerNovelKicker").textContent = novel.title;
        document.getElementById("contactSubject").value = `New Message from ${novel.title} (Dastaan Contact Us)`;

        // Build Chapter Drawer (all unlocked)
        const drawerList = document.getElementById("drawerChapterList");
        drawerList.textContent = "";
        for (let i = 1; i <= totalChapters; i++) {
            const a = document.createElement("a");
            a.className = "chapter-link";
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

        // Continue Reading & Reveal
        updateContinueButton(novel.slug, totalChapters);
        window.addEventListener("pageshow", () => updateContinueButton(novel.slug, totalChapters));

        document.getElementById("novelFallback").style.display = "none";
        document.getElementById("novelMain").style.display = "block";
        document.getElementById("novelFooter").style.display = "block";

        const revealEls = document.querySelectorAll(".reveal");
        if ("IntersectionObserver" in window) {
            const io = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("active");
                        io.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.1 });
            revealEls.forEach((el) => io.observe(el));
        } else {
            revealEls.forEach((el) => el.classList.add("active"));
        }

        if (window.location.hash === "#chapters") {
            setTimeout(() => window.openChapters(), 120);
        }
    }
});
