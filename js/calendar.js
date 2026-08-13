// js/calendar.js
import { movies, updateMovie, deleteMovie } from './movies.js';
import { sendPushNotification } from './onesignal.js';

let currentDate = new Date(); 

export function initCalendar() {
    renderCalendar();
    
    // Header Butonları
    const prevBtn = document.getElementById('prev-month-btn');
    const nextBtn = document.getElementById('next-month-btn');
    
    if(prevBtn) {
        prevBtn.onclick = () => {
            currentDate.setMonth(currentDate.getMonth() - 1);
            renderCalendar();
        };
    }
    
    if(nextBtn) {
        nextBtn.onclick = () => {
            currentDate.setMonth(currentDate.getMonth() + 1);
            renderCalendar();
        };
    }

    // Modal Eventleri
    const modal = document.getElementById('event-modal');
    const closeBtn = document.getElementById('event-modal-close');
    const saveBtn = document.getElementById('btn-save-event');

    if(closeBtn) {
        closeBtn.onclick = () => modal.style.display = 'none';
    }

    if(saveBtn) {
        saveBtn.onclick = () => {
            const dateStr = document.getElementById('event-date-hidden').value;
            const timeStr = document.getElementById('event-time-select').value;
            const movieId = document.getElementById('event-movie-select').value;

            // FİLM SEÇMEDEN (SADECE SAAT İLE) RANDEVU OLUŞTURMA
            if(!movieId) {
                if(!timeStr) {
                    alert("Lütfen bir saat veya film seçiniz!");
                    return;
                }
                const customId = "custom_event_" + Date.now();
                updateMovie(customId, {
                    id: customId,
                    title: "Sürpriz Film Gecesi 🍿",
                    status: "custom-event",
                    plannedDate: dateStr,
                    plannedTime: timeStr,
                    addedBy: sessionStorage.getItem('fimsel_profile') || 'partner1'
                });
                
                if(window.showToast) {
                    const notifyPlanEl = document.getElementById('setting-notify-plan');
                    if(!notifyPlanEl || notifyPlanEl.checked) window.showToast('📅 Sürpriz film gecesi planlandı!');
                }
                
                const activeProfile = sessionStorage.getItem('fimsel_profile') === 'partner1' ? 'Emir' : 'Özi';
                sendPushNotification(`📅 ${activeProfile}, Sürpriz Film Gecesi planladı: ${timeStr}`);
            } else {
                // Seçilen Filme tarihi ve saati kaydet
                const updates = { plannedDate: dateStr };
                if(timeStr) updates.plannedTime = timeStr;
                updateMovie(movieId, updates);
                
                const selectEl = document.getElementById('event-movie-select');
                const mTitle = selectEl.options[selectEl.selectedIndex].text;
                if(window.showToast) {
                    const notifyPlanEl = document.getElementById('setting-notify-plan');
                    if(!notifyPlanEl || notifyPlanEl.checked) window.showToast(`📅 "${mTitle}" takvime eklendi!`);
                }
                
                const activeProfile = sessionStorage.getItem('fimsel_profile') === 'partner1' ? 'Emir' : 'Özi';
                sendPushNotification(`📅 ${activeProfile}, ${mTitle} için plan yaptı: ${timeStr}`);
            }
            
            modal.style.display = 'none';
            setTimeout(() => renderCalendar(), 300);
        };
    }
}

