// ============================================
// USER MANAGEMENT - Full SaaS Module
// ============================================

// ✅ BACKEND URL CONFIGURATION
const BACKEND_URL = 'http://localhost:5000';

let allUsers = [];
let filteredUsers = [];
let currentPage = 1;
const ITEMS_PER_PAGE = 10;
let selectedUsers = new Set();
let editingUserId = null;

// ============================================
// IMAGE URL HELPER
// ============================================
function getImageUrl(imagePath) {
    if (!imagePath) return null;
    if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
        return imagePath;
    }
    return `${BACKEND_URL}${imagePath}`;
}

// ============================================
// INITIALIZE
// ============================================
function initUsers() {
    loadUsers();
}

// ============================================
// LOAD USERS
// ============================================
async function loadUsers(silent = false) {
    const container = document.getElementById("usersContainer");
    if (!container) return;

    if (!silent) {
        container.innerHTML = '<tr><td colspan="7"><div class="skeleton"></div></td></tr>';
    }

    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${BACKEND_URL}/api/users?page=1&limit=100`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            if (response.status === 401) {
                localStorage.removeItem('token');
                window.location.href = 'login.html';
                return;
            }
            throw new Error('Failed to load users');
        }

        const data = await response.json();
        allUsers = data.data || [];
        updateUserStats();
        filterUsers();
        
        if (!silent) {
            showToast('Users loaded successfully', 'success');
        }
    } catch (error) {
        console.error('Error loading users:', error);
        if (!silent) {
            container.innerHTML = `
                <tr><td colspan="7" class="error-state">
                    <p>❌ ${error.message || 'Failed to load users'}</p>
                    <button class="btn btn-primary" onclick="loadUsers()">Retry</button>
                </td></tr>
            `;
            showToast('Failed to load users: ' + (error.message || 'Unknown error'), 'error');
        }
    }
}

// ============================================
// UPDATE STATISTICS
// ============================================
function updateUserStats() {
    const total = allUsers.length;
    document.getElementById("totalUsers").textContent = total;

    const admins = allUsers.filter(u => u.role === 'admin').length;
    document.getElementById("adminCount").textContent = admins;

    const superAdmins = allUsers.filter(u => u.role === 'superadmin').length;
    document.getElementById("superAdminCount").textContent = superAdmins;

    const active = allUsers.filter(u => u.isActive !== false).length;
    document.getElementById("activeUsers").textContent = active;
}

// ============================================
// FILTER USERS
// ============================================
function filterUsers() {
    const searchTerm = document.getElementById("searchInput")?.value?.toLowerCase()?.trim() || '';
    const roleFilter = document.getElementById("filterRole")?.value || 'all';
    const statusFilter = document.getElementById("filterStatus")?.value || 'all';

    filteredUsers = allUsers.filter(user => {
        if (searchTerm) {
            const searchable = `${user.name} ${user.email}`.toLowerCase();
            if (!searchable.includes(searchTerm)) return false;
        }
        if (roleFilter !== 'all' && user.role !== roleFilter) return false;
        if (statusFilter === 'active' && user.isActive === false) return false;
        if (statusFilter === 'inactive' && user.isActive !== false) return false;
        return true;
    });

    currentPage = 1;
    renderUsers();
}

// ============================================
// RENDER USERS
// ============================================
function renderUsers() {
    const container = document.getElementById("usersContainer");
    if (!container) return;

    if (!filteredUsers.length) {
        container.innerHTML = `
            <tr><td colspan="7" class="empty-state">
                <h3>📭 No users found</h3>
                <p>Try adjusting your search or add a new user.</p>
            </td></tr>
        `;
        document.getElementById("pagination").style.display = 'none';
        return;
    }

    const totalPages = Math.ceil(filteredUsers.length / ITEMS_PER_PAGE);
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    const end = start + ITEMS_PER_PAGE;
    const pageItems = filteredUsers.slice(start, end);

    document.getElementById("pagination").style.display = 'flex';
    document.getElementById("pageInfo").textContent = `Page ${currentPage} of ${totalPages} (${filteredUsers.length} total)`;
    document.getElementById("prevPage").disabled = currentPage === 1;
    document.getElementById("nextPage").disabled = currentPage === totalPages;

    container.innerHTML = '';

    pageItems.forEach(user => {
        const isSelected = selectedUsers.has(user._id);
        const initial = user.name ? user.name.charAt(0).toUpperCase() : '?';
        
        // ✅ FIXED: Get full image URL
        const imagePath = user.profileImage || user.image || null;
        const fullImageUrl = getImageUrl(imagePath);

        let avatarHtml;
        if (fullImageUrl) {
            avatarHtml = `<img src="${fullImageUrl}" alt="${user.name}" onerror="this.style.display='none'; this.parentElement.textContent='${initial}'">`;
        } else {
            avatarHtml = initial;
        }

        const statusColor = user.isActive !== false ? '#27ae60' : '#ef4444';
        const statusText = user.isActive !== false ? 'Active' : 'Inactive';

        const roleMap = {
            'superadmin': 'Super Admin',
            'admin': 'Admin',
            'user': 'User'
        };

        const roleClass = user.role === 'superadmin' ? 'badge-danger' : 
                         user.role === 'admin' ? 'badge-warning' : 'badge-primary';

        const tr = document.createElement('tr');
        tr.className = isSelected ? 'selected-row' : '';
        tr.innerHTML = `
            <td><input type="checkbox" ${isSelected ? 'checked' : ''} onchange="toggleSelect('${user._id}')"></td>
            <td>
                <div class="user-avatar">
                    <div class="avatar-circle">${avatarHtml}</div>
                    <span class="user-name">${user.name || 'Unknown'}</span>
                </div>
            </td>
            <td>${user.email || 'No email'}</td>
            <td><span class="badge ${roleClass}">${roleMap[user.role] || user.role}</span></td>
            <td><span class="status-badge" style="background:${statusColor}">${statusText}</span></td>
            <td>${user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}</td>
            <td>
                <button class="btn btn-sm btn-secondary" onclick="openEditUserModal('${user._id}')">✏️</button>
                <button class="btn btn-sm btn-danger" onclick="deleteUser('${user._id}')">🗑️</button>
            </td>
        `;
        container.appendChild(tr);
    });

    updateBulkActions();
}

// ============================================
// PAGINATION
// ============================================
function changePage(direction) {
    const totalPages = Math.ceil(filteredUsers.length / ITEMS_PER_PAGE);
    if (direction === 'prev' && currentPage > 1) currentPage--;
    if (direction === 'next' && currentPage < totalPages) currentPage++;
    renderUsers();
}

// ============================================
// SELECT / DESELECT
// ============================================
function toggleSelect(id) {
    if (selectedUsers.has(id)) {
        selectedUsers.delete(id);
    } else {
        selectedUsers.add(id);
    }
    renderUsers();
}

function toggleSelectAll() {
    const checked = document.getElementById('selectAll').checked;
    const visibleIds = filteredUsers
        .slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE)
        .map(u => u._id);

    if (checked) {
        visibleIds.forEach(id => selectedUsers.add(id));
    } else {
        visibleIds.forEach(id => selectedUsers.delete(id));
    }
    renderUsers();
}

function clearSelection() {
    selectedUsers.clear();
    document.getElementById('selectAll').checked = false;
    renderUsers();
}

function updateBulkActions() {
    const bulkActions = document.getElementById("bulkActions");
    const count = document.getElementById("selectedCount");
    if (selectedUsers.size > 0) {
        bulkActions.style.display = 'flex';
        count.textContent = selectedUsers.size;
    } else {
        bulkActions.style.display = 'none';
    }
}

// ============================================
// DELETE USER
// ============================================
async function deleteUser(id) {
    if (!confirm('Delete this user permanently? This action cannot be undone.')) return;
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${BACKEND_URL}/api/users/${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) throw new Error('Delete failed');
        
        showToast('User deleted successfully', 'success');
        selectedUsers.delete(id);
        await loadUsers();
    } catch (error) {
        console.error('Delete error:', error);
        showToast('Delete failed', 'error');
    }
}

async function bulkDeleteUsers() {
    if (selectedUsers.size === 0) return;
    if (!confirm(`Delete ${selectedUsers.size} users permanently? This cannot be undone.`)) return;

    try {
        const token = localStorage.getItem('token');
        const promises = Array.from(selectedUsers).map(id =>
            fetch(`${BACKEND_URL}/api/users/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            })
        );
        await Promise.all(promises);
        showToast(`${selectedUsers.size} users deleted`, 'success');
        clearSelection();
        await loadUsers();
    } catch (error) {
        console.error('Bulk delete error:', error);
        showToast('Bulk delete failed', 'error');
    }
}

