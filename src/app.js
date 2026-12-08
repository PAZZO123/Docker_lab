const API = 'api.php';
const fields = ['reg_number', 'full_name', 'email', 'department', 'year'];
const $ = (id) => document.getElementById(id);

let students = [];        // all students from the database
let sortKey = 'full_name';
let sortAsc = true;
let chart = null;
let deleteId = null;

// =========================================================
// 1. Talk to the API
// =========================================================
async function request(method, url, data) {
    const options = { method: method, headers: { 'Content-Type': 'application/json' } };
    if (data) {
        options.body = JSON.stringify(data);
    }
    const response = await fetch(url, options);
    const json = await response.json();
    if (!response.ok) {
        throw new Error(json.error || 'Something went wrong.');
    }
    return json;
}

// =========================================================
// 2. Small helpers
// =========================================================
function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, c => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[c]);
}

function initials(name) {
    return name.split(' ')
        .filter(word => word !== '')
        .slice(0, 2)
        .map(word => word[0].toUpperCase())
        .join('');
}

function colorFor(text) {
    let hash = 0;
    for (const ch of text) {
        hash = ch.charCodeAt(0) + ((hash << 5) - hash);
    }
    return `hsl(${Math.abs(hash) % 360}, 65%, 50%)`;
}

function countByDepartment() {
    const counts = {};
    students.forEach(s => {
        counts[s.department] = (counts[s.department] || 0) + 1;
    });
    return counts;
}

// =========================================================
// 3. READ: load all students, then refresh every part
// =========================================================
async function loadStudents() {
    if (students.length === 0) {
        $('rows').innerHTML = `<tr><td colspan="5" class="state">
            <i class="fa-solid fa-spinner fa-spin"></i>Loading students...</td></tr>`;
    }
    try {
        students = await request('GET', API);
        updateStats();
        updateDepartments();
        updateChart();
        render();
    } catch (err) {
        $('rows').innerHTML = `<tr><td colspan="5" class="state error">
            <i class="fa-solid fa-circle-exclamation"></i>${escapeHtml(err.message)}</td></tr>`;
    }
}

// =========================================================
// 4. Search + filters + sorting
// =========================================================
function visibleStudents() {
    const query = $('search').value.toLowerCase();
    const dept = $('deptFilter').value;
    const year = $('yearFilter').value;

    return students
        .filter(s => `${s.full_name} ${s.reg_number} ${s.email} ${s.department}`.toLowerCase().includes(query))
        .filter(s => dept === '' || s.department === dept)
        .filter(s => year === '' || String(s.year) === year)
        .sort((a, b) => {
            const result = sortKey === 'year'
                ? Number(a.year) - Number(b.year)
                : String(a[sortKey]).localeCompare(String(b[sortKey]));
            return sortAsc ? result : -result;
        });
}

