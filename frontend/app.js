const API_BASE = 'http://localhost:5000/api';

const modal = document.getElementById('modal');
const form = document.getElementById('requestForm');
const newRequestBtn = document.getElementById('newRequestBtn');
const cancelBtn = document.getElementById('cancelBtn');
const statusFilter = document.getElementById('statusFilter');
const requestsBody = document.getElementById('requestsBody');

function formatDate(dateStr) {
    if (!dateStr) return '';
    return dateStr.replace(/(\d{4}-\d{2}-\d{2}).*/, '$1');
}

function statusClass(status) {
    switch (status) {
        case 'Open': return 'open';
        case 'In Progress': return 'in-progress';
        case 'Resolved': return 'resolved';
        default: return '';
    }
}

function renderRequests(requests) {
    requestsBody.innerHTML = '';

    if (!requests || requests.length === 0) {
        requestsBody.innerHTML = '<tr><td colspan="6" class="empty-message">No requests found.</td></tr>';
        return;
    }

    for (const req of requests) {
        const tr = document.createElement('tr');

        const nextActions = [];
        if (req.status === 'Open') {
            nextActions.push({ label: 'In Progress', status: 'In Progress' });
        } else if (req.status === 'In Progress') {
            nextActions.push({ label: 'Resolve', status: 'Resolved' });
        } else if (req.status === 'Resolved') {
            nextActions.push({ label: 'Reopen', status: 'Open' });
        }

        tr.innerHTML = `
            <td>${req.id}</td>
            <td>${escapeHtml(req.title)}</td>
            <td>${escapeHtml(req.category)}</td>
            <td><span class="status-badge ${statusClass(req.status)}">${escapeHtml(req.status)}</span></td>
            <td>${formatDate(req.created_at)}</td>
            <td></td>
        `;

        const actionsTd = tr.querySelector('td:last-child');
        for (const action of nextActions) {
            const btn = document.createElement('button');
            btn.className = 'action-btn';
            btn.textContent = action.label;
            btn.addEventListener('click', () => updateRequest(req.id, action.status));
            actionsTd.appendChild(btn);
        }

        requestsBody.appendChild(tr);
    }
}

const entityMap = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
function escapeHtml(str) {
    if (typeof str !== 'string') return '';
    return str.replace(/[&<>"']/g, ch => entityMap[ch]);
}

async function fetchRequests(status) {
    try {
        const url = status ? `${API_BASE}/requests?status=${encodeURIComponent(status)}` : `${API_BASE}/requests`;
        const res = await fetch(url);
        if (!res.ok) throw new Error(`Server error: ${res.status}`);
        const data = await res.json();
        renderRequests(data);
    } catch (err) {
        console.error('Fetch error:', err);
        requestsBody.innerHTML = `<tr><td colspan="6" class="empty-message">Error loading requests. Is the backend running on port 5000?</td></tr>`;
    }
}

async function createRequest(title, description, category) {
    try {
        const res = await fetch(`${API_BASE}/requests`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title, description, category }),
        });
        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || 'Failed to create request');
        }
        closeModal();
        fetchRequests(statusFilter.value);
    } catch (err) {
        console.error('Create error:', err);
        alert('Failed to create request: ' + err.message);
    }
}

async function updateRequest(id, newStatus) {
    try {
        const res = await fetch(`${API_BASE}/requests/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: newStatus }),
        });
        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || 'Failed to update request');
        }
        fetchRequests(statusFilter.value);
    } catch (err) {
        console.error('Update error:', err);
        alert('Failed to update request: ' + err.message);
    }
}

function openModal() {
    modal.classList.add('active');
}

function closeModal() {
    modal.classList.remove('active');
    form.reset();
}

newRequestBtn.addEventListener('click', openModal);

cancelBtn.addEventListener('click', closeModal);

modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
});

form.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = document.getElementById('title').value.trim();
    const description = document.getElementById('description').value.trim();
    const category = document.getElementById('category').value;
    if (title && description && category) {
        createRequest(title, description, category);
    }
});

statusFilter.addEventListener('change', () => {
    fetchRequests(statusFilter.value);
});

document.addEventListener('DOMContentLoaded', () => {
    fetchRequests('');
});
