// ============================================
// STATE MANAGEMENT
// ============================================
let currentContactId = null;
let allContacts = [];
let filteredContacts = [];
let currentPage = 1;
const ITEMS_PER_PAGE = 10;
let selectedContacts = new Set();
let sortField = 'createdAt';
let sortOrder = 'desc';

// ============================================
// INITIALIZATION
// ============================================
function initContacts() {
    loadContacts();
    setupEventListeners();
    startAutoRefresh();
}

function setupEventListeners() {
    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        if (e.ctrlKey && e.key === 'r') {
            e.preventDefault();
            refreshContacts();
        }
        if (e.key === 'Escape') {
            clearSelection();
        }
    });
}

// ============================================
// AUTO-REFRESH (Real-time simulation)
// ============================================
let refreshInterval = null;

function startAutoRefresh() {
    if (refreshInterval) clearInterval(refreshInterval);
    refreshInterval = setInterval(() => {
        // Only refresh if tab is visible
        if (!document.hidden) {
            loadContacts(true);
        }
    }, 30000); // Every 30 seconds
}

function stopAutoRefresh() {
    if (refreshInterval) {
        clearInterval(refreshInterval);
        refreshInterval = null;
    }
}

// ============================================
// LOAD CONTACTS (with caching)
// ============================================
async function loadContacts(silent = false) {
    const container = document.getElementById("contactsContainer");
    if (!container) return;

    if (!silent) {
        container.innerHTML = "<div class='skeleton'></div>";
    }

    try {
        const res = await apiRequest("/contacts");
        allContacts = res.data || [];
        
        // Sort by date (newest first)
        allContacts.sort((a, b) => {
            return new Date(b.createdAt) - new Date(a.createdAt);
        });

        updateStatistics();
        filterContacts();
        
        if (!silent) {
            showToast('Contacts refreshed successfully', 'success');
        }

    } catch (err) {
        console.error(err);
        if (!silent) {
            container.innerHTML = `
                <div class="error-state">
                    <p>❌ Failed to load contacts</p>
                    <button class="btn btn-primary" onclick="loadContacts()">Retry</button>
                </div>
            `;
            showToast('Failed to load contacts', 'error');
        }
    }
}

// ============================================
// UPDATE STATISTICS
// ============================================
function updateStatistics() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const weekAgo = new Date(today);
    weekAgo.setDate(weekAgo.getDate() - 7);

    const monthAgo = new Date(today);
    monthAgo.setMonth(monthAgo.getMonth() - 1);

    const todayCount = allContacts.filter(c => new Date(c.createdAt) >= today).length;
    const weekCount = allContacts.filter(c => new Date(c.createdAt) >= weekAgo).length;
    const monthCount = allContacts.filter(c => new Date(c.createdAt) >= monthAgo).length;
    const unreadCount = allContacts.filter(c => !c.isRead).length;

    document.getElementById("totalContacts").textContent = allContacts.length;
    document.getElementById("unreadContacts").textContent = unreadCount;
    document.getElementById("todayContacts").textContent = todayCount;
    document.getElementById("monthContacts").textContent = monthCount;
}

// ============================================
// FILTER & SEARCH
// ============================================
function filterContacts() {
    const searchTerm = document.getElementById("searchContact").value.toLowerCase().trim();
    const statusFilter = document.getElementById("filterStatus").value;
    const dateFilter = document.getElementById("filterDate").value;

    filteredContacts = allContacts.filter(contact => {
        // Search filter
        if (searchTerm) {
            const searchable = `${contact.name} ${contact.email} ${contact.message} ${contact.phone || ''}`.toLowerCase();
            if (!searchable.includes(searchTerm)) return false;
        }

        // Status filter
        if (statusFilter === 'unread' && contact.isRead) return false;
        if (statusFilter === 'read' && !contact.isRead) return false;

        // Date filter
        if (dateFilter !== 'all') {
            const date = new Date(contact.createdAt);
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            if (dateFilter === 'today' && date < today) return false;
            if (dateFilter === 'week') {
                const weekAgo = new Date(today);
                weekAgo.setDate(weekAgo.getDate() - 7);
                if (date < weekAgo) return false;
            }
            if (dateFilter === 'month') {
                const monthAgo = new Date(today);
                monthAgo.setMonth(monthAgo.getMonth() - 1);
                if (date < monthAgo) return false;
            }
        }

        return true;
    });

    currentPage = 1;
    renderContacts();
}

