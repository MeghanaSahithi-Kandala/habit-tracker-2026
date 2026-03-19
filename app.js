// --- STATE ---
let currentYear = '2026';
let currentMonth = new Date().getMonth().toString();

let habits = JSON.parse(localStorage.getItem('sheet_habits')) || [
    { id: 1, name: "Wake up at 6AM ⏰", goal: 30 },
    { id: 2, name: "No Snoozing 🚫 😴", goal: 30 },
    { id: 3, name: "Drink 3L Water 💧", goal: 30 },
    { id: 4, name: "Gym Workout 🏋️‍♂️", goal: 20 },
    { id: 5, name: "Stretching 🧘‍♀️", goal: 30 },
    { id: 6, name: "Read 10 Pages 📚", goal: 30 },
    { id: 7, name: "Meditation 🧘", goal: 30 },
    { id: 8, name: "Study 1 Hour 🎓", goal: 25 },
    { id: 9, name: "Skincare Routine ✨", goal: 30 },
    { id: 10, name: "Limit Social Media 🚫", goal: 30 },
    { id: 11, name: "No Alcohol 🍷", goal: 30 },
    { id: 12, name: "Track Expenses 💵", goal: 30 }
];

let completions = JSON.parse(localStorage.getItem('sheet_completions')) || {};

// Globals
let areaChart = null;
let donutChart = null;
window.weekChartsArr = [];

function saveData() {
    localStorage.setItem('sheet_habits', JSON.stringify(habits));
    localStorage.setItem('sheet_completions', JSON.stringify(completions));
}

// --- INIT ---
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('yearSelect').value = currentYear;
    document.getElementById('monthSelect').value = currentMonth;
    
    document.getElementById('yearSelect').addEventListener('change', (e) => { 
        currentYear=e.target.value; 
        renderAll(); 
    });
    document.getElementById('monthSelect').addEventListener('change', (e) => { 
        currentMonth=e.target.value; 
        renderAll(); 
    });
    
    document.getElementById('addHabitBtn').addEventListener('click', () => {
        habits.push({ id: Date.now(), name: "New Habit", goal: 30 });
        saveData();
        renderAll();
    });

    renderAll();
});

function getDaysInMonth() { return new Date(parseInt(currentYear), parseInt(currentMonth)+1, 0).getDate(); }


// SYNCHRONIZED PIXEL METRICS 
const CELL_DAY_WIDTH = 40; 
const COL_ROW_W = 35;
const COL_HABIT_W = 250;
const COL_GOAL_W = 65;

function renderAll() {
    // Rigid chart dom clearing forces hard explicit wiping resetting contexts natively inside tables eliminating artifacts
    if(areaChart) { areaChart.destroy(); areaChart = null; }
    if(donutChart) { donutChart.destroy(); donutChart = null; }
    if(window.weekChartsArr) { window.weekChartsArr.forEach(c => c.destroy()); window.weekChartsArr = []; }

    renderTable();
    renderCharts();
}

