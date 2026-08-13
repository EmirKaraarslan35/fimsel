import { getImageUrl, getMovieDetails } from './tmdb.js';
import * as Movies from './movies.js';

export function renderMovies(movieList) {
    const grid = document.getElementById('movie-grid');
    grid.innerHTML = ''; 
    
    if (movieList.length === 0) {
        grid.innerHTML = '<div class="empty-state">Henüz film eklenmedi. Arama yaparak yeni filmler ekleyebilirsiniz!</div>';
        return;
    }

    movieList.forEach(movie => {
        const posterUrl = movie.poster ? getImageUrl(movie.poster) : 'https://via.placeholder.com/500x750/333/fff?text=Afiş+Yok';
        const year = movie.release_date ? movie.release_date.split('-')[0] : 'Bilinmiyor';
        
        let statusBadge = '';
        if (movie.status === 'unwatched') statusBadge = '<div class="status-badge unwatched">İzlenmedi</div>';
        else if (movie.status === 'watched') statusBadge = '<div class="status-badge watched">İzlendi</div>';
        else if (movie.status === 're-watch') statusBadge = '<div class="status-badge re-watch">Tekrar İzle</div>';

        // Likes kontrolü (Eğer partnerlerden biri beğendiyse kırmızı kalp göster)
        const hasLike = movie.likes && (movie.likes.partner1 || movie.likes.partner2);
        const heartIcon = hasLike ? '❤️' : '🤍';

        // Kimin eklediği rozeti
        const addedByEmoji = (movie.addedBy === 'partner2') ? '👩🏻' : '👨🏻';

        const card = document.createElement('div');
        card.className = 'movie-card glass-panel';
        card.innerHTML = `
            <div class="added-by-badge" title="${movie.addedBy === 'partner2' ? 'Özi ekledi' : 'Emir ekledi'}">${addedByEmoji}</div>
            <div class="movie-poster">
                <img src="${posterUrl}" alt="${movie.title}">
                ${statusBadge}
            </div>
            <div class="movie-info">
                <h3>${movie.title}</h3>
                <p class="text-muted" style="font-size: 0.85rem;">${year}</p>
                <div class="card-actions">
                    <button class="btn-like" data-id="${movie.id}">${heartIcon}</button>
                    <span class="rating" style="font-size:0.85rem">⭐⭐⭐⭐⭐</span>
                </div>
            </div>
        `;
        
        card.addEventListener('click', async (e) => {
            // Eğer kalp butonuna basıldıysa sadece kalbi güncelle
            if(e.target.classList.contains('btn-like')) {
                const activeProfile = sessionStorage.getItem('fimsel_profile') || 'partner1';
                // Beğeni durumunu tersine çevir
                const currentLikes = movie.likes || { partner1: false, partner2: false };
                currentLikes[activeProfile] = !currentLikes[activeProfile];
                Movies.updateMovie(movie.id, { likes: currentLikes });
                
                e.target.textContent = (currentLikes.partner1 || currentLikes.partner2) ? '❤️' : '🤍';
                e.target.style.transform = 'scale(1.3)';
                setTimeout(() => e.target.style.transform = 'scale(1)', 200);
                return;
            }
            
            // Filme tıklandı, Detay Modalını Aç
            grid.classList.add('modal-open');
            card.classList.add('selected-card');
            
            await openModal(movie, card);
        });

        grid.appendChild(card);
    });
}

