const API_KEY = '524756b556ee1e458e6ab2b42edfff6d';
const BASE_URL = 'https://api.themoviedb.org/3';
const IMAGE_BASE_URL = 'https://image.tmdb.org/t/p/w500';

export async function searchMovies(query) {
    if (!query) return [];
    try {
        // Filmleri ve dizileri aramak için multi search kullanıyoruz
        const res = await fetch(`${BASE_URL}/search/multi?api_key=${API_KEY}&language=tr-TR&query=${encodeURIComponent(query)}`);
        const data = await res.json();
        // Sadece film ve dizileri filtrele (kişileri vs alma)
        return data.results.filter(item => item.media_type === 'movie' || item.media_type === 'tv');
    } catch (err) {
        console.error("TMDB Search Error:", err);
        return [];
    }
}

export function getImageUrl(path) {
    if (!path) return '';
    return `${IMAGE_BASE_URL}${path}`;
}

export async function getMovieDetails(id, mediaType = 'movie') {
    try {
        const type = mediaType === 'tv' ? 'tv' : 'movie';
        const res = await fetch(`${BASE_URL}/${type}/${id}?api_key=${API_KEY}&language=tr-TR&append_to_response=credits,videos&include_video_language=tr,en`);
        if(!res.ok) {
            // Eğer hala bulunamazsa (veya eski verilerde media_type yoksa) diğerine fallback yap
            const fallbackType = type === 'movie' ? 'tv' : 'movie';
            const fallbackRes = await fetch(`${BASE_URL}/${fallbackType}/${id}?api_key=${API_KEY}&language=tr-TR&append_to_response=credits,videos&include_video_language=tr,en`);
            if (fallbackRes.ok) return await fallbackRes.json();
            return null;
        }
        return await res.json();
    } catch (err) {
        console.error("TMDB Detay Error:", err);
        return null;
    }
}
