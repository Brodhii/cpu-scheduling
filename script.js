// Struktur Data Proses
class Process {
    constructor(name, at, bt, pr = 0, index) {
        this.nameProcess = name;
        this.at = parseInt(at); 
        this.bt = parseInt(bt); 
        this.pr = parseInt(pr); 
        this.originalIndex = index; // Untuk sorting akhir tabel hasil
        
        this.st = 0; // Start Time
        this.cn = 0; // Completion Time
        this.td = 0; // Turnaround Time
        this.wg = 0; // Waiting Time
        this.isCompleted = false; 
    }
}

let processCounter = 1;

// =========================================================
// FUNGSI MANAJEMEN UI (Tampilan)
// =========================================================

function updateUI() {
    const algorithm = document.getElementById('algorithmSelect').value;
    const tqGroup = document.getElementById('tqGroup');
    const prCols = document.querySelectorAll('.priority-col');
    
    // Tampilkan Time Quantum hanya untuk Round Robin
    tqGroup.style.display = algorithm === 'rr' ? 'flex' : 'none';

    // Tampilkan kolom Priority hanya untuk Priority
    const isPriority = algorithm === 'priority';
    prCols.forEach(col => {
        col.style.display = isPriority ? 'table-cell' : 'none';
    });
    
    // Perlu juga menyembunyikan/menampilkan input di baris-baris yang sudah ada
    document.querySelectorAll('#processTable tbody tr').forEach(row => {
        // Kolom indeks 3 adalah kolom Priority
        row.cells[3].style.display = isPriority ? 'table-cell' : 'none';
    });
}

function addProcess() {
    const tableBody = document.getElementById('processTable').querySelector('tbody');
    const newRow = tableBody.insertRow();
    const pid = processCounter++;
    
    newRow.insertCell().innerHTML = `<input type="text" value="P${pid}">`;
    newRow.insertCell().innerHTML = `<input type="number" value="${pid - 1}" min="0">`;
    newRow.insertCell().innerHTML = `<input type="number" value="${5 + (pid % 3)}" min="1">`;
    const prCell = newRow.insertCell();
    prCell.classList.add('priority-col');
    prCell.innerHTML = `<input type="number" value="${pid}" min="1">`;
    newRow.insertCell().innerHTML = `<button onclick="deleteProcess(this)" style="background-color: #e74c3c;">Hapus</button>`;

    updateUI(); 
}

function deleteProcess(button) {
    const row = button.parentNode.parentNode;
    row.remove();
}

function resetInputs() {
    document.getElementById('processTable').querySelector('tbody').innerHTML = '';
    document.getElementById('results').innerHTML = '';
    processCounter = 1;
    // Tambahkan 3 proses awal
    addProcess();
    addProcess();
    addProcess();
}

document.addEventListener('DOMContentLoaded', () => {
    resetInputs();
    updateUI();
    document.getElementById('algorithmSelect').addEventListener('change', updateUI);
});


// =========================================================
// FUNGSI UTAMA SCHEDULER
// =========================================================

function runScheduler() {
    const algorithm = document.getElementById('algorithmSelect').value;
    const tableBody = document.getElementById('processTable').querySelector('tbody');
    const rows = tableBody.rows;
    let processes = [];

    for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const inputs = row.querySelectorAll('input');
        
        const name = inputs[0].value;
        const at = inputs[1].value;
        const bt = inputs[2].value;
        const pr = inputs[3] ? inputs[3].value : 0; 

        if (parseInt(bt) <= 0) {
            alert(`Burst Time untuk ${name} harus lebih dari 0.`);
            return;
        }
        processes.push(new Process(name, at, bt, pr, i));
    }

    if (processes.length === 0) {
        document.getElementById('results').innerHTML = '<p>Silakan tambahkan proses untuk memulai simulasi.</p>';
        return;
    }

    let results;
    if (algorithm === 'fcfs') {
        results = fcfsProcess_CplusplusStyle(processes);
    } else if (algorithm === 'sjf') {
        results = sjfProcess_CplusplusStyle(processes);
    } else if (algorithm === 'priority') {
        results = priorityProcess_CplusplusStyle(processes);
    } else if (algorithm === 'rr') {
        const tq = parseInt(document.getElementById('timeQuantum').value);
        results = roundRobinProcess(processes, tq);
    }

    displayResults(results.processes, results.ganttChart);
}

// =========================================================
// FUNGSI LOGIKA ALGORITMA (MENIRU C++ ASLI)
// =========================================================