export function renderCalendar() {
    const grid = document.getElementById('calendar-grid');
    const label = document.getElementById('current-month-label');
    if(!grid || !label) return;

    grid.innerHTML = '';
    
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth(); 
    
    const monthNames = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
    label.innerText = `${monthNames[month]} ${year}`;

    let firstDay = new Date(year, month, 1).getDay();
    let emptyDays = firstDay === 0 ? 6 : firstDay - 1; 

    const daysInMonth = new Date(year, month + 1, 0).getDate();

    for(let i=0; i < emptyDays; i++) {
        const cell = document.createElement('div');
        cell.className = 'calendar-cell empty';
        grid.appendChild(cell);
    }

    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

    for(let i=1; i <= daysInMonth; i++) {
        const dateStr = `${year}-${String(month+1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
        
        const cell = document.createElement('div');
        cell.className = 'calendar-cell';
        if (dateStr === todayStr) cell.classList.add('today');

        cell.innerHTML = `<div class="date-number">${i}</div>`;

        // Bu güne planlı filmler var mı?
        const plannedMovies = movies.filter(m => m.plannedDate === dateStr);
        plannedMovies.forEach(m => {
            const ev = document.createElement('div');
            ev.className = 'planned-event';
            const addedBy = m.addedBy || 'partner1';
            const avatarEmoji = addedBy === 'partner1' ? '👨🏻' : '👩🏻';
            
            const timeInfo = m.plannedTime ? `<div class="planned-event-time">${m.plannedTime}</div>` : '';
            ev.innerHTML = `
                <div class="planned-event-details">
                    <div class="planned-event-title">🎬 ${m.title}</div>
                    ${timeInfo}
                </div>
                <div class="planned-event-actions">
                    <div class="event-avatar" title="${addedBy === 'partner1' ? 'Emir' : 'Partner'}">${avatarEmoji}</div>
                    <button class="btn-del-plan" data-id="${m.id}" title="Planı Sil">&times;</button>
                </div>
            `;
            
            // Planı Silme Event'i
            const delBtn = ev.querySelector('.btn-del-plan');
            
            delBtn.addEventListener('click', (e) => {
                e.stopPropagation(); // Modalı açmasını engelle
                if(confirm('Bu planı iptal etmek istediğinize emin misiniz?')) {
                    if(m.status === 'custom-event') {
                        deleteMovie(m.id); // Sadece randevu için açılmış sahte filmi kökten sil
                    } else {
                        updateMovie(m.id, { plannedDate: null, plannedTime: null }); // Gerçek filmin sadece planını sil
                    }
                    setTimeout(() => renderCalendar(), 300);
                }
            });

            cell.appendChild(ev);
        });

        // Güne tıklanınca modal açılsın
        cell.addEventListener('click', () => {
            openEventModal(dateStr, `${i} ${monthNames[month]} ${year}`);
        });

        grid.appendChild(cell);
    }
}

function openEventModal(dateStr, displayDate) {
    const modal = document.getElementById('event-modal');
    document.getElementById('event-modal-title').innerText = `${displayDate}`;
    document.getElementById('event-date-hidden').value = dateStr;
    document.getElementById('event-time-select').value = '';

    const select = document.getElementById('event-movie-select');
    select.innerHTML = '<option value="">-- Sadece Saat Belirle (Filmsiz) --</option>';

    // Sadece henüz izlenmemiş olanları filtrele (custom-event hariç)
    const unwatched = movies.filter(m => m.status === 'unwatched');
    if(unwatched.length > 0) {
        unwatched.forEach(m => {
            const opt = document.createElement('option');
            opt.value = m.id;
            opt.innerText = m.title;
            select.appendChild(opt);
        });
    }

    // Mevcut Planları Listele (Mobil ve Masaüstü için net görünüm)
    const existingContainer = document.getElementById('existing-events-container');
    const existingList = document.getElementById('existing-events-list');
    existingList.innerHTML = '';
    
    const todaysEvents = movies.filter(m => m.plannedDate === dateStr);
    
    if (todaysEvents.length > 0) {
        todaysEvents.forEach(m => {
            const addedBy = m.addedBy || 'partner1';
            const avatarEmoji = addedBy === 'partner1' ? '👨🏻' : '👩🏻';
            const timeInfo = m.plannedTime ? `<span style="color:var(--color-primary); font-weight:bold;">${m.plannedTime}</span> - ` : '';
            
            const evItem = document.createElement('div');
            evItem.style.display = 'flex';
            evItem.style.justifyContent = 'space-between';
            evItem.style.alignItems = 'center';
            evItem.style.background = 'rgba(255,255,255,0.05)';
            evItem.style.padding = '8px 12px';
            evItem.style.borderRadius = '6px';
            
            evItem.innerHTML = `
                <div style="display:flex; align-items:center; gap:8px;">
                    <span title="${addedBy === 'partner1' ? 'Emir' : 'Partner'}">${avatarEmoji}</span>
                    <span style="color:#fff; font-size:0.9rem;">${timeInfo}${m.title}</span>
                </div>
                <button class="btn-del-plan-modal" style="background:transparent; color:#ff4d4d; border:none; cursor:pointer; font-size:1.2rem;">&times;</button>
            `;
            
            // Silme butonu mantığı
            const delBtn = evItem.querySelector('.btn-del-plan-modal');
            delBtn.onclick = () => {
                if(confirm('Bu planı iptal etmek istediğinize emin misiniz?')) {
                    if(m.status === 'custom-event') {
                        deleteMovie(m.id);
                    } else {
                        updateMovie(m.id, { plannedDate: null, plannedTime: null });
                    }
                    modal.style.display = 'none';
                    setTimeout(() => renderCalendar(), 300);
                }
            };
            
            existingList.appendChild(evItem);
        });
        existingContainer.style.display = 'block';
    } else {
        existingContainer.style.display = 'none';
    }

    modal.style.display = 'flex';
}