function renderTable() {
    let days = getDaysInMonth();
    
    let html = `<colgroup><col style="width:${COL_ROW_W}px; min-width:${COL_ROW_W}px;">
                <col style="width:${COL_HABIT_W}px; min-width:${COL_HABIT_W}px;">
                <col style="width:${COL_GOAL_W}px; min-width:${COL_GOAL_W}px;">`;
    for(let i=0; i<days; i++) html += `<col style="width:${CELL_DAY_WIDTH}px; min-width:${CELL_DAY_WIDTH}px;">`; 
    html += `</colgroup>`;
    
    html += `<tr>`;
    
    // FIX: Shifted the specific Donut & Habits modules seamlessly plugging the white "gap" hole entirely!
    html += `<th colspan="3" class="chart-cell" style="vertical-align: top; text-align: left; padding: 0 15px 20px 0 !important;">
                <div style="display: flex; flex-direction: column; gap: 15px; height: 100%;">
                    <div class="card" style="min-height: 150px; flex: 1;">
                        <h4>OVERVIEW MONTHLY PROGRESS</h4>
                        <div class="card-content" style="display:flex; align-items:center; justify-content:center; padding: 10px;">
                            <div style="position:relative; width: 130px; height: 130px;">
                                <canvas id="donutChart"></canvas>
                                <div class="donut-text" id="donutText"></div>
                            </div>
                        </div>
                    </div>
                    <div class="card" style="overflow-y:auto; flex: 1; max-height: 150px;">
                        <h4>TOP DAILY HABITS</h4>
                        <div class="card-content" style="padding: 0;">
                            <ul id="topHabitsList" class="clean-list" style="padding: 10px;"></ul>
                        </div>
                    </div>
                </div>
             </th>`;

    // Charts cleanly render unmodified above checkboxes cleanly preserving geometry rigidly
    html += `<th colspan="${days}" class="chart-cell" style="vertical-align: top;">
                <div id="inlineCharts" style="display:flex; flex-direction:column; width: 100%; box-sizing: border-box; border: 1px solid #dcdcdc; background: #fafbfc; border-radius: 4px; overflow:hidden;">
                    <div style="height: 150px; position: relative; border-bottom: 2px solid #eef2f6; padding-top:10px; margin-left:-32px; width:calc(100% + 32px);">
                        <canvas id="areaChart"></canvas>
                    </div>
                    <div id="weeklyChartsContainer" style="display:flex; height: 160px; box-sizing: border-box;"></div>
                </div>
             </th>`;
    html += `</tr>`;

    html += `<tr>`;
    html += `<th class="header-blank border-b"></th>`;
    html += `<th rowspan="3" class="header-blue" style="font-size:14px; padding:10px;">DAILY HABITS</th>`;
    html += `<th rowspan="3" class="header-gray" style="font-size:13px; padding:10px;">GOALS</th>`;
    
    let w=1; let cwd=0;
    for(let i=1; i<=days; i++) {
        cwd++;
        if(cwd===7 || i===days) {
            let cls = (w%2!==0) ? 'header-blue' : 'header-gray';
            html += `<th colspan="${cwd}" class="${cls}" style="padding:6px;">WEEK ${w}</th>`;
            w++; cwd=0;
        }
    }
    html += `</tr><tr>`;
    
    html += `<th class="header-blank border-b"></th>`;
    const dayN = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
    cwd=0; w=1;
    for(let i=1; i<=days; i++) {
        let cls = (w%2!==0) ? 'header-blue' : 'header-gray';
        html += `<th class="${cls} sub-date">${dayN[cwd]}</th>`;
        cwd++; if(cwd===7){ w++; cwd=0; }
    }
    html += `</tr><tr>`;
    
    html += `<th class="header-blank"></th>`;
    cwd=0; w=1;
    for(let i=1; i<=days; i++) {
        let cls = (w%2!==0) ? 'header-blue' : 'header-gray';
        html += `<th class="${cls} sub-day border-b">${i}</th>`;
        cwd++; if(cwd===7){ w++; cwd=0; }
    }
    html += `</tr>`;
    document.getElementById('sheetHead').innerHTML = html;
    
    let tbody = '';
    habits.forEach((h, idx) => {
        tbody += `<tr>`;
        tbody += `<td class="row-num">${idx+1}</td>`;
        tbody += `<td class="habit-cell"><input type="text" class="habit-input" data-id="${h.id}" value="${h.name}"></td>`;
        tbody += `<td class="goal-cell"><input type="number" class="goal-input" data-id="${h.id}" value="${h.goal}"></td>`;
        
        for(let d=1; d<=days; d++) {
            let key = `${currentYear}-${currentMonth}-${d}`;
            let checked = completions[h.id] && completions[h.id][key];
            tbody += `<td class="day-cell">
                <div class="sheet-chk ${checked?'checked':''}" data-hid="${h.id}" data-key="${key}"></div>
            </td>`;
        }
        tbody += `</tr>`;
    });
    document.getElementById('sheetBody').innerHTML = tbody;

    document.querySelectorAll('.habit-input').forEach(inp => {
        inp.addEventListener('change', function() {
            let id = parseInt(this.getAttribute('data-id'));
            let h = habits.find(x => x.id === id);
            if(h) { h.name = this.value; saveData(); }
        });
    });
    document.querySelectorAll('.goal-input').forEach(inp => {
        inp.addEventListener('change', function() {
            let id = parseInt(this.getAttribute('data-id'));
            let h = habits.find(x => x.id === id);
            if(h) { h.goal = parseInt(this.value)||0; saveData(); }
        });
    });
    document.querySelectorAll('.sheet-chk').forEach(chk => {
        chk.addEventListener('click', function() {
            let hid = this.getAttribute('data-hid');
            let key = this.getAttribute('data-key');
            if(!completions[hid]) completions[hid] = {};
            completions[hid][key] = !completions[hid][key];
            
            if(completions[hid][key]) this.classList.add('checked');
            else this.classList.remove('checked');
            saveData();
            renderCharts();
        });
    });
}

