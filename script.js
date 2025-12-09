// ==========================================================
// FUNGSI AUTENTIKASI
// ==========================================================

// PENTING: Fungsi Logout
window.handleLogout = function() {
    localStorage.removeItem('loggedIn');
    window.location.href = 'login.html';
}

function checkAuthentication() {
    const loggedIn = localStorage.getItem('loggedIn');
    
    // Jika halaman BUKAN login.html dan belum login, arahkan ke login
    if (window.location.pathname.split("/").pop() !== 'login.html' && loggedIn !== 'true') {
        window.location.href = 'login.html';
    }
}

window.handleLogin = function() {
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const messageDiv = document.getElementById('login-message');
    
    messageDiv.style.display = 'none';

    // Cek Username dan Password Dummy
    if (username === 'teguh' && password === '123456') {
        localStorage.setItem('loggedIn', 'true');
        window.location.href = 'index.html'; 
    } else {
        messageDiv.style.display = 'block';
        messageDiv.className = 'alert alert-danger';
        messageDiv.textContent = 'Username atau Password salah. (admin/12345)';
    }
}

// ==========================================================
// KODE UTAMA APLIKASI
// ==========================================================

// ==== Konfigurasi Dasar ====
const HISTORY_KEY = 'maternalRiskHistory';
const MAX_HISTORY = 15;

// ==== UTILITY FUNGSI DATA ====

function loadHistory() {
    const historyString = localStorage.getItem(HISTORY_KEY);
    return historyString ? JSON.parse(historyString) : [];
}

function saveHistory(history) {
    while (history.length > MAX_HISTORY) {
        history.shift(); 
    }
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

function savePrediction(age, sys, dia, hr, riskLabel) {
    const history = loadHistory();
    const newEntry = {
        id: Date.now(),
        age: age,
        sys: sys,
        dia: dia,
        hr: hr,
        risk: riskLabel,
        time: new Date().toLocaleString()
    };
    history.push(newEntry);
    saveHistory(history);
}

window.clearHistory = function() {
    if (confirm("Apakah Anda yakin ingin menghapus semua riwayat prediksi?")) {
        localStorage.removeItem(HISTORY_KEY);
        if (document.getElementById('historyTable')) {
            renderHistoryTable();
            renderHistoryChart();
        }
    }
}

// FUNGSI PREDIKSI DUMMY (membutuhkan model.js)
window.makePrediction = function() {
    if (typeof predictWithModel !== 'function') {
        alert("Model Prediksi belum dimuat (model.js hilang).");
        return;
    }

    const age = parseInt(document.getElementById('p_age').value);
    const sys = parseInt(document.getElementById('p_sys').value);
    const dia = parseInt(document.getElementById('p_dia').value);
    const hr = parseInt(document.getElementById('p_hr').value);
    const resultDiv = document.getElementById('predResult');

    if (isNaN(age) || isNaN(sys) || isNaN(dia) || isNaN(hr) || age <= 0) return;

    const prediction = predictWithModel(age, sys, dia, hr);
    savePrediction(age, sys, dia, hr, prediction.label);
    
    if (document.getElementById('dashboardStats')) {
        loadDashboardStats(); 
    }

    const alertClass = prediction.label === 'High' ? 'alert-danger' : 'alert-success';
    resultDiv.innerHTML = `<div class="card-pro p-4 ${alertClass}" style="border-left: 5px solid; border-radius: 15px;"><h3>✅ Hasil Prediksi Risiko: **${prediction.label} Risk**</h3></div>`;
}


// ==== FUNGSI UI DASHBOARD (index.html) ====

function loadDashboardStats() {
    const history = loadHistory();
    const totalPredictions = history.length;
    
    const highRiskCount = history.filter(item => item.risk === 'High').length;
    const highRiskPercentage = totalPredictions > 0 ? (highRiskCount / totalPredictions) * 100 : 0;
    
    const lastPrediction = history.length > 0 ? history[history.length - 1] : null;

    const statsDiv = document.getElementById('dashboardStats');

    if (totalPredictions === 0) {
        statsDiv.innerHTML = '<p class="text-center text-muted m-0">Belum ada riwayat prediksi tercatat.</p>';
        return;
    }

    const lastResultText = lastPrediction.risk === 'High' 
        ? `<span style="color: red; font-weight: bold;">High Risk</span>` 
        : `<span style="color: green; font-weight: bold;">Low Risk</span>`;
        
    const lastTime = lastPrediction.time.split(',')[0]; 
    
    statsDiv.innerHTML = `
        <div class="row text-center">
            <div class="col-md-4 mb-3">
                <h1 style="color: var(--primary);">${totalPredictions}</h1>
                <p>Total Prediksi Tercatat</p>
            </div>
            <div class="col-md-4 mb-3">
                <h1 style="color: ${highRiskPercentage > 0 ? 'red' : 'green'};">${highRiskPercentage.toFixed(1)}%</h1>
                <p>Persentase High Risk</p>
            </div>
            <div class="col-md-4 mb-3">
                <h1>${lastResultText}</h1>
                <p>Hasil Terakhir (${lastTime})</p>
            </div>
        </div>
    `;
}

// ==== FUNGSI UI ANALISIS (analysis.html) ====

function renderHistoryTable() {
    const history = loadHistory();
    const tableBody = document.querySelector('#historyTable tbody');
    if (!tableBody) return; 

    tableBody.innerHTML = '';
    
    history.slice().reverse().forEach((entry, index) => { 
        const row = tableBody.insertRow();
        const riskColor = entry.risk === 'High' ? 'red' : 'green';
        
        row.innerHTML = `
            <td>${history.length - index}</td>
            <td>${entry.age}</td>
            <td>${entry.sys}</td>
            <td>${entry.dia}</td>
            <td>${entry.hr}</td>
            <td style="color: ${riskColor}; font-weight: bold;">${entry.risk}</td>
            <td>${entry.time}</td>
        `;
    });
}

let historyChartInstance = null;
function renderHistoryChart() {
    const history = loadHistory();
    const highCount = history.filter(h => h.risk === 'High').length;
    const lowCount = history.filter(h => h.risk === 'Low').length;
    
    const ctx = document.getElementById('historyChart');
    if (!ctx) return;

    if (historyChartInstance) {
        historyChartInstance.destroy();
    }

    if (typeof Chart === 'undefined') {
        console.error("Chart.js not loaded.");
        return;
    }

    historyChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Low Risk', 'High Risk'],
            datasets: [{
                label: 'Prediction Distribution',
                data: [lowCount, highCount],
                backgroundColor: ['rgba(75, 192, 192, 0.7)', 'rgba(255, 99, 132, 0.7)'],
                borderColor: ['rgba(75, 192, 192, 1)', 'rgba(255, 99, 132, 1)'],
                borderWidth: 1
            }]
        },
        options: { scales: { y: { beginAtZero: true } } }
    });
}