// ============================================
// ADD / EDIT USER MODAL
// ============================================
function openAddUserModal() {
    editingUserId = null;
    document.getElementById("modalTitle").textContent = "Add New User";
    document.getElementById("editUserId").value = "";
    document.getElementById("formName").value = "";
    document.getElementById("formEmail").value = "";
    document.getElementById("formPassword").value = "";
    document.getElementById("formPassword").required = true;
    document.getElementById("passwordGroup").style.display = 'block';
    document.getElementById("formRole").value = "user";
    document.getElementById("formStatus").value = "true";
    document.getElementById("userModal").style.display = "flex";
}

function openEditUserModal(id) {
    const user = allUsers.find(u => u._id === id);
    if (!user) return;

    editingUserId = id;
    document.getElementById("modalTitle").textContent = "Edit User";
    document.getElementById("editUserId").value = id;
    document.getElementById("formName").value = user.name || '';
    document.getElementById("formEmail").value = user.email || '';
    document.getElementById("formPassword").value = '';
    document.getElementById("formPassword").required = false;
    document.getElementById("passwordGroup").style.display = 'none';
    document.getElementById("formRole").value = user.role || 'user';
    document.getElementById("formStatus").value = user.isActive !== false ? 'true' : 'false';
    document.getElementById("userModal").style.display = "flex";
}