export async function openPreviewModal(tmdbMovie) {
    const modal = document.getElementById('movie-modal');
    const modalBody = document.getElementById('modal-body');
    const closeBtn = document.getElementById('modal-close');
    
    // Yükleniyor...
    modalBody.innerHTML = '<div style="width:100%; text-align:center; padding: 50px;">Yükleniyor...</div>';
    modal.style.display = 'flex';
    
    // TMDB'den detayları çek
    const details = await getMovieDetails(tmdbMovie.id, tmdbMovie.media_type);
    if(!details) {
        modalBody.innerHTML = '<div class="error-msg">Detaylar alınamadı!</div>';
        return;
    }

    const posterUrl = details.poster_path ? getImageUrl(details.poster_path) : 'https://via.placeholder.com/500x750/333/fff?text=Afiş+Yok';
    const runtimeStr = details.runtime ? `${details.runtime} dk` : (details.episode_run_time ? `${details.episode_run_time[0]} dk / bölüm` : 'Süre bilinmiyor');
    const genres = details.genres ? details.genres.map(g => g.name).join(', ') : 'Tür bilinmiyor';
    const overview = details.overview || 'Bu film için henüz bir özet bulunmuyor.';
    
    let director = 'Bilinmiyor';
    let cast = '';
    if(details.credits) {
        const dirObj = details.credits.crew.find(c => c.job === 'Director');
        if(dirObj) director = dirObj.name;
        cast = details.credits.cast.slice(0, 4).map(c => c.name).join(', ');
    }

    let trailerHtml = '';
    if (details.videos && details.videos.results && details.videos.results.length > 0) {
        let trailer = details.videos.results.find(v => v.type === 'Trailer' && v.site === 'YouTube');
        if (!trailer) trailer = details.videos.results.find(v => v.site === 'YouTube');
        if (trailer) {
            trailerHtml = `<div style="margin-top: 15px;">
                <a href="https://www.youtube.com/watch?v=${trailer.key}" target="_blank" class="btn btn-primary" style="display:inline-block; margin-bottom:10px; background:#e50914; border-color:#e50914;">▶ Fragmanı İzle</a>
            </div>`;
        }
    }

    modalBody.innerHTML = `
        <div class="modal-poster">
            <img src="${posterUrl}" alt="Afiş">
        </div>
        <div class="modal-info">
            <h2 class="modal-title">${details.title || details.name}</h2>
            <div class="modal-meta">
                <span>📅 ${(details.release_date || details.first_air_date || '').split('-')[0]}</span> &nbsp;|&nbsp; 
                <span>⏱️ ${runtimeStr}</span> &nbsp;|&nbsp; 
                <span>🎬 ${genres}</span>
            </div>
            <p class="modal-meta" style="margin-top: 10px;"><strong>Yönetmen:</strong> ${director}</p>
            <p class="modal-meta"><strong>Oyuncular:</strong> ${cast}</p>
            
            <div class="modal-overview">
                ${overview}
            </div>

            ${trailerHtml}

            <div style="margin-top: 20px; display: flex; gap: 15px; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 20px;">
                <button class="btn btn-primary" id="btn-add-unwatched">Panoya Ekle (İzlenmedi)</button>
                <button class="btn" id="btn-add-watched" style="background: rgba(255,255,255,0.1);">İzlendi Olarak Ekle</button>
            </div>
        </div>
    `;

    document.getElementById('btn-add-unwatched').addEventListener('click', () => {
        Movies.addMovie(tmdbMovie, 'unwatched');
        closeModal();
    });

    document.getElementById('btn-add-watched').addEventListener('click', () => {
        Movies.addMovie(tmdbMovie, 'watched');
        closeModal();
    });

    const closeModal = () => {
        modal.style.display = 'none';
        closeBtn.removeEventListener('click', closeModal);
    };
    
    closeBtn.addEventListener('click', closeModal);
    modal.onclick = (e) => { if(e.target === modal) closeModal(); }
}

