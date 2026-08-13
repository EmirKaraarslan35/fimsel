// stats.js
import { movies } from './movies.js';

let genreChartInstance = null;
let scoreChartInstance = null;

const TMDB_GENRES = {
    28: "Aksiyon", 12: "Macera", 16: "Animasyon", 35: "Komedi", 80: "Suç", 
    99: "Belgesel", 18: "Dram", 10751: "Aile", 14: "Fantastik", 36: "Tarih", 
    27: "Korku", 10402: "Müzik", 9648: "Gizem", 10749: "Romantik", 
    878: "Bilim Kurgu", 10770: "TV Filmi", 53: "Gerilim", 10752: "Savaş", 37: "Vahşi Batı"
};

export function renderStats() {
    if (!movies || movies.length === 0) return;

    // 1. Tür Dağılımı Verilerini Hazırla
    const genreCounts = {};
    movies.forEach(m => {
        if (m.genres && Array.isArray(m.genres)) {
            m.genres.forEach(g => {
                const genreName = TMDB_GENRES[g] || "Diğer";
                genreCounts[genreName] = (genreCounts[genreName] || 0) + 1;
            });
        }
    });

    const genreLabels = Object.keys(genreCounts);
    const genreData = Object.values(genreCounts);

    // 2. Ortalama Puan Verilerini Hazırla
    let partner1Total = 0, partner1Count = 0;
    let partner2Total = 0, partner2Count = 0;

    movies.forEach(m => {
        if (m.ratings) {
            if (m.ratings.partner1) {
                partner1Total += m.ratings.partner1;
                partner1Count++;
            }
            if (m.ratings.partner2) {
                partner2Total += m.ratings.partner2;
                partner2Count++;
            }
        }
    });

    const p1Avg = partner1Count > 0 ? (partner1Total / partner1Count).toFixed(1) : 0;
    const p2Avg = partner2Count > 0 ? (partner2Total / partner2Count).toFixed(1) : 0;

    // Grafikleri Çiz
    drawGenreChart(genreLabels, genreData);
    drawScoreChart([p1Avg, p2Avg]);
}

function drawGenreChart(labels, data) {
    const ctx = document.getElementById('genreChart').getContext('2d');
    
    if (genreChartInstance) {
        genreChartInstance.destroy();
    }

    Chart.defaults.color = '#a1a1aa';
    Chart.defaults.font.family = 'Inter';

    genreChartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: [
                    '#e11d48', '#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#06b6d4', '#ec4899'
                ],
                borderWidth: 0,
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'bottom',
                }
            }
        }
    });
}

function drawScoreChart(data) {
    const ctx = document.getElementById('scoreChart').getContext('2d');
    
    if (scoreChartInstance) {
        scoreChartInstance.destroy();
    }

    scoreChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Emir', 'Partner'],
            datasets: [{
                label: 'Ortalama Verilen Puan',
                data: data,
                backgroundColor: ['#3b82f6', '#ec4899'],
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true,
                    max: 5
                }
            }
        }
    });
}