// ============================================
// RENDER CONTACTS (with pagination)
// ============================================
function renderContacts() {
    const container = document.getElementById("contactsContainer");
    if (!container) return;

    if (!filteredContacts.length) {
        container.innerHTML = `
            <div class="empty-state">
                <h3>📭 No messages found</h3>
                <p>Try adjusting your filters or search terms.</p>
            </div>
        `;
        document.getElementById("pagination").style.display = 'none';
        return;
    }

    // Pagination
    const totalPages = Math.ceil(filteredContacts.length / ITEMS_PER_PAGE);
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    const end = start + ITEMS_PER_PAGE;
    const pageContacts = filteredContacts.slice(start, end);

    // Update pagination UI
    document.getElementById("pagination").style.display = 'flex';
    document.getElementById("pageInfo").textContent = `Page ${currentPage} of ${totalPages} (${filteredContacts.length} total)`;
    document.getElementById("prevPage").disabled = currentPage === 1;
    document.getElementById("nextPage").disabled = currentPage === totalPages;

    // Render contacts
    container.innerHTML = '';
    
    pageContacts.forEach(contact => {
        const div = document.createElement("div");
        const isSelected = selectedContacts.has(contact._id);
        const isUnread = !contact.isRead;
        
        div.className = `contact-item ${isUnread ? 'unread' : ''} ${isSelected ? 'selected' : ''}`;
        div.dataset.id = contact._id;

        // Format date
        const date = new Date(contact.createdAt);
        const formattedDate = date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });

        div.innerHTML = `
            <div class="contact-checkbox">
                <input type="checkbox" 
                       ${isSelected ? 'checked' : ''} 
                       onclick="event.stopPropagation(); toggleSelectContact('${contact._id}')">
            </div>
            <div class="contact-avatar">
                ${contact.name ? contact.name.charAt(0).toUpperCase() : '?'}
            </div>
            <div class="contact-info">
                <div class="contact-name">
                    ${contact.name || "Unknown"}
                    ${isUnread ? '<span class="badge unread-badge">New</span>' : ''}
                </div>
                <div class="contact-email">${contact.email || ""}</div>
                <div class="contact-preview">
                    ${(contact.message || "").substring(0, 70)}${contact.message?.length > 70 ? '...' : ''}
                </div>
                <div class="contact-meta">
                    <span class="contact-date">📅 ${formattedDate}</span>
                    ${contact.phone ? `<span class="contact-phone">📞 ${contact.phone}</span>` : ''}
                </div>
            </div>
        `;

        div.addEventListener("click", (e) => {
            // Don't open if clicking checkbox
            if (e.target.type === 'checkbox') return;
            openContact(contact);
        });

        container.appendChild(div);
    });

    updateBulkActions();
}

// ============================================
// PAGINATION
// ============================================
function changePage(direction) {
    const totalPages = Math.ceil(filteredContacts.length / ITEMS_PER_PAGE);
    
    if (direction === 'prev' && currentPage > 1) {
        currentPage--;
    } else if (direction === 'next' && currentPage < totalPages) {
        currentPage++;
    }
    
    renderContacts();
    // Scroll to top of contacts list
    document.getElementById("contactsContainer").scrollTop = 0;
}

// ============================================
// OPEN CONTACT (with auto-mark-read)
// ============================================
async function openContact(contact) {
    currentContactId = contact._id;
    
    // Mark as read
    if (!contact.isRead) {
        await markAsRead(contact._id);
        contact.isRead = true;
        // Refresh the list to update unread badges
        renderContacts();
        updateStatistics();
    }

    const details = document.getElementById("contactDetails");
    if (!details) return;

    const date = new Date(contact.createdAt);
    const formattedDate = date.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });

    details.innerHTML = `
        <div class="message-header">
            <div class="message-sender">
                <div class="sender-avatar">${contact.name ? contact.name.charAt(0).toUpperCase() : '?'}</div>
                <div>
                    <h2>${contact.name || "Unknown"}</h2>
                    <p>📧 ${contact.email || ""}</p>
                    ${contact.phone ? `<p>📞 ${contact.phone}</p>` : ''}
                    <p class="message-date">📅 ${formattedDate}</p>
                </div>
            </div>
            <div class="message-actions">
                <button class="btn btn-secondary btn-sm" onclick="replyToContact()">✉️ Reply</button>
                <button class="btn btn-danger btn-sm" onclick="deleteContact()">🗑️ Delete</button>
            </div>
        </div>
        <hr>
        <div class="message-body">
            ${contact.message || "No message content"}
        </div>
        ${contact.subject ? `<div class="message-subject"><strong>Subject:</strong> ${contact.subject}</div>` : ''}
    `;
}

// ============================================
// MARK AS READ
// ============================================
async function markAsRead(id) {
    try {
        await apiRequest(`/contacts/${id}`, "PUT", { isRead: true });
    } catch (err) {
        console.error(err);
        showToast('Failed to mark as read', 'error');
    }
}

// ============================================
// DELETE CONTACT
// ============================================
async function deleteContact() {
    if (!currentContactId) return;
    if (!confirm("Are you sure you want to delete this message? This action cannot be undone.")) return;

    try {
        await apiRequest(`/contacts/${currentContactId}`, "DELETE");
        currentContactId = null;
        selectedContacts.delete(currentContactId);
        
        const details = document.getElementById("contactDetails");
        if (details) {
            details.innerHTML = `
                <div class="empty-state">
                    <h3>🗑️ Message deleted</h3>
                    <p>Select another contact from the inbox.</p>
                </div>
            `;
        }

        showToast('Contact deleted successfully', 'success');
        loadContacts();

    } catch (err) {
        console.error(err);
        showToast('Failed to delete contact', 'error');
    }
}

