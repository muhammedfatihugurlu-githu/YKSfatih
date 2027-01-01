const firebaseConfig = {
    apiKey: "AIzaSyDWCM6kkyW1uhMVdYaYQEzfNZM6GM9tmUY",
    authDomain: "fetih-social.firebaseapp.com",
    databaseURL: "https://fetih-social-default-rtdb.firebaseio.com",
    projectId: "fetih-social",
    storageBucket: "fetih-social.firebasestorage.app",
    messagingSenderId: "318464303358",
    appId: "1:318464303358:web:bdf10137d0cd8780fa9bc2"
};

if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}
const db = firebase.database();
const auth = firebase.auth();

let currentMetric = 'soru';
let currentCalendarDate = new Date();

const CALENDAR_MIN_YEAR = 2026;
const CALENDAR_MIN_MONTH = 8; // Eylül (0-indexed: 8)

function getCalendarBounds() {
    const now = new Date();
    const minIndex = CALENDAR_MIN_YEAR * 12 + CALENDAR_MIN_MONTH;
    const maxIndex = now.getFullYear() * 12 + now.getMonth();
    return { minIndex, maxIndex };
}

function clampCalendarDateToBounds(dateObj) {
    const { minIndex, maxIndex } = getCalendarBounds();
    let idx = dateObj.getFullYear() * 12 + dateObj.getMonth();
    if (idx < minIndex) idx = minIndex;
    if (idx > maxIndex) idx = maxIndex;
    return new Date(Math.floor(idx / 12), idx % 12, 1);
}

function updateCalendarNavButtons() {
    const { minIndex, maxIndex } = getCalendarBounds();
    const currentIndex = currentCalendarDate.getFullYear() * 12 + currentCalendarDate.getMonth();

    const prevBtn = document.querySelector('#calendarView button[onclick*="changeCalendarMonth(-1)"]');
    const nextBtn = document.querySelector('#calendarView button[onclick*="changeCalendarMonth(1)"]');

    const canGoPrev = currentIndex > minIndex;
    const canGoNext = currentIndex < maxIndex;

    if (prevBtn) {
        prevBtn.disabled = !canGoPrev;
        prevBtn.style.opacity = canGoPrev ? '1' : '0.35';
        prevBtn.style.cursor = canGoPrev ? 'pointer' : 'not-allowed';
    }

    if (nextBtn) {
        nextBtn.disabled = !canGoNext;
        nextBtn.style.opacity = canGoNext ? '1' : '0.35';
        nextBtn.style.cursor = canGoNext ? 'pointer' : 'not-allowed';
    }
}

function switchTab(viewId) {
    document.querySelectorAll('.view-section').forEach(el => el.style.display = 'none');
    document.getElementById(viewId).style.display = 'block';

    document.querySelectorAll('.sidebar nav a').forEach(el => el.classList.remove('active'));

    const links = document.querySelectorAll('.sidebar nav a');
    links.forEach(link => {
        if (link.getAttribute('onclick') && link.getAttribute('onclick').includes(viewId)) {
            link.classList.add('active');
        }
    });

    if (viewId === 'graphicsView') loadChartData();
    if (viewId === 'calendarView') loadCalendarGrid();
    if (viewId === 'reportsView') loadReportsTable();
    if (viewId === 'profileView') loadProfileData();
    if (viewId === 'createView') {
        setAllowedDates();
    }
}

// 3 Çizgili Menüyü Açma / Kapatma Fonksiyonu
function toggleMoreMenu() {
    const menu = document.getElementById('moreDropdownMenu');
    if (!menu) return;
    if (menu.style.display === 'none' || menu.style.display === '') {
        menu.style.display = 'block';
    } else {
        menu.style.display = 'none';
    }
}

// Menü dışında bir yere tıklandığında menüyü kapatma
window.addEventListener('click', function(e) {
    const menu = document.getElementById('moreDropdownMenu');
    const menuBtn = document.querySelector('[onclick="toggleMoreMenu()"]');
    if (menu && menu.style.display === 'block') {
        if (menuBtn && !menu.contains(e.target) && !menuBtn.contains(e.target)) {
            menu.style.display = 'none';
        }
    }
});

// Son 30 gün ile bugün arasını izin veren, gelecek tarihleri kapatan tarih ayarı
function setAllowedDates() {
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];

    const thirtyDaysAgo = new Date(today);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const minStr = thirtyDaysAgo.toISOString().split('T')[0];

    const dateInput = document.getElementById('studyDate');
    if (dateInput) {
        dateInput.min = minStr;
        dateInput.max = todayStr;
        if (!dateInput.value) {
            dateInput.value = todayStr;
        }
    }
}