// =========================================================
// 5. Draw the table
// =========================================================
function render() {
    const list = visibleStudents();
    $('count').textContent = `Showing ${list.length} of ${students.length} students`;

    if (list.length === 0) {
        $('rows').innerHTML = `<tr><td colspan="5" class="state">
            <i class="fa-regular fa-folder-open"></i>No students match your search.</td></tr>`;
        return;
    }

    $('rows').innerHTML = list.map(s => `
        <tr>
            <td>
                <div class="person">
                    <div class="avatar" style="background:${colorFor(s.full_name)}">${escapeHtml(initials(s.full_name))}</div>
                    <div>
                        <div class="name">${escapeHtml(s.full_name)}</div>
                        <div class="email">${escapeHtml(s.email)}</div>
                    </div>
                </div>
            </td>
            <td class="mono">${escapeHtml(s.reg_number)}</td>
            <td><span class="chip">${escapeHtml(s.department)}</span></td>
            <td><span class="badge year-${Number(s.year)}">Year ${Number(s.year)}</span></td>
            <td class="right">
                <button class="icon-btn" title="Edit" onclick="openForm(${s.id})">
                    <i class="fa-solid fa-pen"></i>
                </button>
                <button class="icon-btn danger" title="Delete" onclick="askDelete(${s.id})">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

// =========================================================
// 6. Stat cards (with count-up animation)
// =========================================================
function animateNumber(element, target, decimals = 0) {
    const start = Number(element.textContent) || 0;
    const startTime = performance.now();

    function step(now) {
        const progress = Math.min((now - startTime) / 600, 1);
        element.textContent = (start + (target - start) * progress).toFixed(decimals);
        if (progress < 1) {
            requestAnimationFrame(step);
        }
    }
    requestAnimationFrame(step);
}

function updateStats() {
    const counts = countByDepartment();
    const names = Object.keys(counts);
    const totalYears = students.reduce((sum, s) => sum + Number(s.year), 0);
    const average = students.length > 0 ? totalYears / students.length : 0;
    const largest = [...names].sort((a, b) => counts[b] - counts[a])[0] || '-';

    animateNumber($('statTotal'), students.length);
    animateNumber($('statDepts'), names.length);
    animateNumber($('statAvg'), average, 1);
    $('statTop').textContent = largest;
    $('statTop').title = largest;
}

// =========================================================
// 7. Department filter + autocomplete list
// =========================================================
function updateDepartments() {
    const current = $('deptFilter').value;
    const names = Object.keys(countByDepartment()).sort();

    $('deptFilter').innerHTML = '<option value="">All departments</option>' +
        names.map(d => `<option>${escapeHtml(d)}</option>`).join('');
    $('deptFilter').value = names.includes(current) ? current : '';

    $('deptList').innerHTML = names.map(d => `<option value="${escapeHtml(d)}">`).join('');
}

// =========================================================
// 8. Doughnut chart (click a slice to filter)
// =========================================================
function updateChart() {
    if (typeof Chart === 'undefined') {
        return;   // chart library not loaded (no internet)
    }
    const counts = countByDepartment();
    const labels = Object.keys(counts);
    const dark = document.documentElement.dataset.theme === 'dark';

    if (chart) {
        chart.destroy();
    }
    chart = new Chart($('deptChart'), {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: Object.values(counts),
                backgroundColor: labels.map(colorFor),
                borderWidth: 0,
                hoverOffset: 12
            }]
        },
        options: {
            cutout: '65%',
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: dark ? '#cbd5e1' : '#475569', usePointStyle: true }
                }
            },
            onClick: (event, elements) => {
                if (elements.length > 0) {
                    $('deptFilter').value = labels[elements[0].index];
                    render();
                }
            }
        }
    });
}

// =========================================================
// 9. CREATE / UPDATE: the pop-up form
// =========================================================
function openForm(id) {
    $('studentForm').reset();
    $('formError').textContent = '';
    const student = students.find(s => Number(s.id) === id);

    $('formTitle').textContent = student ? 'Edit student' : 'Add student';
    $('studentId').value = student ? student.id : '';
    if (student) {
        fields.forEach(f => $(f).value = student[f]);
    }
    $('modal').showModal();
}

$('studentForm').addEventListener('submit', async (event) => {
    event.preventDefault();

    const data = {};
    fields.forEach(f => data[f] = $(f).value.trim());
    const id = $('studentId').value;
    $('saveBtn').disabled = true;

    try {
        const result = id
            ? await request('PUT', `${API}?id=${id}`, data)
            : await request('POST', API, data);
        $('modal').close();
        showToast(result.message, 'success');
        await loadStudents();
    } catch (err) {
        $('formError').textContent = err.message;
        $('studentForm').classList.add('shake');
        setTimeout(() => $('studentForm').classList.remove('shake'), 400);
    } finally {
        $('saveBtn').disabled = false;
    }
});

// =========================================================
// 10. DELETE: custom confirmation pop-up
// =========================================================
function askDelete(id) {
    const student = students.find(s => Number(s.id) === id);
    deleteId = id;
    $('confirmText').textContent =
        `${student.full_name} (${student.reg_number}) will be permanently removed.`;
    $('confirmModal').showModal();
}

$('confirmDelete').addEventListener('click', async () => {
    $('confirmModal').close();
    try {
        const result = await request('DELETE', `${API}?id=${deleteId}`);
        showToast(result.message, 'success');
        await loadStudents();
    } catch (err) {
        showToast(err.message, 'error');
    }
});

// =========================================================
// 11. Toast messages (they stack)
// =========================================================
function showToast(message, type = 'success') {
    const icon = type === 'success' ? 'fa-circle-check' : 'fa-circle-exclamation';
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<i class="fa-solid ${icon}"></i><span>${escapeHtml(message)}</span>`;
    $('toasts').appendChild(toast);

    setTimeout(() => toast.classList.add('hide'), 3000);
    setTimeout(() => toast.remove(), 3400);
}

// =========================================================
// 12. Export the visible students to CSV
// =========================================================
$('exportBtn').addEventListener('click', () => {
    const table = [fields, ...visibleStudents().map(s => fields.map(f => s[f]))];
    const csv = table
        .map(row => row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(','))
        .join('\n');

    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    link.download = 'students.csv';
    link.click();
    showToast('CSV file downloaded.', 'success');
});

// =========================================================
// 13. Dark mode (remembered in the browser)
// =========================================================
function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    $('themeBtn').innerHTML = theme === 'dark'
        ? '<i class="fa-solid fa-sun"></i>'
        : '<i class="fa-solid fa-moon"></i>';
    localStorage.setItem('theme', theme);
    updateChart();
}

$('themeBtn').addEventListener('click', () => {
    setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
});

// =========================================================
// 14. Other events: search, filters, sorting, buttons, keyboard
// =========================================================
$('search').addEventListener('input', render);
$('deptFilter').addEventListener('change', render);
$('yearFilter').addEventListener('change', render);
$('addBtn').addEventListener('click', () => openForm());

document.querySelectorAll('[data-close]').forEach(button => {
    button.addEventListener('click', () => button.closest('dialog').close());
});

document.querySelectorAll('th[data-sort]').forEach(th => {
    th.addEventListener('click', () => {
        const key = th.dataset.sort;
        sortAsc = sortKey === key ? !sortAsc : true;
        sortKey = key;
        document.querySelectorAll('th[data-sort] i').forEach(i => i.className = 'fa-solid fa-sort');
        th.querySelector('i').className = sortAsc ? 'fa-solid fa-sort-up' : 'fa-solid fa-sort-down';
        render();
    });
});

document.addEventListener('keydown', (event) => {
    const typing = ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName);
    if (event.key === '/' && !typing) {
        event.preventDefault();
        $('search').focus();
    }
});

// =========================================================
// 15. Start the app
// =========================================================
for (let y = 1; y <= 6; y++) {
    $('year').add(new Option(`Year ${y}`, y));
    $('yearFilter').add(new Option(`Year ${y}`, y));
}
setTheme(localStorage.getItem('theme') || 'light');
updateDepartments();
loadStudents();