// Modal Yönetimi
async function openModal(movie, cardElement) {
    const modal = document.getElementById('movie-modal');
    const modalBody = document.getElementById('modal-body');
    const closeBtn = document.getElementById('modal-close');
    
    // Yükleniyor...
    modalBody.innerHTML = '<div style="width:100%; text-align:center; padding: 50px;">Yükleniyor...</div>';
    modal.style.display = 'flex';
    
    // TMDB'den detayları çek
    const details = await getMovieDetails(movie.id, movie.media_type);
    if(!details) {
        modalBody.innerHTML = '<div class="error-msg">Detaylar alınamadı!</div>';
        return;
    }

    const posterUrl = details.poster_path ? getImageUrl(details.poster_path) : 'https://via.placeholder.com/500x750/333/fff?text=Afiş+Yok';
    const runtimeStr = details.runtime ? `${details.runtime} dk` : (details.episode_run_time ? `${details.episode_run_time[0]} dk / bölüm` : 'Süre bilinmiyor');
    const genres = details.genres ? details.genres.map(g => g.name).join(', ') : 'Tür bilinmiyor';
    const overview = details.overview || 'Bu film için henüz bir özet bulunmuyor.';
    
    let director = 'Bilinmiyor';
    let cast = '';
    if(details.credits) {
        const dirObj = details.credits.crew.find(c => c.job === 'Director');
        if(dirObj) director = dirObj.name;
        cast = details.credits.cast.slice(0, 4).map(c => c.name).join(', ');
    }

    let trailerHtml = '';
    if (details.videos && details.videos.results && details.videos.results.length > 0) {
        let trailer = details.videos.results.find(v => v.type === 'Trailer' && v.site === 'YouTube');
        if (!trailer) trailer = details.videos.results.find(v => v.site === 'YouTube');
        if (trailer) {
            trailerHtml = `<div class="trailer-container" style="margin-top: 20px; border-radius: 8px; overflow: hidden; position: relative; padding-bottom: 56.25%; height: 0;">
                <iframe src="https://www.youtube.com/embed/${trailer.key}" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen style="position: absolute; top: 0; left: 0; width: 100%; height: 100%;"></iframe>
            </div>`;
        }
    }

    // Modal İçeriğini Oluştur
    modalBody.innerHTML = `
        <div class="modal-poster">
            <img src="${posterUrl}" alt="Afiş">
        </div>
        <div class="modal-info">
            <h2 class="modal-title">${details.title || details.name}</h2>
            <div class="modal-meta">
                <span>📅 ${(details.release_date || details.first_air_date || '').split('-')[0]}</span> &nbsp;|&nbsp; 
                <span>⏱️ ${runtimeStr}</span> &nbsp;|&nbsp; 
                <span>🎬 ${genres}</span>
            </div>
            <p class="modal-meta" style="margin-top: 10px;"><strong>Yönetmen:</strong> ${director}</p>
            <p class="modal-meta"><strong>Oyuncular:</strong> ${cast}</p>
            
            <div class="modal-overview">
                ${overview}
            </div>

            ${trailerHtml}

            <!-- Durum Seçici ve Planlama -->
            <div style="margin-top: 20px; display: flex; gap: 15px; flex-wrap: wrap; align-items: flex-end;">
                <div>
                    <label style="color:var(--color-text-muted); font-size: 0.9rem;">Film Durumu:</label><br>
                    <select id="modal-status-select" style="padding: 8px; background: rgba(0,0,0,0.5); color: #fff; border: 1px solid var(--color-border); border-radius: 4px; margin-top: 5px;">
                        <option value="unwatched" ${movie.status === 'unwatched' ? 'selected' : ''}>İzlenmedi</option>
                        <option value="watched" ${movie.status === 'watched' ? 'selected' : ''}>İzlendi</option>
                        <option value="re-watch" ${movie.status === 're-watch' ? 'selected' : ''}>Tekrar İzle</option>
                    </select>
                </div>
                <div>
                    <label style="color:var(--color-text-muted); font-size: 0.9rem;">Ne Zaman İzliyoruz?:</label><br>
                    <input type="date" id="modal-date-select" value="${movie.plannedDate || ''}" style="padding: 6px; background: rgba(0,0,0,0.5); color: #fff; border: 1px solid var(--color-border); border-radius: 4px; margin-top: 5px; font-family: var(--font-main);">
                </div>
                <button id="modal-delete-btn" class="btn" style="background: rgba(255,75,43,0.2); color: #ff4b2b; border: 1px solid #ff4b2b; padding: 8px 15px; margin-left: auto;">Sil</button>
            </div>

            <!-- Çiftlere Özel Puanlama ve Yorum (Faz 2 & 3) -->
            <div class="couple-actions">
                ${renderPartnerAction(movie, 'partner1', '👨🏻 Emir')}
                ${renderPartnerAction(movie, 'partner2', '👩🏻 Özi')}
            </div>
        </div>
    `;

    // Event Listener'ları bağla (Puan, Beğeni, Not)
    bindCoupleActions(movie);
    
    // Durum değiştirme event'i
    document.getElementById('modal-status-select').addEventListener('change', (e) => {
        Movies.updateMovie(movie.id, { status: e.target.value });
        refreshGrid();
    });

    // Planlama (Tarih) event'i
    const dateSelect = document.getElementById('modal-date-select');
    if(dateSelect) {
        dateSelect.addEventListener('change', (e) => {
            Movies.updateMovie(movie.id, { plannedDate: e.target.value });
        });
    }

    // Kapatma Event'i
    const closeModal = () => {
        // İframe videoyu durdurmak için modalBody içeriğini temizle
        modalBody.innerHTML = '';
        modal.style.display = 'none';
        document.getElementById('movie-grid').classList.remove('modal-open');
        cardElement.classList.remove('selected-card');
        closeBtn.removeEventListener('click', closeModal);
    };
    
    // Silme event'i
    document.getElementById('modal-delete-btn').addEventListener('click', () => {
        if(confirm("Bu filmi silmek istediğine emin misin?")) {
            Movies.deleteMovie(movie.id);
            closeModal();
            refreshGrid();
        }
    });
    
    closeBtn.addEventListener('click', closeModal);
    modal.onclick = (e) => { if(e.target === modal) closeModal(); }
}

