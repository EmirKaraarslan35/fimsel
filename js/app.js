import * as Auth from './auth.js';
import * as TMDB from './tmdb.js';
import * as Movies from './movies.js';
import { renderMovies, openPreviewModal } from './cards.js';
import { initWheel, updateWheelData } from './wheel.js';
import { renderStats } from './stats.js';
import { initCalendar } from './calendar.js';
import { initOneSignal } from './onesignal.js';

window.showToast = function(message, icon = '✨') {
    const container = document.getElementById('toast-container');
    if(!container) return;

    const toast = document.createElement('div');
    toast.className = 'toast-msg';
    toast.innerHTML = `<span class="toast-icon">${icon}</span> <span>${message}</span>`;
    
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.classList.add('hiding');
        toast.addEventListener('animationend', () => toast.remove());
    }, 4000);
};

document.addEventListener('DOMContentLoaded', () => {
    console.log("FİMSEL Başlatıldı!");
    Auth.init();
    
    // OneSignal Bildirimlerini Başlat
    initOneSignal();
    
    // Çarkıfelek Başlat
    initWheel();

    // Firebase'i dinlemeye başla (Gerçek Zamanlı)
    Movies.initMovies((updatedMovies) => {
        applyFilterAndRender();
        
        // Eğer o an çark sayfasındaysak çark verilerini de güncelle
        const wheelPage = document.getElementById('wheel-page');
        if(wheelPage && wheelPage.classList.contains('active-page')) {
            updateWheelData();
        }
    });

    // Otomatik Seed (Artık Firebase'e kontrol atıyor)
    seedMoviesList();

    // Navigasyon (SPA) Menü Yönlendirmeleri
    const navItems = document.querySelectorAll('.nav-item');
    const pages = document.querySelectorAll('.page-content');
    
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            const targetId = item.getAttribute('data-target');
            if(!targetId) return;

            e.preventDefault();
            navItems.forEach(n => n.classList.remove('active'));
            item.classList.add('active');
            
            pages.forEach(p => {
                p.classList.remove('active-page');
                p.style.display = 'none'; // Kesin gizleme (Çark hatasına karşı)
                if(p.id === targetId) {
                    p.classList.add('active-page');
                    p.style.display = 'block';
                }
            });
            
            if(targetId === 'wheel-page') {
                updateWheelData(); 
            } else if (targetId === 'stats-page') {
                renderStats();
            } else if (targetId === 'plans-page') {
                initCalendar();
            }
        });
    });

    // Çıkış (Logout) İşlemi
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            sessionStorage.removeItem('fimsel_profile');
            document.getElementById('main-section').classList.remove('active');
            document.getElementById('login-section').classList.add('active');
            document.getElementById('login-password').value = '';
            window.showToast('Çıkış yapıldı, görüşmek üzere!', '👋');
        });
    }

    // Takvim Randevuları Saat Kontrolü (Her 30 saniyede bir)
    let notifiedMovies = [];
    setInterval(() => {
        // Eğer bildirim ayarı kapalıysa hiç kontrol etme
        const notifyPlanEl = document.getElementById('setting-notify-plan');
        if(notifyPlanEl && !notifyPlanEl.checked) return;

        const now = new Date();
        const currentTimeStr = now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0');
        const todayStr = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
        
        Movies.movies.forEach(m => {
            if (m.plannedDate === todayStr && m.plannedTime === currentTimeStr) {
                if(!notifiedMovies.includes(m.id)) {
                    window.showToast(`Film Saati Geldi! Mısırları kap, "${m.title}" başlıyor!`, '🍿');
                    notifiedMovies.push(m.id);
                }
            }
        });
    }, 30000);

    // Arama Çubuğu Mantığı
    const searchInput = document.getElementById('search-input');
    const searchResults = document.getElementById('search-results');
    let debounceTimer;

    searchInput.addEventListener('input', (e) => {
        clearTimeout(debounceTimer);
        const query = e.target.value.trim();
        
        if (query.length < 2) {
            searchResults.style.display = 'none';
            return;
        }

        debounceTimer = setTimeout(async () => {
            const results = await TMDB.searchMovies(query);
            renderSearchResults(results);
        }, 500);
    });

    function renderSearchResults(results) {
        searchResults.innerHTML = '';
        if (results.length === 0) {
            searchResults.innerHTML = '<div style="padding: 12px; color: #a0a0a0; text-align: center;">Sonuç bulunamadı.</div>';
        } else {
            // İlk 6 sonucu göster
            results.slice(0, 6).forEach(movie => {
                const item = document.createElement('div');
                item.className = 'search-result-item';
                const posterUrl = movie.poster_path ? TMDB.getImageUrl(movie.poster_path) : 'https://via.placeholder.com/40x60?text=Yok';
                const year = (movie.release_date || movie.first_air_date || '').split('-')[0];
                
                item.innerHTML = `
                    <img src="${posterUrl}" alt="poster">
                    <div class="search-result-item-info">
                        <h4>${movie.title || movie.name}</h4>
                        <span>${year}</span>
                    </div>
                `;
                
                item.addEventListener('click', () => {
                    openPreviewModal(movie);
                    searchInput.value = '';
                    searchResults.style.display = 'none';
                });
                
                searchResults.appendChild(item);
            });
        }
        searchResults.style.display = 'flex';
    }

    // Arama dışına tıklayınca kapat
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.search-bar')) {
            if(searchResults) searchResults.style.display = 'none';
        }
    });

    // Kaynak Filtre Butonları (Filmlerim / Ortak Liste)
    const sourceBtns = document.querySelectorAll('.source-btn');
    sourceBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            sourceBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            applyFilterAndRender();
        });
    });

    // Durum Filtre Butonları Mantığı
    const filterBtns = document.querySelectorAll('.filter-btn');
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            applyFilterAndRender();
        });
    });

    function applyFilterAndRender() {
        const activeFilterBtn = document.querySelector('.filter-btn.active');
        const activeSourceBtn = document.querySelector('.source-btn.active');
        if(!activeFilterBtn) return;
        
        let movieList = [...Movies.movies];
        
        // 1. Kaynak Filtreleme (Filmlerim / Ortak Liste)
        const activeSource = activeSourceBtn ? activeSourceBtn.getAttribute('data-source') : 'all';
        if (activeSource === 'mine') {
            const currentProfile = sessionStorage.getItem('fimsel_profile') || 'partner1';
            movieList = movieList.filter(m => m.addedBy === currentProfile);
        }
        
        // 2. Durum Filtreleme
        const activeFilter = activeFilterBtn.getAttribute('data-filter');
        if (activeFilter !== 'all') {
            movieList = movieList.filter(m => m.status === activeFilter);
        }
        
        renderMovies(movieList);
        updateWelcomeBanner();
    }

    // Hoş Geldin Mesajı
    function updateWelcomeBanner() {
        const banner = document.getElementById('welcome-banner');
        if (!banner) return;
        
        const profileName = sessionStorage.getItem('fimsel_name') || 'Kullanıcı';
        const profileAvatar = sessionStorage.getItem('fimsel_avatar') || '👤';
        const currentProfile = sessionStorage.getItem('fimsel_profile') || 'partner1';
        
        // Saat bazlı selamlama
        const hour = new Date().getHours();
        let greeting;
        if (hour >= 6 && hour < 12) greeting = 'Günaydın';
        else if (hour >= 12 && hour < 18) greeting = 'İyi günler';
        else if (hour >= 18 && hour < 23) greeting = 'İyi akşamlar';
        else greeting = 'Gece kuşu';
        
        const greetEmoji = hour >= 6 && hour < 18 ? '☀️' : '🌙';
        
        // İstatistikler
        const myMovies = Movies.movies.filter(m => m.addedBy === currentProfile);
        const myUnwatched = myMovies.filter(m => m.status === 'unwatched').length;
        const totalMovies = Movies.movies.length;
        
        banner.innerHTML = `
            <div style="font-size: 1.8rem;">${profileAvatar}</div>
            <div class="welcome-text">
                <div class="welcome-greeting">${greeting} ${profileName}! ${greetEmoji}</div>
                <div class="welcome-stats">
                    Panonda <strong>${myMovies.length}</strong> film var, <strong>${myUnwatched}</strong> tanesi izlenmemiş. 
                    Ortak listede toplam <strong>${totalMovies}</strong> film.
                </div>
            </div>
        `;
        banner.classList.add('visible');
    }

    // KULLANICININ HAZIR LİSTESİNİ ÇEKME FONKSİYONU
    async function seedMoviesList() {
        const seeded = await Movies.hasSeeded();
        if(seeded) return; // Zaten bulutta var
        
        console.log("Kullanıcının listesi TMDB'den çekiliyor ve Firebase'e aktarılıyor...");
        const list = [
            { title: "mustang", status: "watched" },
            { title: "Lupin", status: "watched" },
            { title: "7 yüz", status: "watched" },
            { title: "itirazim var", status: "watched" },
            { title: "the unlikely pilgrimage of harold fry", status: "watched" },
            { title: "requiem for a dream", status: "watched" },
            { title: "masum", status: "watched" },
            { title: "the watchers", status: "watched" },
            { title: "İKİLEMLER", status: "unwatched" },
            { title: "maleficent", status: "unwatched" },
            { title: "still alice", status: "unwatched" },
            { title: "a cure for wellness", status: "unwatched" },
            { title: "11.22.63", status: "unwatched" },
            { title: "chernobyl", status: "unwatched" },
            { title: "the pianist", status: "unwatched" },
            { title: "blade runner 2049", status: "unwatched" },
            { title: "soul", status: "unwatched" },
            { title: "divergent", status: "unwatched" },
            { title: "nekro", status: "unwatched" },
            { title: "unthinkable", status: "unwatched" },
            { title: "tamam mıyız", status: "unwatched" },
            { title: "kasaba", status: "unwatched" },
            { title: "annemin yarası", status: "unwatched" },
            { title: "deney", status: "unwatched" }
        ];

        const origPlaceholder = searchInput.placeholder;
        searchInput.placeholder = "Listeniz Buluta Yükleniyor...";

        for(let item of list) {
            let res = await TMDB.searchMovies(item.title);
            if(res && res.length > 0) {
                Movies.addMovie(res[0], item.status);
            }
        }
        
        Movies.setSeeded();
        searchInput.placeholder = origPlaceholder;
        console.log("Liste başarıyla buluta aktarıldı!");
    }
});
