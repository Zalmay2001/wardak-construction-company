// ============================================
// PROJECTS - Full SaaS Module
// ============================================
let allProjects = [];
let filteredProjects = [];
let currentPage = 1;
const ITEMS_PER_PAGE = 9;
let selectedProjects = new Set();
let editingProjectId = null;

function initProjects() {
    loadProjects();
}

async function loadProjects(silent = false) {
    const container = document.getElementById("projectsContainer");
    if (!container) return;

    if (!silent) {
        container.innerHTML = '<div class="skeleton"></div>';
    }

    try {
        const data = await apiRequest('/projects');
        allProjects = data.data || [];
        updateProjectStats();
        filterProjects();
        if (!silent) {
            showToast('Projects loaded successfully', 'success');
        }
    } catch (error) {
        console.error(error);
        if (!silent) {
            container.innerHTML = `
                <div class="error-state" style="grid-column: 1/-1;">
                    <p>❌ Failed to load projects</p>
                    <button class="btn btn-primary" onclick="loadProjects()">Retry</button>
                </div>
            `;
            showToast('Failed to load projects', 'error');
        }
    }
}

function updateProjectStats() {
    const total = allProjects.length;
    const totalEl = document.getElementById("totalProjects");
    if (totalEl) totalEl.textContent = total;

    const inProgress = allProjects.filter(p => p.status !== 'completed' && p.status !== 'Completed').length;
    const inProgressEl = document.getElementById("inProgressProjects");
    if (inProgressEl) inProgressEl.textContent = inProgress;

    const completed = allProjects.filter(p => p.status === 'completed' || p.status === 'Completed').length;
    const completedEl = document.getElementById("completedProjects");
    if (completedEl) completedEl.textContent = completed;

    const today = new Date();
    const monthAgo = new Date(today);
    monthAgo.setMonth(monthAgo.getMonth() - 1);
    const monthCount = allProjects.filter(p => new Date(p.createdAt) >= monthAgo).length;
    const monthEl = document.getElementById("monthProjects");
    if (monthEl) monthEl.textContent = monthCount;
}

function filterProjects() {
    const searchTerm = document.getElementById("searchInput")?.value?.toLowerCase()?.trim() || '';
    filteredProjects = allProjects.filter(item => {
        if (searchTerm) {
            const searchable = `${item.title} ${item.description} ${item.location || ''} ${item.status || ''}`.toLowerCase();
            if (!searchable.includes(searchTerm)) return false;
        }
        return true;
    });
    currentPage = 1;
    renderProjects();
}

function renderProjects() {
    const container = document.getElementById("projectsContainer");
    if (!container) return;

    if (!filteredProjects.length) {
        container.innerHTML = `
            <div class="empty-state" style="grid-column: 1/-1;">
                <h3>📭 No projects found</h3>
                <p>Try adjusting your search or add a new project.</p>
            </div>
        `;
        const pagination = document.getElementById("pagination");
        if (pagination) pagination.style.display = 'none';
        return;
    }

    const totalPages = Math.ceil(filteredProjects.length / ITEMS_PER_PAGE);
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    const end = start + ITEMS_PER_PAGE;
    const pageItems = filteredProjects.slice(start, end);

    const pagination = document.getElementById("pagination");
    if (pagination) {
        pagination.style.display = 'flex';
        document.getElementById("pageInfo").textContent = `Page ${currentPage} of ${totalPages} (${filteredProjects.length} total)`;
        document.getElementById("prevPage").disabled = currentPage === 1;
        document.getElementById("nextPage").disabled = currentPage === totalPages;
    }

    container.innerHTML = '';
    pageItems.forEach(item => {
        const isSelected = selectedProjects.has(item._id);
        const card = document.createElement('div');
        card.className = `project-card ${isSelected ? 'selected' : ''}`;

        const statusColors = {
            'completed': '#27ae60',
            'in-progress': '#f59e0b',
            'planning': '#3b82f6',
            'on-hold': '#ef4444',
            'Completed': '#27ae60',
            'In Progress': '#f59e0b',
            'Planning': '#3b82f6',
            'On Hold': '#ef4444'
        };
        const statusColor = statusColors[item.status] || '#6b7280';

        const imageHtml = item.image 
            ? `<img src="${item.image}" alt="${item.title}" onerror="this.style.display='none'">` 
            : '🏗️';

        card.innerHTML = `
            <div class="card-checkbox">
                <input type="checkbox" 
                       ${isSelected ? 'checked' : ''} 
                       onclick="event.stopPropagation(); toggleSelectProject('${item._id}')">
            </div>
            <div class="project-image">${imageHtml}</div>
            <div class="project-content">
                <h3>${item.title || 'Untitled'}</h3>
                <p>${item.description || ''}</p>
                <div class="project-meta">
                    <span>📍 ${item.location || 'N/A'}</span>
                    <span class="project-status" style="background:${statusColor}; color:white; padding:2px 12px; border-radius:12px; font-size:12px; font-weight:600;">
                        ${item.status || 'Unknown'}
                    </span>
                </div>
                <div class="card-meta">
                    <span>📅 ${new Date(item.createdAt).toLocaleDateString()}</span>
                </div>
            </div>
            <div class="card-actions">
                <button class="btn btn-sm btn-secondary" onclick="openEditProjectModal('${item._id}')">✏️ Edit</button>
                <button class="btn btn-sm btn-danger" onclick="deleteProject('${item._id}')">🗑️</button>
            </div>
        `;
        container.appendChild(card);
    });

    updateBulkActions();
}