function openRegister() {
    document.getElementById('loginFormSection').style.display = 'none';
    document.getElementById('registerFormSection').style.display = 'block';
}

function openLogin() {
    document.getElementById('registerFormSection').style.display = 'none';
    document.getElementById('loginFormSection').style.display = 'block';
}

// Oturum Kontrolü ve Profil Bilgisi Yükleme
auth.onAuthStateChanged(user => {
    if (user) {
        document.getElementById('authSection').style.display = 'none';
        document.getElementById('dashboardSection').style.display = 'block';
        document.getElementById('appSidebar').style.display = 'flex';

        currentCalendarDate = clampCalendarDateToBounds(new Date());
        loadUserProfile(user);
        loadChartData();
        setAllowedDates();
    } else {
        document.getElementById('authSection').style.display = 'flex';
        document.getElementById('dashboardSection').style.display = 'none';
        document.getElementById('appSidebar').style.display = 'none';
    }
});

document.getElementById('registerForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('regName').value;
    const email = document.getElementById('regEmail').value;
    const phone = document.getElementById('regPhone').value;
    const grade = document.getElementById('regGrade').value;
    const password = document.getElementById('regPassword').value;

    auth.createUserWithEmailAndPassword(email, password)
        .then(cred => {
            cred.user.updateProfile({ displayName: name });
            return db.ref('users/' + cred.user.uid + '/profile').set({
                isim: name,
                eposta: email,
                telefon: phone,
                sinif: grade
            });
        })
        .then(() => {
            alert("Kayıt başarılı! Giriş yapabilirsiniz.");
            openLogin();
        })
        .catch(err => alert("Kayıt Hatası: " + err.message));
});

document.getElementById('loginForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;

    auth.signInWithEmailAndPassword(email, password)
        .catch(err => alert("Giriş Hatası: E-posta veya şifre hatalı!"));
});

function logoutUser() {
    auth.signOut();
}

// Bilgi Girişi ve Sınır Kontrolleri (Son 30 gün + Sadece son 2 kayıt değiştirilebilir)
document.getElementById('studyForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const user = auth.currentUser;
    if (!user) return;

    const date = document.getElementById('studyDate').value;

    const todayObj = new Date();
    todayObj.setHours(0, 0, 0, 0);

    const thirtyDaysAgoObj = new Date(todayObj);
    thirtyDaysAgoObj.setDate(thirtyDaysAgoObj.getDate() - 30);

    const selectedObj = new Date(date);
    selectedObj.setHours(0, 0, 0, 0);

    if (selectedObj < thirtyDaysAgoObj || selectedObj > todayObj) {
        alert("Sadece son 30 gün içinde kayıt girebilirsiniz. Gelecek tarihlere kayıt yapılamaz! 🛑");
        return;
    }

    db.ref(`users/${user.uid}/entries`).once('value', snapshot => {
        const entries = snapshot.val() || {};
        const sortedDates = Object.keys(entries).sort().reverse();

        if (entries[date]) {
            const isOneOfLastTwo = (sortedDates[0] === date || sortedDates[1] === date);
            if (!isOneOfLastTwo) {
                alert("Bu tarihe daha önce kayıt girilmiş ve eski bir kayıt olduğu için değiştirilemez. Sadece en son girilen son 2 kaydınızı değiştirebilirsiniz! 🛑");
                return;
            }
        }

        const questions = Number(document.getElementById('studyQuestions').value) || 0;
        const pages = Number(document.getElementById('studyPages').value) || 0;
        const hours = Number(document.getElementById('studyHours').value) || 0;
        const minutes = Number(document.getElementById('studyMinutes').value) || 0;
        const totalHours = hours + (minutes / 60);

        if (questions > 720) {
            alert("Günlük en fazla 720 soru girebilirsin! 🛑");
            return;
        }
        if (pages > 600) {
            alert("Günlük en fazla 600 sayfa kitap okuyabilirsin! 🛑");
            return;
        }
        if (totalHours > 16) {
            alert("Günlük çalışma süresi en fazla 16 saat olabilir! 🛑");
            return;
        }

        const entryData = {
            soru: questions,
            sayfa: pages,
            sure: totalHours,
            timestamp: Date.now()
        };

        db.ref(`users/${user.uid}/entries/${date}`).set(entryData)
            .then(() => {
                alert("Çalışma başarıyla kaydedildi! 🚀");
                document.getElementById('studyForm').reset();
                setAllowedDates();
                loadChartData();
            })
            .catch(err => alert("Kayıt hatası: " + err.message));
    });
});