function closeUserModal() {
    document.getElementById("userModal").style.display = "none";
}

// ============================================
// SAVE USER (Create or Update)
// ============================================
async function saveUser(event) {
    event.preventDefault();

    const id = document.getElementById("editUserId").value;
    const name = document.getElementById("formName").value.trim();
    const email = document.getElementById("formEmail").value.trim();
    const password = document.getElementById("formPassword").value;
    const role = document.getElementById("formRole").value;
    const isActive = document.getElementById("formStatus").value === 'true';

    if (!name || !email) {
        showToast('Name and email are required', 'warning');
        return;
    }

    if (!id && (!password || password.length < 6)) {
        showToast('Password must be at least 6 characters', 'warning');
        return;
    }

    const payload = { name, email, role, isActive };
    if (password) payload.password = password;

    try {
        const token = localStorage.getItem('token');
        const url = id ? `${BACKEND_URL}/api/users/${id}` : `${BACKEND_URL}/api/users`;
        const method = id ? 'PUT' : 'POST';

        const response = await fetch(url, {
            method: method,
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        const data = await response.json();

        if (!response.ok) {
            showToast(data.message || 'Save failed', 'error');
            return;
        }

        showToast(id ? 'User updated successfully' : 'User created successfully', 'success');
        closeUserModal();
        await loadUsers();
    } catch (error) {
        console.error('Save error:', error);
        showToast('Save failed', 'error');
    }
}

// ============================================
// REFRESH
// ============================================
function refreshUsers() {
    loadUsers();
}

// ============================================
// CLOSE MODAL ON OUTSIDE CLICK
// ============================================
window.addEventListener('click', function(e) {
    const modal = document.getElementById('userModal');
    if (e.target === modal) {
        closeUserModal();
    }
});

// ============================================
// EXPOSE FUNCTIONS GLOBALLY
// ============================================
window.initUsers = initUsers;
window.loadUsers = loadUsers;
window.filterUsers = filterUsers;
window.renderUsers = renderUsers;
window.changePage = changePage;
window.toggleSelect = toggleSelect;
window.toggleSelectAll = toggleSelectAll;
window.clearSelection = clearSelection;
window.deleteUser = deleteUser;
window.bulkDeleteUsers = bulkDeleteUsers;
window.openAddUserModal = openAddUserModal;
window.openEditUserModal = openEditUserModal;
window.closeUserModal = closeUserModal;
window.saveUser = saveUser;
window.refreshUsers = refreshUsers;