document.addEventListener('DOMContentLoaded', () => {
    // --- 1. GESTION CONFORME DES COOKIES (RGPD / CNIL) ---
    const cookieBanner = document.getElementById('cookie-banner');
    const consent = localStorage.getItem('rgpd_consent');

    if (cookieBanner) {
        if (!consent) cookieBanner.classList.remove('hidden');

        const acceptBtn = document.getElementById('accept-cookies');
        const rejectBtn = document.getElementById('reject-cookies');
        const manageBtn = document.getElementById('manage-cookies');

        if (acceptBtn) acceptBtn.addEventListener('click', () => {
            localStorage.setItem('rgpd_consent', 'accepted');
            cookieBanner.classList.add('hidden');
        });
        if (rejectBtn) rejectBtn.addEventListener('click', () => {
            localStorage.setItem('rgpd_consent', 'rejected');
            cookieBanner.classList.add('hidden');
        });
        if (manageBtn) manageBtn.addEventListener('click', () => {
            cookieBanner.classList.remove('hidden');
        });
    }

    // --- 2. DYNAMISATION DE LA BARRE DE NAVIGATION ---
    const header = document.getElementById('main-header');
    const nav = document.getElementById('categories-nav');
    const scrollLeftBtn = document.getElementById('scroll-left');
    const scrollRightBtn = document.getElementById('scroll-right');
    const filterBtns = document.querySelectorAll('.filter-btn');

    // Ombre dynamique au défilement de la page
    window.addEventListener('scroll', () => {
        if (!header) return;
        header.classList.toggle('scrolled', window.scrollY > 15);
    });

    // Gestion des flèches gauche/droite
    function updateScrollArrows() {
        if (!nav || !scrollLeftBtn || !scrollRightBtn) return;
        scrollLeftBtn.classList.toggle('hidden', nav.scrollLeft <= 5);
        const maxScroll = nav.scrollWidth - nav.clientWidth - 5;
        scrollRightBtn.classList.toggle('hidden', nav.scrollLeft >= maxScroll);
    }

    if (nav) {
        nav.addEventListener('scroll', updateScrollArrows);
        window.addEventListener('resize', updateScrollArrows);
    }

    if (scrollLeftBtn) {
        scrollLeftBtn.addEventListener('click', () => nav.scrollBy({ left: -220, behavior: 'smooth' }));
    }
    if (scrollRightBtn) {
        scrollRightBtn.addEventListener('click', () => nav.scrollBy({ left: 220, behavior: 'smooth' }));
    }

    // --- 3. FILTRAGE, FAVORIS ET AFFICHAGE DES OFFRES ---
    const grid = document.getElementById('deals-grid');
    if (!grid || typeof DEALS_DATA === 'undefined') return;

    const searchInput = document.getElementById('search-input');
    const sortSelect = document.getElementById('sort-select');
    const resultsCount = document.getElementById('results-count');
    const favFilterBtn = document.getElementById('fav-filter-btn');
    const favCountEl = document.getElementById('fav-count');

    let currentCategory = 'all';
    let currentSearch = '';
    let currentSort = 'discount';
    let showOnlyFavs = false;
    let favorites = JSON.parse(localStorage.getItem('radarpromo_favs') || '[]');

    // Remplit les petits compteurs de produits sur chaque bouton de catégorie
    function updateCategoryCounts() {
        document.querySelectorAll('.cat-count').forEach(badge => {
            const cat = badge.dataset.count;
            const count = cat === 'all' 
                ? DEALS_DATA.length 
                : DEALS_DATA.filter(d => d.category === cat).length;
            badge.textContent = count;
        });
        if (favCountEl) favCountEl.textContent = favorites.length;
    }

    function updateDisplay() {
        let filtered = DEALS_DATA.filter(deal => {
            const discount = ((deal.referencePrice - deal.price) / deal.referencePrice) * 100;
            if (discount < 10) return false;

            if (showOnlyFavs && !favorites.includes(deal.id)) return false;
            const matchCategory = currentCategory === 'all' || deal.category === currentCategory;
            const matchSearch = deal.title.toLowerCase().includes(currentSearch.toLowerCase()) ||
                                deal.merchant.toLowerCase().includes(currentSearch.toLowerCase());

            return matchCategory && matchSearch;
        });

        filtered.sort((a, b) => {
            if (currentSort === 'price-asc') return a.price - b.price;
            if (currentSort === 'price-desc') return b.price - a.price;
            const discA = (a.referencePrice - a.price) / a.referencePrice;
            const discB = (b.referencePrice - b.price) / b.referencePrice;
            return discB - discA;
        });

        if (resultsCount) {
            resultsCount.textContent = `${filtered.length} offre${filtered.length > 1 ? 's' : ''} vérifiée${filtered.length > 1 ? 's' : ''}`;
        }

        renderDeals(filtered);
    }

    function renderDeals(deals) {
        if (deals.length === 0) {
            grid.innerHTML = showOnlyFavs
                ? '<p class="empty-msg">Vous n\'avez encore aucun bon plan en favori. Cliquez sur 🤍 sur une offre pour la sauvegarder !</p>'
                : '<p class="empty-msg">Aucune offre ne correspond à votre sélection.</p>';
            return;
        }

        grid.innerHTML = deals.map(deal => {
            const discount = Math.round(((deal.referencePrice - deal.price) / deal.referencePrice) * 100);
            const savings = (deal.referencePrice - deal.price).toFixed(2);
            const isFav = favorites.includes(deal.id);

            return `
                <article class="deal-card">
                    <div>
                        <div class="deal-header">
                            <span class="merchant-pill">${deal.merchant}</span>
                            <span class="discount-badge">-${discount}%</span>
                        </div>
                        <div class="deal-img-wrapper">
                            <img src="${deal.image}" alt="${deal.title}" class="deal-img" loading="lazy">
                        </div>
                        <span class="verified-tag">✓ Prix vérifié sur 30 jours</span>
                        <h3 class="deal-title">${deal.title}</h3>
                    </div>
                    <div>
                        <div class="price-box">
                            <div class="price-row">
                                <span class="current-price">${deal.price.toFixed(2)} €</span>
                                <span class="old-price">${deal.referencePrice.toFixed(2)} €</span>
                            </div>
                            <span class="savings-text">Vous économisez ${savings} €</span>
                            <span class="omnibus-note">Prix le plus bas avant promo : ${deal.referencePrice.toFixed(2)} €</span>
                        </div>
                        <div class="card-actions">
                            <a href="${deal.affiliateUrl}" target="_blank" rel="sponsored nofollow noopener" class="btn-deal">
                                Voir chez ${deal.merchant}
                            </a>
                            <button class="btn-share" title="Sauvegarder en favori" onclick="toggleFavorite(${deal.id})">
                                ${isFav ? '❤️' : '🤍'}
                            </button>
                            <button class="btn-share" title="Copier le lien" onclick="copyDealLink('${deal.affiliateUrl}', this)">
                                🔗
                            </button>
                        </div>
                    </div>
                </article>
            `;
        }).join('');
    }

    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            showOnlyFavs = false;
            if (favFilterBtn) favFilterBtn.classList.remove('active');
            
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            btn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
            currentCategory = btn.dataset.category;
            
            updateDisplay();
        });
    });

    if (favFilterBtn) {
        favFilterBtn.addEventListener('click', () => {
            showOnlyFavs = !showOnlyFavs;
            favFilterBtn.classList.toggle('active', showOnlyFavs);
            updateDisplay();
        });
    }

    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            currentSearch = e.target.value;
            updateDisplay();
        });
    }

    if (sortSelect) {
        sortSelect.addEventListener('change', (e) => {
            currentSort = e.target.value;
            updateDisplay();
        });
    }

    // Fonction globale pour les favoris
    window.toggleFavorite = function(id) {
        if (favorites.includes(id)) {
            favorites = favorites.filter(f => f !== id);
        } else {
            favorites.push(id);
        }
        localStorage.setItem('radarpromo_favs', JSON.stringify(favorites));
        updateCategoryCounts();
        updateDisplay();
    };

    // Initialisation au chargement
    updateCategoryCounts();
    updateDisplay();
    setTimeout(updateScrollArrows, 50);
});

function copyDealLink(url, btnElement) {
    navigator.clipboard.writeText(url).then(() => {
        const originalText = btnElement.textContent;
        btnElement.textContent = '✅';
        setTimeout(() => { btnElement.textContent = originalText; }, 1500);
    });
}