function markAsNotStudied() {
    const dateInput = document.getElementById('studyDate').value;
    if (!dateInput) {
        alert("Lütfen bir tarih seçin.");
        return;
    }

    const todayObj = new Date();
    todayObj.setHours(0, 0, 0, 0);
    const thirtyDaysAgoObj = new Date(todayObj);
    thirtyDaysAgoObj.setDate(thirtyDaysAgoObj.getDate() - 30);
    const selectedObj = new Date(dateInput);
    selectedObj.setHours(0, 0, 0, 0);

    if (selectedObj < thirtyDaysAgoObj || selectedObj > todayObj) {
        alert("Geçersiz tarih seçimi! Sadece son 30 gün içinde işlem yapabilirsiniz. 🛑");
        return;
    }

    const user = auth.currentUser;
    if (!user) return;

    db.ref(`users/${user.uid}/entries`).once('value', snapshot => {
        const entries = snapshot.val() || {};
        const sortedDates = Object.keys(entries).sort().reverse();

        if (entries[dateInput]) {
            const isOneOfLastTwo = (sortedDates[0] === dateInput || sortedDates[1] === dateInput);
            if (!isOneOfLastTwo) {
                alert("Bu tarihe daha önce kayıt girilmiş ve eski bir kayıt olduğu için değiştirilemez. Sadece en son girilen son 2 kaydınızı değiştirebilirsiniz! 🛑");
                return;
            }
        }

        db.ref(`users/${user.uid}/entries/${dateInput}`).set({ soru: 0, sayfa: 0, sure: 0, calismadi: true })
            .then(() => {
                alert("Bugün çalışılmadı olarak işaretlendi.");
                setAllowedDates();
                loadChartData();
            });
    });
}

function setChartMetric(metric, btn) {
    currentMetric = metric;
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    loadChartData();
}

