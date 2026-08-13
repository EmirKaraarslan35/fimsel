import { movies } from './movies.js';
import { getImageUrl } from './tmdb.js';

let canvas, ctx;
let currentRotation = 0;
let isSpinning = false;
let unwatchedMovies = [];
let customCandidates = []; // Seçilen özel adayların ID'leri
let currentMode = 'all'; // 'all' veya 'custom'
let animationFrame;

// Confetti System
let confettiCtx;
let confettis = [];

export function initWheel() {
    canvas = document.getElementById('wheel-canvas');
    if(!canvas) return;
    ctx = canvas.getContext('2d');
    
    const confettiCanvas = document.getElementById('confetti-canvas');
    if(confettiCanvas) {
        confettiCanvas.width = window.innerWidth;
        confettiCanvas.height = window.innerHeight;
        confettiCtx = confettiCanvas.getContext('2d');
        
        window.addEventListener('resize', () => {
            confettiCanvas.width = window.innerWidth;
            confettiCanvas.height = window.innerHeight;
        });
    }

    document.getElementById('spin-btn').addEventListener('click', spinWheel);
    document.getElementById('close-result-btn').addEventListener('click', closeResult);
    
    // Mod Butonları
    const btnAll = document.getElementById('mode-all-btn');
    const btnCustom = document.getElementById('mode-custom-btn');
    const customPanel = document.getElementById('custom-candidates-panel');

    btnAll.addEventListener('click', () => {
        currentMode = 'all';
        btnAll.classList.add('btn-primary', 'active');
        btnAll.style.background = '';
        btnCustom.classList.remove('btn-primary', 'active');
        btnCustom.style.background = 'rgba(255,255,255,0.1)';
        customPanel.style.display = 'none';
        updateWheelData();
    });

    btnCustom.addEventListener('click', () => {
        currentMode = 'custom';
        btnCustom.classList.add('btn-primary', 'active');
        btnCustom.style.background = '';
        btnAll.classList.remove('btn-primary', 'active');
        btnAll.style.background = 'rgba(255,255,255,0.1)';
        customPanel.style.display = 'block';
        updateWheelData();
    });
    
    updateWheelData();
}

export function updateWheelData() {
    const allUnwatched = movies.filter(m => m.status === 'unwatched');
    
    if (currentMode === 'all') {
        unwatchedMovies = allUnwatched;
    } else {
        // Özel adayları filtrele
        unwatchedMovies = allUnwatched.filter(m => customCandidates.includes(m.id));
        renderCandidatesList(allUnwatched);
    }
    
    drawWheel(currentRotation);
}

function renderCandidatesList(allUnwatched) {
    const listDiv = document.getElementById('candidates-list');
    if(!listDiv) return;
    
    listDiv.innerHTML = '';
    if(allUnwatched.length === 0) {
        listDiv.innerHTML = '<div style="color:var(--color-text-muted); text-align:center;">İzlenmemiş film bulunamadı.</div>';
        return;
    }
    
    allUnwatched.forEach(movie => {
        const item = document.createElement('label');
        item.style.display = 'flex';
        item.style.alignItems = 'center';
        item.style.gap = '10px';
        item.style.padding = '8px';
        item.style.background = 'rgba(255,255,255,0.05)';
        item.style.borderRadius = '6px';
        item.style.cursor = 'pointer';
        
        const isChecked = customCandidates.includes(movie.id);
        
        item.innerHTML = `
            <input type="checkbox" value="${movie.id}" ${isChecked ? 'checked' : ''} style="width: 18px; height: 18px; accent-color: var(--color-primary);">
            <span>${movie.title}</span>
        `;
        
        const checkbox = item.querySelector('input');
        checkbox.addEventListener('change', (e) => {
            if(e.target.checked) {
                if(!customCandidates.includes(movie.id)) customCandidates.push(movie.id);
            } else {
                customCandidates = customCandidates.filter(id => id !== movie.id);
            }
            // Çarkı hemen güncelle
            unwatchedMovies = movies.filter(m => m.status === 'unwatched' && customCandidates.includes(m.id));
            drawWheel(currentRotation);
        });
        
        listDiv.appendChild(item);
    });
}

const colors = [
    '#E50914', '#222222', '#333333', '#111111', 
    '#D32F2F', '#424242', '#C62828', '#616161'
];

function drawWheel(rotation) {
    if(!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    const cx = w/2;
    const cy = h/2;
    const r = w/2 - 15;
    
    ctx.clearRect(0,0,w,h);
    
    if (unwatchedMovies.length === 0) {
        ctx.fillStyle = '#111';
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = '20px Inter';
        ctx.textAlign = 'center';
        ctx.fillText('İzlenmemiş Film Yok', cx, cy);
        return;
    }

    const sliceAngle = (Math.PI * 2) / unwatchedMovies.length;
    
    for (let i = 0; i < unwatchedMovies.length; i++) {
        const startAngle = rotation + i * sliceAngle;
        const endAngle = startAngle + sliceAngle;
        
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, r, startAngle, endAngle);
        ctx.closePath();
        
        ctx.fillStyle = colors[i % colors.length];
        ctx.fill();
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 3;
        ctx.stroke();
        
        // Text
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(startAngle + sliceAngle / 2);
        ctx.textAlign = "right";
        ctx.fillStyle = "#fff";
        ctx.font = "bold 20px Inter";
        ctx.shadowColor = "rgba(0,0,0,1)";
        ctx.shadowBlur = 4;
        
        let text = unwatchedMovies[i].title;
        if(text.length > 24) text = text.substring(0, 22) + '...';
        
        ctx.fillText(text, r - 35, 7);
        ctx.restore();
    }
}