function renderCharts() {
    Chart.defaults.font.family = "'Roboto', sans-serif";
    Chart.defaults.color = '#7c8a99';
    
    let days = getDaysInMonth();
    let labels = []; let percentages = [];
    let totComp = 0; let totPoss = habits.length * days;

    for(let d=1; d<=days; d++) {
        labels.push(d);
        let key = `${currentYear}-${currentMonth}-${d}`;
        let c = 0;
        habits.forEach(h => { if(completions[h.id] && completions[h.id][key]) c++; });
        totComp += c;
        percentages.push(habits.length ? Math.round((c/habits.length)*100) : 0);
    }

    if(areaChart) {
        areaChart.data.datasets[0].data = percentages;
        areaChart.update();
    } else {
        const ctx1 = document.getElementById('areaChart').getContext('2d');
        areaChart = new Chart(ctx1, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    data: percentages, fill: 'start', backgroundColor: 'rgba(100, 134, 166, 0.4)',
                    borderColor: '#6486a6', borderWidth: 2, pointBackgroundColor: '#6486a6', pointRadius: 3, tension: 0.1
                }]
            },
            options: {
                responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } },
                scales: { 
                    x: { display: true, ticks: { display: false }, grid: { display: false }, offset: false }, 
                    y: { min: 0, max: 100, ticks: { stepSize: 25, callback: v=>v+'%' }, grid: { color: '#eaedf2' } } 
                },
                layout: { padding: 0 }
            }
        });
    }

    let weeks = [];
    let cwdArr = [];
    for(let d=1; d<=days; d++) {
        cwdArr.push(d);
        if(cwdArr.length === 7 || d === days) {
            weeks.push(cwdArr);
            cwdArr = [];
        }
    }

    let wContainer = document.getElementById('weeklyChartsContainer');
    let wHtml = '';
    
    if(window.weekChartsArr && window.weekChartsArr.length > 0) { 
        window.weekChartsArr.forEach(c => c.destroy()); 
    }
    window.weekChartsArr = [];
    
    weeks.forEach((weekDays, i) => {
        let isBlue = (i % 2 === 0);
        let headerColor = isBlue ? '#dae3ed' : '#eef2f6';
        let borderStr = (i === weeks.length - 1) ? 'none' : '1px solid #dcdcdc';
        
        wHtml += `
        <div style="flex: 0 0 ${weekDays.length * CELL_DAY_WIDTH}px; border-right: ${borderStr}; box-sizing: border-box; display:flex; flex-direction:column; position:relative; min-width:0;">
            <div style="background: ${headerColor}; font-size:12px; font-weight:bold; color:#1e293b; text-align:center; padding:5px; opacity: 0.9; border-bottom: 1px solid #dcdcdc;">WEEK ${i+1}</div>
            <div style="height: 80px; width: 100%; position:relative; margin-top: 10px;">
                <canvas id="weekChart_${i}"></canvas>
            </div>
            <div id="weekStats_${i}" style="text-align:center; font-size:12px; font-weight:bold; color:#556; margin-top:auto; padding-bottom:10px;"></div>
        </div>`;
    });
    wContainer.innerHTML = wHtml;

    weeks.forEach((weekDays, i) => {
        let wCounts = [];
        let wTotComp = 0;
        let wTotPoss = habits.length * weekDays.length;

        weekDays.forEach(d => {
            let key = `${currentYear}-${currentMonth}-${d}`;
            let c = 0;
            habits.forEach(h => { if(completions[h.id] && completions[h.id][key]) c++; });
            wCounts.push(c);
            wTotComp += c;
        });

        let pct = wTotPoss ? Math.round((wTotComp/wTotPoss)*100) : 0;
        document.getElementById(`weekStats_${i}`).innerHTML = `${wTotComp}/${wTotPoss}<br><span style="color:#6486a6">${pct}%</span>`;

        let ctxW = document.getElementById(`weekChart_${i}`).getContext('2d');
        window.weekChartsArr.push(new Chart(ctxW, {
            type: 'bar',
            data: {
                labels: weekDays,
                datasets: [{
                    data: wCounts,
                    backgroundColor: '#6486a6',
                    barPercentage: 0.8,
                    categoryPercentage: 0.8
                }]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                plugins: { legend: { display: false }, tooltip: { enabled: false } },
                scales: { x: { display: false, offset: true }, y: { min: 0, max: habits.length, display: false } },
                layout: { padding: 0 }
            }
        }));
    });

    if(donutChart) {
        donutChart.data.datasets[0].data = [totComp, Math.max(0, totPoss-totComp)];
        donutChart.update();
    } else {
        const ctx3 = document.getElementById('donutChart').getContext('2d');
        donutChart = new Chart(ctx3, {
            type: 'doughnut',
            data: { labels: ['Completed', 'Pending'], datasets: [{ data: [totComp, Math.max(0, totPoss-totComp)], backgroundColor: ['#6486a6', '#e2e8ed'], borderWidth: 0, cutout: '75%' }] },
            options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }
        });
    }
    
    let donutPt = totPoss ? 100 - Math.round((totComp/totPoss)*100) : 100;
    document.getElementById('donutText').innerHTML = `<div style="text-align:center;"><div style="font-size:12px; font-weight:normal; color:#888; margin-bottom:-5px;">LEFT</div><br>${donutPt}%</div>`;

    let ul = document.getElementById('topHabitsList');
    ul.innerHTML = '';
    habits.forEach((h, i) => { ul.innerHTML += `<li><div class="num">${i+1}</div><div style="font-weight:600;">${h.name}</div></li>`; });
}