let myChart = null;
function loadChartData() {
    const user = auth.currentUser;
    if (!user) return;

    const range = document.getElementById('timeRangeSelect').value;

    db.ref('users').once('value', snapshot => {
        const allUsersData = snapshot.val() || {};
        let labels = [];
        let userValues = [];
        let avgValues = [];

        if (range === 'monthly') {
            const monthNames = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
            const now = new Date();
            const currentYear = now.getFullYear();
            const currentMonth = now.getMonth() + 1;

            const minMonthIndex = 2026 * 12 + 8; // 2026 Eylül
            const currentMonthIndex = currentYear * 12 + (currentMonth - 1);
            const windowStartIndex = Math.max(minMonthIndex, currentMonthIndex - 11);

            const candidateMonths = [];
            for (let idx = windowStartIndex; idx <= currentMonthIndex; idx++) {
                const y = Math.floor(idx / 12);
                const m = (idx % 12) + 1;
                const mStr = String(m).padStart(2, '0');
                candidateMonths.push({
                    year: y,
                    month: m,
                    prefix: `${y}-${mStr}`,
                    label: y === currentYear ? monthNames[m - 1] : `${monthNames[m - 1]} ${y}`
                });
            }

            candidateMonths.forEach(item => {
                let uVal = 0;
                let activeSum = 0;
                let activeCount = 0;

                Object.keys(allUsersData).forEach(uid => {
                    const entries = allUsersData[uid].entries || {};
                    let userMonthTotal = 0;
                    let hasEntryThisMonth = false;

                    Object.keys(entries).forEach(dateKey => {
                        if (dateKey.startsWith(item.prefix)) {
                            hasEntryThisMonth = true;
                            let val = 0;
                            if (currentMetric === 'soru') val = entries[dateKey].soru || 0;
                            else if (currentMetric === 'kitap') val = entries[dateKey].sayfa || 0;
                            else if (currentMetric === 'calisma') val = entries[dateKey].sure || 0;
                            userMonthTotal += val;
                        }
                    });

                    if (hasEntryThisMonth) {
                        activeSum += userMonthTotal;
                        activeCount++;
                        if (uid === user.uid) {
                            uVal = userMonthTotal;
                        }
                    }
                });

                if (activeCount > 0) {
                    labels.push(item.label);
                    userValues.push(currentMetric === 'calisma' ? Number(uVal.toFixed(2)) : uVal);
                    let avg = activeSum / activeCount;
                    avgValues.push(currentMetric === 'calisma' ? Number(avg.toFixed(2)) : Math.round(avg));
                }
            });

        } else if (range === 'yearly') {
            const currentYear = new Date().getFullYear();
            const minYear = 2026;
            const windowStartYear = Math.max(minYear, currentYear - 11);

            for (let year = windowStartYear; year <= currentYear; year++) {
                const yearStr = String(year);
                let uVal = 0;
                let activeSum = 0;
                let activeCount = 0;

                Object.keys(allUsersData).forEach(uid => {
                    const entries = allUsersData[uid].entries || {};
                    let userYearTotal = 0;
                    let hasEntryThisYear = false;

                    Object.keys(entries).forEach(dateKey => {
                        if (dateKey.startsWith(yearStr)) {
                            hasEntryThisYear = true;
                            let val = 0;
                            if (currentMetric === 'soru') val = entries[dateKey].soru || 0;
                            else if (currentMetric === 'kitap') val = entries[dateKey].sayfa || 0;
                            else if (currentMetric === 'calisma') val = entries[dateKey].sure || 0;
                            userYearTotal += val;
                        }
                    });

                    if (hasEntryThisYear) {
                        activeSum += userYearTotal;
                        activeCount++;
                        if (uid === user.uid) {
                            uVal = userYearTotal;
                        }
                    }
                });

                if (activeCount > 0) {
                    labels.push(yearStr);
                    userValues.push(currentMetric === 'calisma' ? Number(uVal.toFixed(2)) : uVal);
                    let avg = activeSum / activeCount;
                    avgValues.push(currentMetric === 'calisma' ? Number(avg.toFixed(2)) : Math.round(avg));
                }
            }

        } else if (range === 'weekly') {
            const monthNamesShort = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
            const now = new Date();
            now.setHours(0, 0, 0, 0);

            const dayOfWeek = now.getDay();
            const diffToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
            const currentWeekStart = new Date(now);
            currentWeekStart.setDate(now.getDate() - diffToMonday);

            const startAnchor = new Date(2026, 8, 1); // Eylül = 8
            startAnchor.setHours(0, 0, 0, 0);
            const anchorDiff = startAnchor.getDay() === 0 ? 6 : startAnchor.getDay() - 1;
            const minWeekStart = new Date(startAnchor);
            minWeekStart.setDate(startAnchor.getDate() - anchorDiff);

            const weeks = [];
            const cursor = new Date(currentWeekStart);
            while (cursor >= minWeekStart && weeks.length < 12) {
                const weekEnd = new Date(cursor);
                weekEnd.setDate(cursor.getDate() + 6);

                const toDateStr = d => {
                    const y = d.getFullYear();
                    const m = String(d.getMonth() + 1).padStart(2, '0');
                    const day = String(d.getDate()).padStart(2, '0');
                    return `${y}-${m}-${day}`;
                };

                const startStr = toDateStr(cursor);
                const endStr = toDateStr(weekEnd);

                const startText = `${cursor.getDate()} ${monthNamesShort[cursor.getMonth()]} ${cursor.getFullYear()}`;
                const endText = cursor.getFullYear() === weekEnd.getFullYear()
                    ? `${weekEnd.getDate()} ${monthNamesShort[weekEnd.getMonth()]}`
                    : `${weekEnd.getDate()} ${monthNamesShort[weekEnd.getMonth()]} ${weekEnd.getFullYear()}`;
                const label = `${startText} - ${endText}`;

                weeks.unshift({ startStr, endStr, label });
                cursor.setDate(cursor.getDate() - 7);
            }

            weeks.forEach(week => {
                let uVal = 0;
                let activeSum = 0;
                let activeCount = 0;

                Object.keys(allUsersData).forEach(uid => {
                    const entries = allUsersData[uid].entries || {};
                    let userWeekTotal = 0;
                    let hasEntryThisWeek = false;

                    Object.keys(entries).forEach(dateKey => {
                        if (dateKey >= week.startStr && dateKey <= week.endStr) {
                            hasEntryThisWeek = true;
                            let val = 0;
                            if (currentMetric === 'soru') val = entries[dateKey].soru || 0;
                            else if (currentMetric === 'kitap') val = entries[dateKey].sayfa || 0;
                            else if (currentMetric === 'calisma') val = Number(entries[dateKey].sure) || 0;
                            userWeekTotal += val;
                        }
                    });

                    if (hasEntryThisWeek) {
                        activeSum += userWeekTotal;
                        activeCount++;
                        if (uid === user.uid) {
                            uVal = userWeekTotal;
                        }
                    }
                });

                if (activeCount > 0) {
                    labels.push(week.label);
                    userValues.push(currentMetric === 'calisma' ? Number(uVal.toFixed(2)) : uVal);
                    let avg = activeSum / activeCount;
                    avgValues.push(currentMetric === 'calisma' ? Number(avg.toFixed(2)) : Math.round(avg));
                }
            });

        } else {
            let count = 10;

            for (let i = count - 1; i >= 0; i--) {
                const d = new Date();
                d.setDate(d.getDate() - i);
                const dateStr = d.toISOString().split('T')[0];
                labels.push(dateStr);

                let uVal = 0;
                let activeSum = 0;
                let activeCount = 0;

                Object.keys(allUsersData).forEach(uid => {
                    const entries = allUsersData[uid].entries || {};
                    if (entries[dateStr]) {
                        const dayEntry = entries[dateStr];
                        let val = 0;
                        if (currentMetric === 'soru') val = dayEntry.soru || 0;
                        else if (currentMetric === 'kitap') val = dayEntry.sayfa || 0;
                        else if (currentMetric === 'calisma') val = Number(dayEntry.sure) || 0;

                        activeSum += val;
                        activeCount++;
                        if (uid === user.uid) {
                            uVal = val;
                        }
                    }
                });

                userValues.push(currentMetric === 'calisma' ? Number(uVal.toFixed(2)) : uVal);
                let avg = activeCount > 0 ? (activeSum / activeCount) : 0;
                avgValues.push(currentMetric === 'calisma' ? Number(avg.toFixed(2)) : Math.round(avg));
            }
        }

        let labelName = 'Çözülen Soru';
        if (currentMetric === 'kitap') labelName = 'Okunan Sayfa (Kitap)';
        if (currentMetric === 'calisma') labelName = 'Çalışma Süresi (Saat)';

        const isMobile = window.innerWidth <= 768;
        const dynamicPointRadius = isMobile ? 6 : 3;
        const dynamicHoverRadius = isMobile ? 9 : 5;

        const ctx = document.getElementById('studyChart').getContext('2d');
        if (myChart) myChart.destroy();

        myChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: labelName,
                        data: userValues,
                        borderColor: '#3b82f6',
                        backgroundColor: 'rgba(59, 130, 246, 0.1)',
                        fill: true,
                        tension: 0.3,
                        pointRadius: dynamicPointRadius,
                        pointHoverRadius: dynamicHoverRadius
                    },
                    {
                        label: 'Genel Ortalama',
                        data: avgValues,
                        borderColor: '#f59e0b',
                        borderDash: [5, 5],
                        backgroundColor: 'transparent',
                        tension: 0.3,
                        pointRadius: dynamicPointRadius,
                        pointHoverRadius: dynamicHoverRadius
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: { beginAtZero: true }
                }
            }
        });

        renderMonthlyLeaderboards(allUsersData, user.uid);
    });
}