// ============================================
// SELECT / DESELECT CONTACTS
// ============================================
function toggleSelectContact(id) {
    if (selectedContacts.has(id)) {
        selectedContacts.delete(id);
    } else {
        selectedContacts.add(id);
    }
    renderContacts();
}

function selectAllContacts() {
    const visibleIds = filteredContacts
        .slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE)
        .map(c => c._id);
    
    const allSelected = visibleIds.every(id => selectedContacts.has(id));
    
    if (allSelected) {
        visibleIds.forEach(id => selectedContacts.delete(id));
    } else {
        visibleIds.forEach(id => selectedContacts.add(id));
    }
    
    renderContacts();
}

function clearSelection() {
    selectedContacts.clear();
    renderContacts();
}

function updateBulkActions() {
    const bulkActions = document.getElementById("bulkActions");
    const count = document.getElementById("selectedCount");
    
    if (selectedContacts.size > 0) {
        bulkActions.style.display = 'flex';
        count.textContent = selectedContacts.size;
    } else {
        bulkActions.style.display = 'none';
    }
}

// ============================================
// BULK ACTIONS
// ============================================
async function bulkMarkAsRead() {
    if (selectedContacts.size === 0) return;
    if (!confirm(`Mark ${selectedContacts.size} messages as read?`)) return;

    try {
        const promises = Array.from(selectedContacts).map(id =>
            apiRequest(`/contacts/${id}`, "PUT", { isRead: true })
        );
        await Promise.all(promises);
        
        showToast(`${selectedContacts.size} messages marked as read`, 'success');
        clearSelection();
        loadContacts();
    } catch (err) {
        console.error(err);
        showToast('Failed to mark messages as read', 'error');
    }
}

async function bulkDelete() {
    if (selectedContacts.size === 0) return;
    if (!confirm(`Are you sure you want to permanently delete ${selectedContacts.size} messages?`)) return;

    try {
        const promises = Array.from(selectedContacts).map(id =>
            apiRequest(`/contacts/${id}`, "DELETE")
        );
        await Promise.all(promises);
        
        showToast(`${selectedContacts.size} messages deleted`, 'success');
        clearSelection();
        
        const details = document.getElementById("contactDetails");
        if (details) {
            details.innerHTML = `
                <div class="empty-state">
                    <h3>🗑️ Messages deleted</h3>
                    <p>Select another contact from the inbox.</p>
                </div>
            `;
        }
        
        loadContacts();
    } catch (err) {
        console.error(err);
        showToast('Failed to delete messages', 'error');
    }
}

// ============================================
// EXPORT CSV
// ============================================
function exportCSV() {
    if (!allContacts.length) {
        showToast('No contacts to export', 'warning');
        return;
    }

    // Create CSV header
    const headers = ['Name', 'Email', 'Phone', 'Message', 'Subject', 'Date', 'Status'];
    const rows = allContacts.map(contact => [
        contact.name || '',
        contact.email || '',
        contact.phone || '',
        (contact.message || '').replace(/,/g, ' '),
        contact.subject || '',
        new Date(contact.createdAt).toLocaleDateString(),
        contact.isRead ? 'Read' : 'Unread'
    ]);

    const csvContent = [
        headers.join(','),
        ...rows.map(row => row.join(','))
    ].join('\n');

    // Download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `contacts_export_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);

    showToast('Contacts exported successfully', 'success');
}

// ============================================
// REPLY TO CONTACT (opens email client)
// ============================================
function replyToContact() {
    if (!currentContactId) return;
    const contact = allContacts.find(c => c._id === currentContactId);
    if (!contact) return;

    window.location.href = `mailto:${contact.email}?subject=Re: ${contact.subject || 'Your inquiry'}`;
    showToast('Email client opened', 'info');
}

// ============================================
// MARK ALL AS READ
// ============================================
async function markAllAsRead() {
    if (!allContacts.length) {
        showToast('No contacts to mark', 'warning');
        return;
    }

    const unread = allContacts.filter(c => !c.isRead);
    if (!unread.length) {
        showToast('All messages are already read', 'info');
        return;
    }

    if (!confirm(`Mark all ${unread.length} unread messages as read?`)) return;

    try {
        const promises = unread.map(c =>
            apiRequest(`/contacts/${c._id}`, "PUT", { isRead: true })
        );
        await Promise.all(promises);
        
        showToast('All messages marked as read', 'success');
        loadContacts();
    } catch (err) {
        console.error(err);
        showToast('Failed to mark all as read', 'error');
    }
}

// ============================================
// REFRESH
// ============================================
function refreshContacts() {
    loadContacts();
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
// CLEANUP (when leaving page)
// ============================================
window.addEventListener('beforeunload', () => {
    stopAutoRefresh();
});