function renderPartnerAction(movie, profileId, profileName) {
    const likes = movie.likes || {};
    const ratings = movie.ratings || {};
    const notes = movie.notes || {};
    
    const isLiked = likes[profileId];
    const rating = ratings[profileId] || 0;
    const note = notes[profileId] || '';

    // Yıldızları oluştur
    let starsHtml = '';
    for(let i=1; i<=5; i++) {
        starsHtml += `<span data-val="${i}" class="${i <= rating ? 'active' : ''}">★</span>`;
    }

    return `
        <div class="partner-action" data-profile="${profileId}">
            <div class="avatar-small">${profileId === 'partner1' ? '👨🏻' : '👩🏻'}</div>
            <div class="partner-name">${profileName}</div>
            
            <button class="like-btn-big ${isLiked ? 'liked' : ''}" data-action="like">
                ${isLiked ? '❤️' : '🤍'}
            </button>
            
            <div class="star-rating" data-action="rate">
                ${starsHtml}
            </div>
            
            <textarea class="note-input" placeholder="Notunuz / Yorumunuz..." rows="2">${note}</textarea>
        </div>
    `;
}

function bindCoupleActions(movie) {
    const actions = document.querySelectorAll('.partner-action');
    
    actions.forEach(panel => {
        const profileId = panel.getAttribute('data-profile');
        
        // Beğeni Butonu
        const likeBtn = panel.querySelector('.like-btn-big');
        likeBtn.addEventListener('click', () => {
            const currentLikes = movie.likes || { partner1: false, partner2: false };
            currentLikes[profileId] = !currentLikes[profileId];
            Movies.updateMovie(movie.id, { likes: currentLikes });
            
            // UI Güncelle
            if(currentLikes[profileId]) {
                likeBtn.classList.add('liked');
                likeBtn.textContent = '❤️';
            } else {
                likeBtn.classList.remove('liked');
                likeBtn.textContent = '🤍';
            }
            refreshGrid();
        });

        // Yıldız Puanlama
        const stars = panel.querySelectorAll('.star-rating span');
        stars.forEach(star => {
            star.addEventListener('click', (e) => {
                const val = parseInt(e.target.getAttribute('data-val'));
                const currentRatings = movie.ratings || { partner1: 0, partner2: 0 };
                currentRatings[profileId] = val;
                Movies.updateMovie(movie.id, { ratings: currentRatings });
                
                // UI Yıldızları Güncelle
                stars.forEach(s => {
                    if(parseInt(s.getAttribute('data-val')) <= val) s.classList.add('active');
                    else s.classList.remove('active');
                });
                
                // 5 Yıldız Bildirimi
                if(val === 5 && window.showToast) {
                    const notifyActionEl = document.getElementById('setting-notify-action');
                    if(!notifyActionEl || notifyActionEl.checked) {
                        const profileName = profileId === 'partner1' ? 'Emir' : 'Partner';
                        window.showToast(`😍 ${profileName}, "${movie.title}" filmine 5 Yıldız verdi!`);
                    }
                }
            });
        });

        // Not alanı (Blur olunca kaydet)
        const noteInput = panel.querySelector('.note-input');
        noteInput.addEventListener('change', (e) => {
            const val = e.target.value.trim();
            const currentNotes = movie.notes || { partner1: "", partner2: "" };
            currentNotes[profileId] = val;
            Movies.updateMovie(movie.id, { notes: currentNotes });
        });
    });
}

function refreshGrid() {
    let movieList = [...Movies.movies];
    
    // Kaynak filtresi
    const activeSourceBtn = document.querySelector('.source-btn.active');
    const activeSource = activeSourceBtn ? activeSourceBtn.getAttribute('data-source') : 'all';
    if (activeSource === 'mine') {
        const currentProfile = sessionStorage.getItem('fimsel_profile') || 'partner1';
        movieList = movieList.filter(m => m.addedBy === currentProfile);
    }
    
    // Durum filtresi
    const currentFilter = document.querySelector('.filter-btn.active').getAttribute('data-filter');
    if (currentFilter !== 'all') {
        movieList = movieList.filter(m => m.status === currentFilter);
    }
    
    renderMovies(movieList);
}