function formatStudyDuration(totalHours) {
    const safeHours = Number(totalHours) || 0;
    const h = Math.floor(safeHours);
    const m = Math.round((safeHours - h) * 60);
    if (h === 0) return `${m} dk`;
    if (m === 0) return `${h} sa`;
    return `${h} sa ${m} dk`;
}

function renderMonthlyLeaderboards(allUsersData, currentUid) {
    const monthNames = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const prefix = `${year}-${String(month + 1).padStart(2, '0')}`;

    const monthLabelEl = document.getElementById('leaderboardMonthLabel');
    if (monthLabelEl) {
        monthLabelEl.innerText = `${monthNames[month]} ${year}`;
    }

    const stats = Object.keys(allUsersData).map(uid => {
        const userObj = allUsersData[uid] || {};
        const profile = userObj.profile || {};
        const entries = userObj.entries || {};

        let soru = 0;
        let sayfa = 0;
        let sure = 0;

        Object.keys(entries).forEach(dateKey => {
            if (dateKey.startsWith(prefix)) {
                const entry = entries[dateKey] || {};
                soru += Number(entry.soru) || 0;
                sayfa += Number(entry.sayfa) || 0;
                sure += Number(entry.sure) || 0;
            }
        });

        return {
            uid,
            name: profile.isim || 'Öğrenci',
            grade: profile.sinif || '',
            soru,
            sayfa,
            sure
        };
    });

    const buildList = (containerId, key, formatter) => {
        const container = document.getElementById(containerId);
        if (!container) return;

        const top10 = stats
            .filter(item => item[key] > 0)
            .sort((a, b) => b[key] - a[key])
            .slice(0, 10);

        if (top10.length === 0) {
            container.innerHTML = `<div class="leaderboard-empty">Bu ay henüz kayıt yok.</div>`;
            return;
        }

        container.innerHTML = top10.map((item, idx) => {
            const rank = idx + 1;
            const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `#${rank}`;
            const isMe = item.uid === currentUid ? ' is-me' : '';
            const gradeText = item.grade ? `<span class="leaderboard-grade">${item.grade}</span>` : '';

            return `
                <div class="leaderboard-row${isMe}">
                    <div class="leaderboard-rank">${medal}</div>
                    <div class="leaderboard-user">
                        <span class="leaderboard-name">${item.name}</span>
                        ${gradeText}
                    </div>
                    <div class="leaderboard-value">${formatter(item[key])}</div>
                </div>
            `;
        }).join('');
    };

    buildList('leaderboardQuestions', 'soru', v => `${v} soru`);
    buildList('leaderboardPages', 'sayfa', v => `${v} sayfa`);
    buildList('leaderboardHours', 'sure', v => formatStudyDuration(v));
}