// --- FUNGSI PEMBANTU: Menghitung Waktu Berdasarkan Urutan Statis C++ ---
function calculateStaticTimes(p) {
    let ganttChart = [];
    
    // Logika perhitungan yang sama dengan C++ Anda: p[i].st = max(p[i-1].cn, p[i].at)
    for (let i = 0; i < p.length; i++) {
        const prevCn = i === 0 ? 0 : p[i - 1].cn;

        p[i].st = Math.max(prevCn, p[i].at);
        p[i].cn = p[i].st + p[i].bt;
        p[i].td = p[i].cn - p[i].at;
        p[i].wg = p[i].td - p[i].bt;

        // Tambahkan ke Gantt Chart
        if (i === 0 && p[i].st > 0) {
            ganttChart.push({ name: "IDLE", start: 0, end: p[i].st });
        } else if (i > 0 && p[i].st > prevCn) {
             ganttChart.push({ name: "IDLE", start: prevCn, end: p[i].st });
        }
        ganttChart.push({ name: p[i].nameProcess, start: p[i].st, end: p[i].cn });
    }
    return { processes: p, ganttChart: ganttChart };
}

// --- FCFS (C++ Style: Sort by AT) ---
function fcfsProcess_CplusplusStyle(p) {
    // Mengurutkan arrival time
    p.sort((a, b) => a.at - b.at); 
    
    const results = calculateStaticTimes(p);

    // TIDAK DIURUTKAN KEMBALI agar sesuai dengan output C++ di terminal
    return results;
}

// --- SJF (C++ Style: Sort by BT terkecil) ---
function sjfProcess_CplusplusStyle(p) {
    // Mengurutkan burst time (BT terkecil yang pertama).
    p.sort((a, b) => {
        if (a.bt !== b.bt) {
            return a.bt - b.bt; // BT terkecil duluan
        }
        // Tie-breaker untuk stabilitas (AT terkecil duluan)
        return a.at - b.at; 
    }); 

    const results = calculateStaticTimes(p);

    // TIDAK DIURUTKAN KEMBALI agar sesuai dengan output C++ di terminal
    return results;
}

// --- Priority (C++ Style: Sort by PR terkecil, dengan Tie-breaker AT) ---
function priorityProcess_CplusplusStyle(p) {
    // Mengurutkan priority (PR terkecil yang pertama) dengan tie-breaker AT.
    p.sort((a, b) => {
        // Kriteria 1: Priority terkecil
        if (a.pr !== b.pr) {
            return a.pr - b.pr;
        }
        // Kriteria 2: Jika Priority sama, AT terkecil (TIE-BREAKER C++ ANDA)
        return a.at - b.at; 
    }); 

    const results = calculateStaticTimes(p);

    // TIDAK DIURUTKAN KEMBALI agar sesuai dengan output C++ di terminal
    return results;
}


// --- ROUND ROBIN (RR) - (Logika Simulasi Waktu yang Benar) ---
function roundRobinProcess(p, tq) {
    const n = p.length;
    let processesClone = JSON.parse(JSON.stringify(p));
    let rt = processesClone.map(proc => proc.bt);
    
    let currentTime = 0;
    let completed = 0;
    let ganttChart = [];
    
    // RR harus diurutkan berdasarkan AT
    processesClone.sort((a, b) => a.at - b.at);
    
    let readyQueue = []; 
    let timeIndex = 0; 
    let lastExecuted = null; 

    while (completed < n) {
        while(timeIndex < n && processesClone[timeIndex].at <= currentTime) {
            readyQueue.push(timeIndex++);
        }

        let i;
        if (readyQueue.length > 0) {
            i = readyQueue.shift();

            if (processesClone[i].st === 0) {
                processesClone[i].st = currentTime; 
            }
            
            let executionTime = Math.min(tq, rt[i]);

            let currentName = processesClone[i].nameProcess;
            if (ganttChart.length > 0 && ganttChart[ganttChart.length - 1].name === currentName && lastExecuted === i) {
                ganttChart[ganttChart.length - 1].end += executionTime;
            } else {
                ganttChart.push({ name: currentName, start: currentTime, end: currentTime + executionTime });
            }
            lastExecuted = i;

            rt[i] -= executionTime;
            currentTime += executionTime;
            
            while(timeIndex < n && processesClone[timeIndex].at <= currentTime) {
                readyQueue.push(timeIndex++);
            }

            if (rt[i] > 0) {
                readyQueue.push(i);
            } else {
                processesClone[i].cn = currentTime;
                processesClone[i].td = processesClone[i].cn - processesClone[i].at;
                processesClone[i].wg = processesClone[i].td - processesClone[i].bt;
                processesClone[i].isCompleted = true;
                completed++;
            }
        } else {
            // CPU Idle
            let nextArrival = Infinity;
            for(let j=0; j<n; j++) {
                if(!processesClone[j].isCompleted && processesClone[j].at > currentTime) {
                    nextArrival = Math.min(nextArrival, processesClone[j].at);
                }
            }

            if (nextArrival !== Infinity) {
                ganttChart.push({ name: "IDLE", start: currentTime, end: nextArrival });
                currentTime = nextArrival;
            } else {
                break; 
            }
        }
    }
    
    // RR harus diurutkan kembali ke urutan input awal agar hasil CT/TD/WN ditampilkan di baris yang benar
    processesClone.sort((a, b) => a.originalIndex - b.originalIndex);
    return { processes: processesClone, ganttChart: ganttChart };
}


