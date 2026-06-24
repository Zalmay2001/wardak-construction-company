// ============================================
// SERVICES - Full SaaS Module
// ============================================
let allServices = [];
let filteredServices = [];
let currentPage = 1;
const ITEMS_PER_PAGE = 9;
let selectedServices = new Set();
let editingServiceId = null;

function initServices() {
    loadServices();
}

async function loadServices(silent = false) {
    const container = document.getElementById("servicesContainer");
    if (!container) return;

    if (!silent) {
        container.innerHTML = '<div class="skeleton"></div>';
    }

    try {
        const data = await apiRequest('/services');
        allServices = data.data || [];
        updateServiceStats();
        filterServices();
        if (!silent) {
            showToast('Services loaded successfully', 'success');
        }
    } catch (error) {
        console.error(error);
        if (!silent) {
            container.innerHTML = `
                <div class="error-state" style="grid-column: 1/-1;">
                    <p>❌ Failed to load services</p>
                    <button class="btn btn-primary" onclick="loadServices()">Retry</button>
                </div>
            `;
            showToast('Failed to load services', 'error');
        }
    }
}

function updateServiceStats() {
    const total = allServices.length;
    const totalEl = document.getElementById("totalServices");
    if (totalEl) totalEl.textContent = total;

    const active = allServices.filter(s => s.isActive !== false).length;
    const activeEl = document.getElementById("activeServices");
    if (activeEl) activeEl.textContent = active;

    const today = new Date();
    const monthAgo = new Date(today);
    monthAgo.setMonth(monthAgo.getMonth() - 1);
    const monthCount = allServices.filter(s => new Date(s.createdAt) >= monthAgo).length;
    const monthEl = document.getElementById("monthServices");
    if (monthEl) monthEl.textContent = monthCount;
}

function filterServices() {
    const searchTerm = document.getElementById("searchInput")?.value?.toLowerCase()?.trim() || '';
    filteredServices = allServices.filter(item => {
        if (searchTerm) {
            const searchable = `${item.title} ${item.description} ${item.category || ''}`.toLowerCase();
            if (!searchable.includes(searchTerm)) return false;
        }
        return true;
    });
    currentPage = 1;
    renderServices();
}

function renderServices() {
    const container = document.getElementById("servicesContainer");
    if (!container) return;

    if (!filteredServices.length) {
        container.innerHTML = `
            <div class="empty-state" style="grid-column: 1/-1;">
                <h3>📭 No services found</h3>
                <p>Try adjusting your search or add a new service.</p>
            </div>
        `;
        const pagination = document.getElementById("pagination");
        if (pagination) pagination.style.display = 'none';
        return;
    }

    const totalPages = Math.ceil(filteredServices.length / ITEMS_PER_PAGE);
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    const end = start + ITEMS_PER_PAGE;
    const pageItems = filteredServices.slice(start, end);

    const pagination = document.getElementById("pagination");
    if (pagination) {
        pagination.style.display = 'flex';
        document.getElementById("pageInfo").textContent = `Page ${currentPage} of ${totalPages} (${filteredServices.length} total)`;
        document.getElementById("prevPage").disabled = currentPage === 1;
        document.getElementById("nextPage").disabled = currentPage === totalPages;
    }

    container.innerHTML = '';
    pageItems.forEach(item => {
        const isSelected = selectedServices.has(item._id);
        const card = document.createElement('div');
        card.className = `service-card ${isSelected ? 'selected' : ''}`;
        
        const imageHtml = item.image 
            ? `<img src="${item.image}" alt="${item.title}" style="width:100%; height:120px; object-fit:cover; border-radius:8px;">`
            : '';

        card.innerHTML = `
            <div class="card-checkbox">
                <input type="checkbox" 
                       ${isSelected ? 'checked' : ''} 
                       onclick="event.stopPropagation(); toggleSelectService('${item._id}')">
            </div>
            ${item.image ? `<div class="service-image">${imageHtml}</div>` : `<div class="service-icon">🛠️</div>`}
            <h3>${item.title || 'Untitled'}</h3>
            <p>${item.description || ''}</p>
            <div class="card-meta">
                <span>📅 ${new Date(item.createdAt).toLocaleDateString()}</span>
                ${item.category ? `<span>📂 ${item.category}</span>` : ''}
                ${item.isActive !== false ? '<span class="badge badge-success">Active</span>' : '<span class="badge badge-danger">Inactive</span>'}
            </div>
            <div class="card-actions">
                <button class="btn btn-sm btn-secondary" onclick="openEditServiceModal('${item._id}')">✏️ Edit</button>
                <button class="btn btn-sm btn-danger" onclick="deleteService('${item._id}')">🗑️</button>
            </div>
        `;
        container.appendChild(card);
    });

    updateBulkActions();
}

