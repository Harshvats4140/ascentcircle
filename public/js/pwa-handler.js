/**
 * PWA Handler - The Ascent Circle
 * Handles Service Worker registration, updates, and custom install prompts.
 */

(function() {
    let newWorker;
    let deferredPrompt;

    // 1. Service Worker Registration
    if ('serviceWorker' in navigator) {
        // Skip SW for admin panel to keep it clean and avoid caching issues
        if (!window.location.pathname.includes('admin.html')) {
            window.addEventListener('load', () => {
                navigator.serviceWorker.register('/sw.js')
                    .then((reg) => {
                        console.log('[PWA] Service Worker registered');
                        
                        reg.addEventListener('updatefound', () => {
                            newWorker = reg.installing;
                            newWorker.addEventListener('statechange', () => {
                                if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                                    // Update toast disabled as per user request
                                }
                            });
                        });
                    })
                    .catch((err) => console.error('[PWA] Service Worker failed', err));
            });

            // Handle refresh message from SW
            navigator.serviceWorker.addEventListener('controllerchange', () => {
                window.location.reload();
            });
        }
    }

    // 2. Custom Install Prompt
    window.addEventListener('beforeinstallprompt', (e) => {
        // Always prevent the default mini-infobar or banner
        e.preventDefault();
        deferredPrompt = e;
        
        // CUSTOM BANNER LOGIC REMOVED AS PER USER REQUEST TO CLEAN UI
    });


    function showInstallBanner() {
        const banner = document.getElementById('pwa-install-banner');
        if (banner) banner.classList.add('show');
    }

    // 3. Event Listeners
    document.addEventListener('DOMContentLoaded', () => {
        // Refresh button
        const refreshBtn = document.getElementById('pwa-refresh-btn');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => {
                if (newWorker) {
                    newWorker.postMessage({ action: 'skipWaiting' });
                } else {
                    window.location.reload();
                }
            });
        }

        // Install button
        const installBtn = document.getElementById('pwa-install-btn');
        if (installBtn) {
            installBtn.addEventListener('click', async () => {
                if (!deferredPrompt) return;
                deferredPrompt.prompt();
                const { outcome } = await deferredPrompt.userChoice;
                console.log(`[PWA] Install choice: ${outcome}`);
                deferredPrompt = null;
                hideInstallBanner();
            });
        }

        // Close install banner
        const closeInstallBtn = document.getElementById('pwa-install-close');
        if (closeInstallBtn) {
            closeInstallBtn.addEventListener('click', () => {
                hideInstallBanner();
                sessionStorage.setItem('pwa_install_dismissed', 'true');
            });
        }

        function hideInstallBanner() {
            const banner = document.getElementById('pwa-install-banner');
            if (banner) banner.classList.remove('show');
        }

        // Active state for bottom nav
        const currentPage = window.location.pathname.split('/').pop() || 'index.html';
        document.querySelectorAll('.mobile-bottom-nav a').forEach(a => {
            if (a.getAttribute('href') === currentPage) {
                a.classList.add('active');
            } else {
                a.classList.remove('active');
            }
        });
    });
})();