function changePage(direction) {
    const totalPages = Math.ceil(filteredProjects.length / ITEMS_PER_PAGE);
    if (direction === 'prev' && currentPage > 1) currentPage--;
    if (direction === 'next' && currentPage < totalPages) currentPage++;
    renderProjects();
    const container = document.getElementById("projectsContainer");
    if (container) container.scrollTop = 0;
}

async function deleteProject(id) {
    if (!confirm('Delete this project permanently?')) return;
    try {
        await apiRequest(`/projects/${id}`, 'DELETE');
        showToast('Project deleted', 'success');
        selectedProjects.delete(id);
        loadProjects();
    } catch (error) {
        showToast('Delete failed', 'error');
    }
}

// ============================================
// BULK ACTIONS
// ============================================
function toggleSelectProject(id) {
    if (selectedProjects.has(id)) {
        selectedProjects.delete(id);
    } else {
        selectedProjects.add(id);
    }
    renderProjects();
}

function clearSelection() {
    selectedProjects.clear();
    renderProjects();
}

function updateBulkActions() {
    const bulkActions = document.getElementById("bulkActions");
    const count = document.getElementById("selectedCount");
    if (selectedProjects.size > 0) {
        bulkActions.style.display = 'flex';
        count.textContent = selectedProjects.size;
    } else {
        bulkActions.style.display = 'none';
    }
}

async function bulkDeleteProjects() {
    if (selectedProjects.size === 0) return;
    if (!confirm(`Delete ${selectedProjects.size} projects permanently?`)) return;

    try {
        const promises = Array.from(selectedProjects).map(id =>
            apiRequest(`/projects/${id}`, 'DELETE')
        );
        await Promise.all(promises);
        showToast(`${selectedProjects.size} projects deleted`, 'success');
        clearSelection();
        loadProjects();
    } catch (error) {
        showToast('Bulk delete failed', 'error');
    }
}

// ============================================
// ADD / EDIT MODAL
// ============================================
function openAddProjectModal() {
    editingProjectId = null;
    document.getElementById("modalTitle").textContent = "Add Project";
    document.getElementById("editProjectId").value = "";
    document.getElementById("formProjectTitle").value = "";
    document.getElementById("formProjectDescription").value = "";
    document.getElementById("formProjectLocation").value = "";
    document.getElementById("formProjectStatus").value = "planning";
    document.getElementById("formProjectImage").value = "";
    document.getElementById("projectImagePreview").innerHTML = "";
    document.getElementById("projectModal").style.display = "flex";
}

function openEditProjectModal(id) {
    const item = allProjects.find(p => p._id === id);
    if (!item) return;

    editingProjectId = id;
    document.getElementById("modalTitle").textContent = "Edit Project";
    document.getElementById("editProjectId").value = id;
    document.getElementById("formProjectTitle").value = item.title || '';
    document.getElementById("formProjectDescription").value = item.description || '';
    document.getElementById("formProjectLocation").value = item.location || '';
    document.getElementById("formProjectStatus").value = item.status || 'planning';
    document.getElementById("formProjectImage").value = "";

    const preview = document.getElementById("projectImagePreview");
    if (item.image) {
        preview.innerHTML = `<img src="${item.image}" alt="current" style="max-width:100px; border-radius:8px;">`;
    } else {
        preview.innerHTML = '';
    }

    document.getElementById("projectModal").style.display = "flex";
}

function closeProjectModal() {
    document.getElementById("projectModal").style.display = "none";
}

async function saveProject(event) {
    event.preventDefault();

    const id = document.getElementById("editProjectId").value;
    const title = document.getElementById("formProjectTitle").value.trim();
    const description = document.getElementById("formProjectDescription").value.trim();
    const location = document.getElementById("formProjectLocation").value.trim();
    const status = document.getElementById("formProjectStatus").value;
    const imageFile = document.getElementById("formProjectImage").files[0];

    if (!title) {
        showToast('Title is required', 'warning');
        return;
    }

    const formData = new FormData();
    formData.append('title', title);
    formData.append('description', description);
    formData.append('location', location);
    formData.append('status', status);
    if (imageFile) formData.append('image', imageFile);

    const method = id ? 'PUT' : 'POST';
    const url = id ? `/projects/${id}` : '/projects';

    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_URL}${url}`, {
            method,
            headers: { 'Authorization': `Bearer ${token}` },
            body: formData
        });

        const data = await response.json();

        if (!response.ok) {
            showToast(data.message || 'Save failed', 'error');
            return;
        }

        showToast(id ? 'Project updated' : 'Project added', 'success');
        closeProjectModal();
        loadProjects();
    } catch (error) {
        console.error(error);
        showToast('Save failed', 'error');
    }
}

function refreshProjects() {
    loadProjects();
}

// Close modal on outside click
window.addEventListener('click', function(e) {
    const modal = document.getElementById('projectModal');
    if (e.target === modal) {
        closeProjectModal();
    }
});