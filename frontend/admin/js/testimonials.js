// ============================================
// STATE MANAGEMENT
// ============================================
let allTestimonials = [];
let filteredTestimonials = [];
let currentPage = 1;
const ITEMS_PER_PAGE = 9; // 3 columns × 3 rows
let selectedTestimonials = new Set();
let editingId = null;

// ============================================
// INITIALIZATION
// ============================================
function initTestimonials() {
    loadTestimonials();
}

// ============================================
// LOAD TESTIMONIALS (with API pagination support)
// ============================================
async function loadTestimonials(silent = false) {
    const container = document.getElementById("testimonialsContainer");
    if (!container) return;

    if (!silent) {
        container.innerHTML = '<div class="skeleton"></div>';
    }

    try {
        const token = localStorage.getItem("token");
        // Use API pagination: page=1&limit=100 (we'll handle client-side filtering)
        // But better to fetch all and filter client-side for smooth UX
        const res = await fetch(`${API_URL}/testimonials?page=1&limit=100`, {
            headers: { Authorization: `Bearer ${token}` }
        });

        const data = await res.json();
        allTestimonials = data.data || [];

        updateStatistics();
        filterTestimonials();

        if (!silent) {
            showToast('Testimonials loaded successfully', 'success');
        }

    } catch (error) {
        console.error(error);
        if (!silent) {
            container.innerHTML = `
                <div class="error-state">
                    <p>❌ Failed to load testimonials</p>
                    <button class="btn btn-primary" onclick="loadTestimonials()">Retry</button>
                </div>
            `;
            showToast('Failed to load testimonials', 'error');
        }
    }
}

// ============================================
// UPDATE STATISTICS
// ============================================
function updateStatistics() {
    const total = allTestimonials.length;
    const withImage = allTestimonials.filter(t => t.image && t.image.trim() !== '').length;
    const withoutImage = total - withImage;

    const today = new Date();
    const monthAgo = new Date(today);
    monthAgo.setMonth(monthAgo.getMonth() - 1);

    const monthCount = allTestimonials.filter(t => {
        const d = new Date(t.createdAt);
        return d >= monthAgo;
    }).length;

    document.getElementById("totalTestimonials").textContent = total;
    document.getElementById("withImageCount").textContent = withImage;
    document.getElementById("withoutImageCount").textContent = withoutImage;
    document.getElementById("monthTestimonials").textContent = monthCount;
}

// ============================================
// FILTER TESTIMONIALS
// ============================================
function filterTestimonials() {
    const searchTerm = document.getElementById("searchInput").value.toLowerCase().trim();
    const imageFilter = document.getElementById("filterImage").value;

    filteredTestimonials = allTestimonials.filter(item => {
        // Search
        if (searchTerm) {
            const searchable = `${item.name} ${item.position} ${item.message}`.toLowerCase();
            if (!searchable.includes(searchTerm)) return false;
        }

        // Image filter
        if (imageFilter === 'with-image' && !item.image) return false;
        if (imageFilter === 'without-image' && item.image) return false;

        return true;
    });

    currentPage = 1;
    renderTestimonials();
}

// ============================================
// RENDER TESTIMONIALS (Grid + Pagination)
// ============================================
function renderTestimonials() {
    const container = document.getElementById("testimonialsContainer");
    if (!container) return;

    if (!filteredTestimonials.length) {
        container.innerHTML = `
            <div class="empty-state" style="grid-column: 1/-1;">
                <h3>📭 No testimonials found</h3>
                <p>Try adjusting your search or add a new testimonial.</p>
            </div>
        `;
        document.getElementById("pagination").style.display = 'none';
        return;
    }

    // Pagination
    const totalPages = Math.ceil(filteredTestimonials.length / ITEMS_PER_PAGE);
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    const end = start + ITEMS_PER_PAGE;
    const pageItems = filteredTestimonials.slice(start, end);

    document.getElementById("pagination").style.display = 'flex';
    document.getElementById("pageInfo").textContent = `Page ${currentPage} of ${totalPages} (${filteredTestimonials.length} total)`;
    document.getElementById("prevPage").disabled = currentPage === 1;
    document.getElementById("nextPage").disabled = currentPage === totalPages;

    container.innerHTML = '';

    pageItems.forEach(item => {
        const isSelected = selectedTestimonials.has(item._id);
        const card = document.createElement('div');
        card.className = `testimonial-card ${isSelected ? 'selected' : ''}`;

        const imageHtml = item.image
            ? `<img src="${item.image}" alt="${item.name}" onerror="this.style.display='none'">`
            : `<div class="no-image">📷</div>`;

        card.innerHTML = `
            <div class="card-checkbox">
                <input type="checkbox" 
                       ${isSelected ? 'checked' : ''} 
                       onclick="event.stopPropagation(); toggleSelect('${item._id}')">
            </div>
            <div class="testimonial-image">
                ${imageHtml}
            </div>
            <div class="testimonial-content">
                <h3>${item.name}</h3>
                <p class="position">${item.position || ''}</p>
                <p class="message">${item.message}</p>
                <div class="card-meta">
                    <span>📅 ${new Date(item.createdAt).toLocaleDateString()}</span>
                </div>
                <div class="card-actions">
                    <button class="btn btn-sm btn-secondary" onclick="openEditModal('${item._id}')">✏️ Edit</button>
                    <button class="btn btn-sm btn-danger" onclick="deleteTestimonial('${item._id}')">🗑️</button>
                </div>
            </div>
        `;

        container.appendChild(card);
    });

    updateBulkActions();
}