function spinWheel() {
    if (isSpinning || unwatchedMovies.length === 0) return;
    isSpinning = true;
    
    const spinDuration = 5000; // 5 saniye
    const targetSpins = 5 + Math.random() * 5; // 5-10 tam tur
    const totalRotation = targetSpins * Math.PI * 2;
    
    const startRotation = currentRotation;
    const startTime = performance.now();

    function easeOutQuart(x) {
        return 1 - Math.pow(1 - x, 4);
    }

    function animate(time) {
        let elapsed = time - startTime;
        if (elapsed > spinDuration) elapsed = spinDuration;
        
        const progress = elapsed / spinDuration;
        const ease = easeOutQuart(progress);
        
        currentRotation = startRotation + (totalRotation * ease);
        drawWheel(currentRotation);
        
        if (elapsed < spinDuration) {
            animationFrame = requestAnimationFrame(animate);
        } else {
            isSpinning = false;
            determineWinner();
        }
    }
    
    requestAnimationFrame(animate);
}

function determineWinner() {
    const sliceAngle = (Math.PI * 2) / unwatchedMovies.length;
    const normRotation = currentRotation % (Math.PI * 2);
    
    // Tepe açısı
    const pointerAngle = (Math.PI * 1.5);
    
    let winningIndex = -1;
    for (let i = 0; i < unwatchedMovies.length; i++) {
        let startAngle = (normRotation + i * sliceAngle) % (Math.PI * 2);
        let endAngle = (startAngle + sliceAngle) % (Math.PI * 2);
        
        if (startAngle > endAngle) {
            if (pointerAngle >= startAngle || pointerAngle <= endAngle) winningIndex = i;
        } else {
            if (pointerAngle >= startAngle && pointerAngle <= endAngle) winningIndex = i;
        }
    }
    
    if (winningIndex === -1) winningIndex = 0; 
    
    const winner = unwatchedMovies[winningIndex];
    showResult(winner);
}

function showResult(movie) {
    const resDiv = document.getElementById('wheel-result');
    const backdrop = document.getElementById('wheel-backdrop');
    const posterUrl = movie.poster ? getImageUrl(movie.poster) : 'https://via.placeholder.com/300x450/333/fff?text=Yok';
    
    resDiv.querySelector('img').src = posterUrl;
    resDiv.querySelector('h3').textContent = movie.title;
    
    backdrop.classList.add('show');
    resDiv.classList.add('show');
    startConfetti();
}

function closeResult() {
    const resDiv = document.getElementById('wheel-result');
    const backdrop = document.getElementById('wheel-backdrop');
    
    resDiv.classList.remove('show');
    backdrop.classList.remove('show');
    
    confettis = [];
    if(confettiCtx) confettiCtx.clearRect(0,0, window.innerWidth, window.innerHeight);
}

function startConfetti() {
    if(!confettiCtx) return;
    confettis = [];
    const colors = ['#E50914', '#fff', '#ffd700', '#ff007f', '#00ff00', '#00e5ff'];
    
    for(let i=0; i<150; i++) {
        confettis.push({
            x: Math.random() * window.innerWidth,
            y: Math.random() * -window.innerHeight,
            size: Math.random() * 10 + 5,
            speedY: Math.random() * 4 + 2,
            speedX: Math.random() * 4 - 2,
            color: colors[Math.floor(Math.random() * colors.length)],
            rotation: Math.random() * 360,
            rotationSpeed: Math.random() * 10 - 5
        });
    }
    
    function drawConfetti() {
        if(confettis.length === 0) return;
        confettiCtx.clearRect(0,0, window.innerWidth, window.innerHeight);
        
        let active = false;
        for(let i=0; i<confettis.length; i++) {
            let p = confettis[i];
            p.y += p.speedY;
            p.x += p.speedX;
            p.rotation += p.rotationSpeed;
            
            if(p.y < window.innerHeight) active = true;
            
            confettiCtx.save();
            confettiCtx.translate(p.x, p.y);
            confettiCtx.rotate(p.rotation * Math.PI / 180);
            confettiCtx.fillStyle = p.color;
            confettiCtx.fillRect(-p.size/2, -p.size/2, p.size, p.size);
            confettiCtx.restore();
        }
        
        if(active) requestAnimationFrame(drawConfetti);
        else confettiCtx.clearRect(0,0, window.innerWidth, window.innerHeight);
    }
    drawConfetti();
}