// ==== INITIAL SETUP & EVENT LISTENERS ====

function highlightActiveMenu() {
    let currentPage = window.location.pathname.split("/").pop();
    if (currentPage === "") currentPage = "index.html"; 

    document.querySelectorAll(".sidebar a").forEach(a => {
        a.classList.remove("active");
        if (a.getAttribute("href") === currentPage) {
            a.classList.add("active");
        }
    });
}


document.addEventListener('DOMContentLoaded', () => {
    // 1. Cek Autentikasi terlebih dahulu
    checkAuthentication(); 

    // 2. Lanjutkan Inisialisasi UI
    highlightActiveMenu();
    
    const toggleBtn = document.getElementById("toggleSidebar");
    const sidebar = document.querySelector(".sidebar");
    const content = document.querySelector(".content");

    if (toggleBtn && sidebar && content) {
        toggleBtn.addEventListener("click", () => {
            sidebar.classList.toggle("collapsed");
            if (sidebar.classList.contains("collapsed")) {
                content.style.marginLeft = '70px';
            } else {
                content.style.marginLeft = '230px';
            }
        });
    }

    const toggleDark = document.getElementById("toggleDark");
    if (toggleDark) {
        toggleDark.addEventListener("click", () => {
            document.body.classList.toggle("dark");
        });
    }

    // Panggil fungsi spesifik halaman
    if (document.getElementById('dashboardStats')) {
        loadDashboardStats();
    }

    if (document.getElementById('historyTable')) {
        renderHistoryTable();
        if (typeof Chart !== 'undefined') {
            renderHistoryChart();
        }
    }
});