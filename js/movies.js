import { db, ref, onValue, set, update, remove, get } from './firebase-config.js';
import { sendPushNotification } from './onesignal.js';

export let movies = [];
let onMoviesChangeCallback = null;

export function initMovies(callback) {
    onMoviesChangeCallback = callback;
    const moviesRef = ref(db, 'movies');
    
    // Firebase veritabanını anlık olarak dinler
    onValue(moviesRef, (snapshot) => {
        const data = snapshot.val();
        if (data) {
            // Nesneyi diziye çevir
            movies = Object.values(data);
        } else {
            movies = [];
        }
        
        // Veri geldiğinde veya değiştiğinde UI'ı güncellemesi için callback
        if (onMoviesChangeCallback) onMoviesChangeCallback(movies);
    });
}

export function addMovie(tmdbMovie, defaultStatus = 'unwatched') {
    if (movies.find(m => m.id === tmdbMovie.id)) return false; // Zaten var

    const newMovie = {
        id: tmdbMovie.id,
        title: tmdbMovie.title || tmdbMovie.name,
        poster: tmdbMovie.poster_path,
        genres: tmdbMovie.genre_ids || [],
        media_type: tmdbMovie.media_type || 'movie',
        status: defaultStatus,
        rating: 0,
        likes: { partner1: false, partner2: false },
        ratings: { partner1: 0, partner2: 0 },
        notes: { partner1: "", partner2: "" },
        addedBy: sessionStorage.getItem('fimsel_profile') || 'partner1',
        addedDate: new Date().toISOString()
    };

    // Firebase'e kaydet (id'si ile)
    set(ref(db, 'movies/' + newMovie.id), newMovie);
    
    // Push Notification Gönder
    const activeProfile = sessionStorage.getItem('fimsel_profile') === 'partner1' ? 'Emir' : 'Özi';
    sendPushNotification(`🍿 ${activeProfile}, panoya yeni bir film ekledi: ${newMovie.title}`);
    
    if (window.showToast) {
        const notifyActionEl = document.getElementById('setting-notify-action');
        if(!notifyActionEl || notifyActionEl.checked) {
            window.showToast(`Yeni film eklendi: "${newMovie.title}"`, '🎬');
        }
    }
    
    return true;
}

export function updateMovie(id, updates) {
    // Sadece değişen alanları güncelle
    update(ref(db, 'movies/' + id), updates);
}

export function deleteMovie(id) {
    remove(ref(db, 'movies/' + id));
}

export async function hasSeeded() {
    const snap = await get(ref(db, 'system/seeded'));
    return snap.exists() && snap.val() === true;
}

export function setSeeded() {
    set(ref(db, 'system/seeded'), true);
}