function changeCalendarMonth(offset) {
    const { minIndex, maxIndex } = getCalendarBounds();
    const nextIndex = (currentCalendarDate.getFullYear() * 12 + currentCalendarDate.getMonth()) + offset;

    if (nextIndex < minIndex || nextIndex > maxIndex) {
        updateCalendarNavButtons();
        return;
    }

    currentCalendarDate = new Date(Math.floor(nextIndex / 12), nextIndex % 12, 1);
    loadCalendarGrid();
}

let calendarRenderToken = 0;

function loadCalendarGrid() {
    const user = auth.currentUser;
    if (!user) return;

    currentCalendarDate = clampCalendarDateToBounds(currentCalendarDate);
    updateCalendarNavButtons();

    const year = currentCalendarDate.getFullYear();
    const month = currentCalendarDate.getMonth();
    const renderToken = ++calendarRenderToken;

    const monthNames = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
    document.getElementById('calendarMonthTitle').innerText = `${monthNames[month]} ${year}`;

    const grid = document.getElementById('calendarGrid');
    grid.style.opacity = '0.6';

    db.ref('users').once('value', snapshot => {
        if (renderToken !== calendarRenderToken) return;

        const allUsersData = snapshot.val() || {};
        const userEntries = (allUsersData[user.uid] && allUsersData[user.uid].entries) || {};

        grid.innerHTML = '';
        grid.style.opacity = '1';

        const daysInMonth = new Date(year, month + 1, 0).getDate();

        for (let day = 1; day <= daysInMonth; day++) {
            const mStr = String(month + 1).padStart(2, '0');
            const dStr = String(day).padStart(2, '0');
            const dateStr = `${year}-${mStr}-${dStr}`;

            const div = document.createElement('div');
            div.className = 'cal-day';
            div.innerText = day;
            div.style.cursor = 'pointer';

            if (userEntries[dateStr]) {
                div.classList.add('worked');
            }

            div.onclick = () => {
                const todayObj = new Date();
                todayObj.setHours(0, 0, 0, 0);

                const thirtyDaysAgoObj = new Date(todayObj);
                thirtyDaysAgoObj.setDate(thirtyDaysAgoObj.getDate() - 30);

                const selectedObj = new Date(dateStr);
                selectedObj.setHours(0, 0, 0, 0);

                if (selectedObj < thirtyDaysAgoObj || selectedObj > todayObj) {
                    alert("Bu tarihe gidemezsiniz! Sadece son 30 gün içindeki tarihlere kayıt girebilir veya inceleyebilirsiniz. Gelecek tarihler seçilemez. 🛑");
                    return;
                }

                switchTab('createView');

                const dateInput = document.getElementById('studyDate');
                if (dateInput) {
                    dateInput.value = dateStr;
                }

                db.ref(`users/${user.uid}/entries/${dateStr}`).once('value', snap => {
                    const entry = snap.val();
                    if (entry) {
                        document.getElementById('studyQuestions').value = entry.soru || 0;
                        document.getElementById('studyPages').value = entry.sayfa || 0;
                        const totalHours = entry.sure || 0;
                        const hours = Math.floor(totalHours);
                        const minutes = Math.round((totalHours - hours) * 60);
                        document.getElementById('studyHours').value = hours;
                        document.getElementById('studyMinutes').value = minutes;
                    } else {
                        document.getElementById('studyForm').reset();
                        document.getElementById('studyDate').value = dateStr;
                    }
                });
            };

            grid.appendChild(div);
        }

        calculateStreaks(userEntries);
        renderStreakLeaderboard(allUsersData, user.uid);
    });
}

