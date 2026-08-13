// auth.js
// Basit kimlik doğrulama ve profil seçimi mantığı

export function init() {
    const profileCards = document.querySelectorAll('.profile-card');

    // Önceden giriş yapılmış mı kontrol et
    const activeProfile = sessionStorage.getItem('fimsel_profile');
    if (activeProfile) {
        showMainScreen(activeProfile);
        return;
    }

    // Profil seçimi
    profileCards.forEach(card => {
        card.addEventListener('click', () => {
            const profileId = card.getAttribute('data-profile');
            const profileName = card.querySelector('span').textContent;
            const profileAvatar = card.querySelector('.avatar').textContent;
            
            // SessionStorage'a kaydet
            sessionStorage.setItem('fimsel_profile', profileId);
            sessionStorage.setItem('fimsel_name', profileName);
            sessionStorage.setItem('fimsel_avatar', profileAvatar);
            
            showMainScreen(profileId, profileName, profileAvatar);
        });
    });

    // Çıkış Yap
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            sessionStorage.removeItem('fimsel_profile');
            sessionStorage.removeItem('fimsel_name');
            sessionStorage.removeItem('fimsel_avatar');
            window.location.reload();
        });
    }
}

function showMainScreen(profileId, name, avatar) {
    // SessionStorage'dan al eğer parametre gelmediyse (sayfa yenilemesi)
    const pName = name || sessionStorage.getItem('fimsel_name') || 'Kullanıcı';
    const pAvatar = avatar || sessionStorage.getItem('fimsel_avatar') || '👤';

    // UI'ı güncelle
    document.querySelector('.active-profile-name').textContent = pName;
    document.querySelector('.active-avatar').textContent = pAvatar;

    // Ekran geçişi
    document.getElementById('login-section').classList.remove('active');
    document.getElementById('main-section').classList.add('active');
}