// ============================================
// PAGINATION
// ============================================
function changePage(direction) {
    const totalPages = Math.ceil(filteredTestimonials.length / ITEMS_PER_PAGE);
    if (direction === 'prev' && currentPage > 1) currentPage--;
    if (direction === 'next' && currentPage < totalPages) currentPage++;
    renderTestimonials();
    document.getElementById("testimonialsContainer").scrollTop = 0;
}

// ============================================
// SELECT / DESELECT
// ============================================
function toggleSelect(id) {
    if (selectedTestimonials.has(id)) {
        selectedTestimonials.delete(id);
    } else {
        selectedTestimonials.add(id);
    }
    renderTestimonials();
}

function clearSelection() {
    selectedTestimonials.clear();
    renderTestimonials();
}

function updateBulkActions() {
    const bulkActions = document.getElementById("bulkActions");
    const count = document.getElementById("selectedCount");
    if (selectedTestimonials.size > 0) {
        bulkActions.style.display = 'flex';
        count.textContent = selectedTestimonials.size;
    } else {
        bulkActions.style.display = 'none';
    }
}

// ============================================
// BULK DELETE
// ============================================
async function bulkDelete() {
    if (selectedTestimonials.size === 0) return;
    if (!confirm(`Delete ${selectedTestimonials.size} testimonials permanently?`)) return;

    try {
        const token = localStorage.getItem("token");
        const promises = Array.from(selectedTestimonials).map(id =>
            fetch(`${API_URL}/testimonials/${id}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` }
            })
        );
        await Promise.all(promises);

        showToast(`${selectedTestimonials.size} testimonials deleted`, 'success');
        clearSelection();
        loadTestimonials();
    } catch (error) {
        console.error(error);
        showToast('Bulk delete failed', 'error');
    }
}

// ============================================
// DELETE SINGLE
// ============================================
async function deleteTestimonial(id) {
    if (!confirm("Delete this testimonial permanently?")) return;

    try {
        const token = localStorage.getItem("token");
        const res = await fetch(`${API_URL}/testimonials/${id}`, {
            method: "DELETE",
            headers: { Authorization: `Bearer ${token}` }
        });

        if (!res.ok) {
            const data = await res.json();
            showToast(data.message || 'Delete failed', 'error');
            return;
        }

        showToast('Testimonial deleted', 'success');
        selectedTestimonials.delete(id);
        loadTestimonials();
    } catch (error) {
        console.error(error);
        showToast('Delete failed', 'error');
    }
}

// ============================================
// OPEN ADD MODAL
// ============================================
function openAddModal() {
    editingId = null;
    document.getElementById("modalTitle").textContent = "Add Testimonial";
    document.getElementById("editId").value = "";
    document.getElementById("formName").value = "";
    document.getElementById("formPosition").value = "";
    document.getElementById("formMessage").value = "";
    document.getElementById("formImage").value = "";
    document.getElementById("imagePreview").innerHTML = "";
    document.getElementById("testimonialModal").style.display = "flex";
}

// ============================================
// OPEN EDIT MODAL
// ============================================
function openEditModal(id) {
    const item = allTestimonials.find(t => t._id === id);
    if (!item) return;

    editingId = id;
    document.getElementById("modalTitle").textContent = "Edit Testimonial";
    document.getElementById("editId").value = id;
    document.getElementById("formName").value = item.name || '';
    document.getElementById("formPosition").value = item.position || '';
    document.getElementById("formMessage").value = item.message || '';
    document.getElementById("formImage").value = "";

    const preview = document.getElementById("imagePreview");
    if (item.image) {
        preview.innerHTML = `<img src="${item.image}" alt="current" style="max-width:100px; border-radius:8px;">`;
    } else {
        preview.innerHTML = '';
    }

    document.getElementById("testimonialModal").style.display = "flex";
}

// ============================================
// CLOSE MODAL
// ============================================
function closeModal() {
    document.getElementById("testimonialModal").style.display = "none";
}

// ============================================
// SAVE TESTIMONIAL (Create or Update)
// ============================================
async function saveTestimonial(event) {
    event.preventDefault();

    const id = document.getElementById("editId").value;
    const name = document.getElementById("formName").value.trim();
    const position = document.getElementById("formPosition").value.trim();
    const message = document.getElementById("formMessage").value.trim();
    const imageFile = document.getElementById("formImage").files[0];

    if (!name || !message) {
        showToast('Name and Message are required', 'warning');
        return;
    }

    const formData = new FormData();
    formData.append('name', name);
    formData.append('position', position);
    formData.append('message', message);
    if (imageFile) formData.append('image', imageFile);

    const token = localStorage.getItem("token");
    const method = id ? 'PUT' : 'POST';
    const url = id ? `${API_URL}/testimonials/${id}` : `${API_URL}/testimonials`;

    try {
        const res = await fetch(url, {
            method,
            headers: { Authorization: `Bearer ${token}` },
            body: formData
        });

        const data = await res.json();

        if (!res.ok) {
            showToast(data.message || 'Save failed', 'error');
            return;
        }

        showToast(id ? 'Testimonial updated' : 'Testimonial added', 'success');
        closeModal();
        loadTestimonials();
    } catch (error) {
        console.error(error);
        showToast('Save failed', 'error');
    }
}

// ============================================
// REFRESH
// ============================================
function refreshTestimonials() {
    loadTestimonials();
}

// ============================================
// TOAST NOTIFICATIONS
// ============================================
function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    if (!toast) return;

    toast.textContent = message;
    toast.className = `toast ${type}`;
    toast.style.display = 'block';

    clearTimeout(toast._timeout);
    toast._timeout = setTimeout(() => {
        toast.style.display = 'none';
    }, 3000);
}

// ============================================
// CLOSE MODAL ON OUTSIDE CLICK
// ============================================
window.addEventListener('click', function(e) {
    const modal = document.getElementById('testimonialModal');
    if (e.target === modal) {
        closeModal();
    }
});