function loadReportsTable() {
    const user = auth.currentUser;
    if (!user) return;

    db.ref(`users/${user.uid}/entries`).once('value', snapshot => {
        const data = snapshot.val() || {};
        const tbody = document.getElementById('reportsTableBody');
        tbody.innerHTML = '';

        const sortedDates = Object.keys(data).sort().reverse();

        if (sortedDates.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: #64748b;">Henüz bir çalışma kaydı bulunmuyor.</td></tr>`;
            return;
        }

        sortedDates.forEach((dateStr, index) => {
            const entry = data[dateStr];
            const totalHours = entry.sure || 0;
            const hours = Math.floor(totalHours);
            const minutes = Math.round((totalHours - hours) * 60);

            const parts = dateStr.split('-');
            const formattedDate = `${parts[2]}.${parts[1]}.${parts[0]}`;

            const tr = document.createElement('tr');

            // Sadece en son girilen ilk 2 kayıt için düzenle butonu aktif
            let actionHtml = '';
            if (index < 2) {
                actionHtml = `<button onclick="editEntry('${dateStr}')" style="padding: 2px 6px; background: #3b82f6; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 11px; font-weight: 500;" title="Düzenle"><i class="fa-solid fa-pen"></i></button>`;
            }

            tr.innerHTML = `
                <td>${formattedDate}</td>
                <td>${entry.soru || 0}</td>
                <td>${hours} saat ${minutes} dk</td>
                <td>${entry.sayfa || 0}</td>
                <td>${actionHtml}</td>
            `;
            tbody.appendChild(tr);
        });
    });
}

function editEntry(dateStr) {
    switchTab('createView');
    document.getElementById('studyDate').value = dateStr;

    const user = auth.currentUser;
    if (!user) return;

    db.ref(`users/${user.uid}/entries/${dateStr}`).once('value', snapshot => {
        const entry = snapshot.val();
        if (entry) {
            document.getElementById('studyQuestions').value = entry.soru || 0;
            document.getElementById('studyPages').value = entry.sayfa || 0;
            const totalHours = entry.sure || 0;
            const hours = Math.floor(totalHours);
            const minutes = Math.round((totalHours - hours) * 60);
            document.getElementById('studyHours').value = hours;
            document.getElementById('studyMinutes').value = minutes;
        }
    });
}

function computeStreakStats(entries) {
    const safeEntries = entries || {};
    const registeredDates = Object.keys(safeEntries).sort();
    const totalWorkedDays = registeredDates.length;

    if (registeredDates.length === 0) {
        return { currentStreak: 0, bestStreak: 0, totalWorkedDays: 0 };
    }

    let bestStreak = 0;
    let tempStreak = 0;

    for (let i = 0; i < registeredDates.length; i++) {
        if (i === 0) {
            tempStreak = 1;
        } else {
            const [py, pm, pd] = registeredDates[i - 1].split('-').map(Number);
            const [cy, cm, cd] = registeredDates[i].split('-').map(Number);
            const prevUtc = Date.UTC(py, pm - 1, pd);
            const currUtc = Date.UTC(cy, cm - 1, cd);
            const diffDays = Math.round((currUtc - prevUtc) / (1000 * 60 * 60 * 24));

            tempStreak = diffDays === 1 ? tempStreak + 1 : 1;
        }

        if (tempStreak > bestStreak) {
            bestStreak = tempStreak;
        }
    }

    let currentStreak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const [ly, lm, ld] = registeredDates[registeredDates.length - 1].split('-').map(Number);
    const lastWorkedDate = new Date(ly, lm - 1, ld);
    lastWorkedDate.setHours(0, 0, 0, 0);

    if (lastWorkedDate.getTime() === today.getTime() || lastWorkedDate.getTime() === yesterday.getTime()) {
        const dateSet = new Set(registeredDates);
        const checkDate = new Date(lastWorkedDate);

        while (true) {
            const y = checkDate.getFullYear();
            const m = String(checkDate.getMonth() + 1).padStart(2, '0');
            const d = String(checkDate.getDate()).padStart(2, '0');
            const dateStr = `${y}-${m}-${d}`;

            if (dateSet.has(dateStr)) {
                currentStreak++;
                checkDate.setDate(checkDate.getDate() - 1);
            } else {
                break;
            }
        }
    }

    return { currentStreak, bestStreak, totalWorkedDays };
}

