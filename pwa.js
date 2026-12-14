(function () {
    let deferredPrompt = null;
    const isStandalone = window.matchMedia && window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;

    // 1. Register Service Worker on HTTPS / localhost
    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
        window.addEventListener("load", () => {
            navigator.serviceWorker.register("sw.js").catch(() => {});
        });
    }

    // 2. Standalone App Launch Splash (Sukun-style centered seal emblem on app open)
    if (isStandalone && !sessionStorage.getItem("dastaan_app_splashed")) {
        sessionStorage.setItem("dastaan_app_splashed", "1");
        const splash = document.createElement("div");
        splash.id = "dastaanLaunchSplash";
        splash.style.cssText = "position:fixed;inset:0;z-index:9999999;background:#0c0907;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;transition:opacity 0.55s ease;";
        splash.innerHTML = `
            <div style="width:112px;height:112px;border-radius:50%;background:radial-gradient(circle at 30% 30%, #241911, #120c08);border:1.5px solid rgba(226,184,87,0.45);box-shadow:0 0 42px rgba(226,184,87,0.22);display:flex;align-items:center;justify-content:center;">
                <svg viewBox="0 0 36 36" width="54" height="54" fill="none" xmlns="http://www.w3.org/2000/svg" style="color:#e2b857;">
                    <path d="M7.5 27A13 13 0 1 1 28.5 27" stroke="currentColor" stroke-opacity="0.38" stroke-width="1.15" stroke-linecap="round"/>
                    <path d="M18 5C21 10 24 13 24 16.8C24 19.8 21.8 22.5 20.8 25.2H15.2C14.2 22.5 12 19.8 12 16.8C12 13 15 10 18 5Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>
                    <line x1="18" y1="5" x2="18" y2="16" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/>
                    <circle cx="18" cy="17.5" r="1.45" fill="currentColor"/>
                    <path d="M14.2 28.2H21.8" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
                </svg>
            </div>
            <span style="font-family:'Bodoni Moda',serif;font-style:italic;font-size:26px;color:#e2b857;letter-spacing:0.02em;">Dastaan</span>
        `;
        document.documentElement.appendChild(splash);
        window.addEventListener("load", () => {
            setTimeout(() => {
                splash.style.opacity = "0";
                setTimeout(() => splash.remove(), 600);
            }, 650);
        });
    }

    function updateInstallButtons() {
        const btns = document.querySelectorAll("[data-install-dastaan]");
        btns.forEach((btn) => {
            if (isStandalone) {
                btn.style.display = "none";
            } else {
                btn.style.display = "";
            }
        });
    }

    window.addEventListener("beforeinstallprompt", (e) => {
        e.preventDefault();
        deferredPrompt = e;
        updateInstallButtons();
    });

    window.addEventListener("appinstalled", () => {
        deferredPrompt = null;
        document.querySelectorAll("[data-install-dastaan]").forEach((b) => { b.style.display = "none"; });
    });

    function showInstallGuideModal() {
        let modal = document.getElementById("dastaanInstallGuide");
        if (!modal) {
            modal = document.createElement("div");
            modal.id = "dastaanInstallGuide";
            modal.style.cssText = "position:fixed;inset:0;z-index:1000010;background:rgba(12,9,7,0.82);backdrop-filter:blur(10px);display:flex;align-items:center;justify-content:center;padding:1rem;";
            const msg = isIOS
                ? 'Safari mein neeche <strong>Share (⎙)</strong> icon dabakar <strong>"Add to Home Screen"</strong> choose karein.'
                : 'Browser menu (<strong>⋮</strong>) khol kar <strong>"Install app"</strong> ya <strong>"Add to Home screen"</strong> choose karein.';
            modal.innerHTML = `
                <div style="background:var(--bg-drawer,#140e0a);border:1px solid var(--accent-gold,#e2b857);border-radius:22px;padding:1.8rem 1.5rem;max-width:380px;width:100%;text-align:center;color:var(--text-primary,#f8f1ea);box-shadow:0 24px 60px rgba(0,0,0,0.8);">
                    <div style="font-size:2rem;margin-bottom:0.6rem;">📲</div>
                    <h3 style="font-family:'Bodoni Moda',serif;font-style:italic;font-size:1.5rem;color:var(--accent-gold,#e2b857);margin-bottom:0.65rem;">Install Dastaan App</h3>
                    <p style="font-size:0.9rem;line-height:1.65;color:var(--text-muted,#ad9a88);margin-bottom:1.25rem;">${msg}</p>
                    <button type="button" id="closeInstallGuide" style="background:var(--accent-gold,#e2b857);color:var(--btn-text,#0c0907);border:none;border-radius:999px;padding:10px 24px;font-weight:700;font-size:11px;letter-spacing:0.18em;text-transform:uppercase;cursor:pointer;">Got It</button>
                </div>
            `;
            document.body.appendChild(modal);
            modal.addEventListener("click", (ev) => {
                if (ev.target === modal || ev.target.id === "closeInstallGuide") modal.style.display = "none";
            });
        } else {
            modal.style.display = "flex";
        }
    }

    window.installDastaanApp = async function (e) {
        if (e) e.preventDefault();
        if (deferredPrompt) {
            deferredPrompt.prompt();
            await deferredPrompt.userChoice;
            deferredPrompt = null;
            updateInstallButtons();
        } else {
            showInstallGuideModal();
        }
    };

    document.addEventListener("click", (e) => {
        const trigger = e.target.closest("[data-install-dastaan]");
        if (trigger) window.installDastaanApp(e);
    });

    document.addEventListener("DOMContentLoaded", updateInstallButtons);
})();