function changePage(direction) {
    const totalPages = Math.ceil(filteredServices.length / ITEMS_PER_PAGE);
    if (direction === 'prev' && currentPage > 1) currentPage--;
    if (direction === 'next' && currentPage < totalPages) currentPage++;
    renderServices();
    const container = document.getElementById("servicesContainer");
    if (container) container.scrollTop = 0;
}

async function deleteService(id) {
    if (!confirm('Delete this service permanently?')) return;
    try {
        await apiRequest(`/services/${id}`, 'DELETE');
        showToast('Service deleted', 'success');
        selectedServices.delete(id);
        loadServices();
    } catch (error) {
        showToast('Delete failed', 'error');
    }
}

// ============================================
// BULK ACTIONS
// ============================================
function toggleSelectService(id) {
    if (selectedServices.has(id)) {
        selectedServices.delete(id);
    } else {
        selectedServices.add(id);
    }
    renderServices();
}

function clearSelection() {
    selectedServices.clear();
    renderServices();
}

function updateBulkActions() {
    const bulkActions = document.getElementById("bulkActions");
    const count = document.getElementById("selectedCount");
    if (selectedServices.size > 0) {
        bulkActions.style.display = 'flex';
        count.textContent = selectedServices.size;
    } else {
        bulkActions.style.display = 'none';
    }
}

async function bulkDeleteServices() {
    if (selectedServices.size === 0) return;
    if (!confirm(`Delete ${selectedServices.size} services permanently?`)) return;

    try {
        const promises = Array.from(selectedServices).map(id =>
            apiRequest(`/services/${id}`, 'DELETE')
        );
        await Promise.all(promises);
        showToast(`${selectedServices.size} services deleted`, 'success');
        clearSelection();
        loadServices();
    } catch (error) {
        showToast('Bulk delete failed', 'error');
    }
}

// ============================================
// ADD / EDIT MODAL
// ============================================
function openAddServiceModal() {
    editingServiceId = null;
    document.getElementById("modalTitle").textContent = "Add Service";
    document.getElementById("editServiceId").value = "";
    document.getElementById("formServiceTitle").value = "";
    document.getElementById("formServiceDescription").value = "";
    document.getElementById("formServiceCategory").value = "";
    document.getElementById("formServiceImage").value = "";
    document.getElementById("serviceImagePreview").innerHTML = "";
    document.getElementById("serviceModal").style.display = "flex";
}

function openEditServiceModal(id) {
    const item = allServices.find(s => s._id === id);
    if (!item) return;

    editingServiceId = id;
    document.getElementById("modalTitle").textContent = "Edit Service";
    document.getElementById("editServiceId").value = id;
    document.getElementById("formServiceTitle").value = item.title || '';
    document.getElementById("formServiceDescription").value = item.description || '';
    document.getElementById("formServiceCategory").value = item.category || '';
    document.getElementById("formServiceImage").value = "";

    const preview = document.getElementById("serviceImagePreview");
    if (item.image) {
        preview.innerHTML = `<img src="${item.image}" alt="current" style="max-width:100px; border-radius:8px;">`;
    } else {
        preview.innerHTML = '';
    }

    document.getElementById("serviceModal").style.display = "flex";
}

function closeServiceModal() {
    document.getElementById("serviceModal").style.display = "none";
}

async function saveService(event) {
    event.preventDefault();

    const id = document.getElementById("editServiceId").value;
    const title = document.getElementById("formServiceTitle").value.trim();
    const description = document.getElementById("formServiceDescription").value.trim();
    const category = document.getElementById("formServiceCategory").value.trim();
    const imageFile = document.getElementById("formServiceImage").files[0];

    if (!title) {
        showToast('Title is required', 'warning');
        return;
    }

    const formData = new FormData();
    formData.append('title', title);
    formData.append('description', description);
    formData.append('category', category);
    if (imageFile) formData.append('image', imageFile);

    const method = id ? 'PUT' : 'POST';
    const url = id ? `/services/${id}` : '/services';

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

        showToast(id ? 'Service updated' : 'Service added', 'success');
        closeServiceModal();
        loadServices();
    } catch (error) {
        console.error(error);
        showToast('Save failed', 'error');
    }
}

function refreshServices() {
    loadServices();
}

// Close modal on outside click
window.addEventListener('click', function(e) {
    const modal = document.getElementById('serviceModal');
    if (e.target === modal) {
        closeServiceModal();
    }
});