function calculateStreaks(entries) {
    const { currentStreak, bestStreak, totalWorkedDays } = computeStreakStats(entries);
    document.getElementById('currentStreakVal').innerText = currentStreak;
    document.getElementById('bestStreakVal').innerText = bestStreak;
    document.getElementById('totalDaysVal').innerText = totalWorkedDays;
}

function renderStreakLeaderboard(allUsersData, currentUid) {
    const container = document.getElementById('leaderboardBestStreak');
    if (!container) return;

    const rankings = Object.keys(allUsersData || {})
        .map(uid => {
            const userObj = allUsersData[uid] || {};
            const profile = userObj.profile || {};
            const { bestStreak } = computeStreakStats(userObj.entries || {});

            return {
                uid,
                name: profile.isim || 'Öğrenci',
                grade: profile.sinif || '',
                bestStreak
            };
        })
        .filter(item => item.bestStreak > 0)
        .sort((a, b) => b.bestStreak - a.bestStreak)
        .slice(0, 10);

    if (rankings.length === 0) {
        container.innerHTML = `<div class="leaderboard-empty">Henüz seri kaydı yok.</div>`;
        return;
    }

    container.innerHTML = rankings.map((item, idx) => {
        const rank = idx + 1;
        const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `#${rank}`;
        const isMe = item.uid === currentUid ? ' is-me' : '';
        const gradeText = item.grade ? `<span class="leaderboard-grade">${item.grade}</span>` : '';

        return `
            <div class="leaderboard-row${isMe}">
                <div class="leaderboard-rank">${medal}</div>
                <div class="leaderboard-user">
                    <span class="leaderboard-name">${item.name}</span>
                    ${gradeText}
                </div>
                <div class="leaderboard-value">${item.bestStreak} gün</div>
            </div>
        `;
    }).join('');
}

function loadUserProfile(user) {
    if (!user) return;

    db.ref(`users/${user.uid}/profile`).once('value', snapshot => {
        const profile = snapshot.val();
        if (profile && profile.isim) {
            document.getElementById('welcomeUserName').innerText = profile.isim;
        } else {
            document.getElementById('welcomeUserName').innerText = user.email ? user.email.split('@')[0] : "Öğrenci";
        }
    });
}

function loadProfileData() {
    const user = auth.currentUser;
    if (!user) return;

    db.ref(`users/${user.uid}/profile`).once('value', snapshot => {
        const profile = snapshot.val() || {};
        document.getElementById('profileName').value = profile.isim || '';
        document.getElementById('profileEmail').value = profile.eposta || user.email || '';
        document.getElementById('profilePhone').value = profile.telefon || '';
        document.getElementById('profileGrade').value = profile.sinif || '';
    });
}

// Profil Sınıfını Güncelleme Fonksiyonu
function updateProfileGrade() {
    const user = auth.currentUser;
    if (!user) return;

    const newGrade = document.getElementById('profileGrade').value;
    if (!newGrade) {
        alert("Lütfen bir sınıf seçiniz!");
        return;
    }

    db.ref(`users/${user.uid}/profile/sinif`).set(newGrade)
        .then(() => {
            alert("Sınıf bilginiz başarıyla güncellendi! 🚀");
        })
        .catch(err => alert("Güncelleme hatası: " + err.message));
}

function toggleVersionDetails() {
    const detailsBox = document.getElementById('versionDetailsBox');
    const chevronIcon = document.getElementById('versionChevronIcon');

    if (!detailsBox) return;

    const computedDisplay = window.getComputedStyle(detailsBox).display;

    if (computedDisplay === 'none') {
        detailsBox.style.display = 'block';
        chevronIcon.classList.remove('fa-chevron-down');
        chevronIcon.classList.add('fa-chevron-up');
    } else {
        detailsBox.style.display = 'none';
        chevronIcon.classList.remove('fa-chevron-up');
        chevronIcon.classList.add('fa-chevron-down');
    }
}