// =========================================================
// FUNGSI MENAMPILKAN HASIL
// =========================================================

function displayResults(p, ganttChart) {
    let avg_td = p.reduce((sum, process) => sum + process.td, 0) / p.length;
    let avg_wg = p.reduce((sum, process) => sum + process.wg, 0) / p.length;
    const algorithm = document.getElementById('algorithmSelect').value;
    const isPriority = algorithm === 'priority';

    let tableHTML = `
        <h2>Hasil Perhitungan (${algorithm.toUpperCase()})</h2>
        <table class="result-table">
            <thead>
                <tr>
                    <th>PROCESS</th>
                    <th>AT</th>
                    <th>BT</th>
                    ${isPriority ? '<th>PR</th>' : ''}
                    <th>ST</th>
                    <th>CT</th>
                    <th>TD (Turnaround)</th>
                    <th>WN (Waiting)</th>
                </tr>
            </thead>
            <tbody>
    `;

    p.forEach(proc => {
        tableHTML += `
            <tr>
                <td>${proc.nameProcess}</td>
                <td>${proc.at}</td>
                <td>${proc.bt}</td>
                ${isPriority ? `<td>${proc.pr}</td>` : ''}
                <td>${proc.st}</td>
                <td>${proc.cn}</td>
                <td>${proc.td}</td>
                <td>${proc.wg}</td>
            </tr>
        `;
    });

    tableHTML += `
            </tbody>
        </table>
        <p><strong>Rata-rata Turnaround Time = ${avg_td.toFixed(2)}</strong></p>
        <p><strong>Rata-rata Waiting Time = ${avg_wg.toFixed(2)}</strong></p>
    `;
    
    // Tampilkan Gantt Chart
    if (ganttChart.length > 0) {
        tableHTML += '<h2>Gantt Chart</h2>';
        tableHTML += '<div style="display: flex; border: 1px solid #333; margin-top: 10px; height: 40px; position: relative;">';
        
        const totalTime = ganttChart.length > 0 ? ganttChart[ganttChart.length - 1].end : 0;
        
        ganttChart.forEach((block, index) => {
            if (block.name === "IDLE" && block.start === block.end) return;
            if (totalTime === 0) return;
            
            const width = (block.end - block.start) / totalTime * 100;
            const hue = block.name === "IDLE" ? 0 : (block.name.charCodeAt(block.name.length - 1) * 30 + 10) % 360;

            tableHTML += `
                <div title="Mulai: ${block.start}, Selesai: ${block.end}" style="
                    width: ${width}%; 
                    background-color: ${block.name === "IDLE" ? '#ccc' : `hsl(${hue}, 70%, 70%)`}; 
                    color: ${block.name === "IDLE" ? '#333' : 'black'};
                    border-right: 1px solid white;
                    padding: 5px 0;
                    text-align: center;
                    font-size: 0.9em;
                    line-height: 25px;
                ">
                    ${block.name}
                </div>
            `;
        });
        
        tableHTML += '</div>';

        // Tampilkan garis waktu di bawah chart
        tableHTML += '<div style="display: flex; width: 100%; margin-top: 5px; font-size: 0.8em; position: relative; height: 15px;">';
        
        let timePoints = new Set([0, totalTime]);
        ganttChart.forEach(block => {
            timePoints.add(block.start);
            timePoints.add(block.end);
        });

        Array.from(timePoints).sort((a, b) => a - b).forEach(time => {
            const leftPosition = time / totalTime * 100;
            tableHTML += `<span style="position: absolute; left: ${leftPosition}%; transform: translateX(-50%);">${time}</span>`;
        });
        
        tableHTML += '</div>';
    }

    document.getElementById('results').innerHTML = tableHTML;
}