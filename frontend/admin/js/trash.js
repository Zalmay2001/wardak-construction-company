// ================================================================
// TRASH MANAGEMENT – Full CRUD for soft‑deleted items
// ================================================================

const API_BASE = 'http://localhost:5000/api';
let token = localStorage.getItem('token') || '';
let currentModule = 'services';
let trashData = [];

// ================================================================
// DOM References
// ================================================================
const tabs = document.querySelectorAll('.tab');
const contentEl = document.getElementById('trashContent');
const emptyBtn = document.getElementById('emptyTrashBtn');
const totalSpan = document.getElementById('totalCount');
const toast = document.getElementById('toast');

// ================================================================
// Helpers
// ================================================================
function getAuthHeaders() {
    return {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
    };
}

function showToast(message, type = 'success') {
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    clearTimeout(toast._timeout);
    toast._timeout = setTimeout(() => {
        toast.classList.remove('show');
    }, 3500);
}

function formatDate(dateStr) {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

function getDisplayFields(module, item) {
    switch (module) {
        case 'projects':
            return { 
                title: item.title || 'Untitled', 
                subtitle: item.category || 'Uncategorized', 
                detail: item.location || '' 
            };
        case 'services':
            return { 
                title: item.title || 'Untitled', 
                subtitle: item.active ? 'Active' : 'Inactive', 
                detail: item.description?.slice(0, 60) || '' 
            };
        case 'testimonials':
            return { 
                title: item.name || 'Anonymous', 
                subtitle: item.position || '', 
                detail: item.message?.slice(0, 60) || '' 
            };
        case 'contacts':
            return { 
                title: item.name || 'Unknown', 
                subtitle: item.email || '', 
                detail: item.subject || '' 
            };
        default:
            return { title: item._id || 'Item', subtitle: '', detail: '' };
    }
}

// ================================================================
// Fetch Trash Counts for Badges
// ================================================================
async function fetchAllCounts() {
    const modules = ['projects', 'services', 'testimonials', 'contacts'];
    
    for (const mod of modules) {
        try {
            // ✅ Use dedicated count endpoint for better performance
            const res = await fetch(`${API_BASE}/${mod}/trash/count`, {
                headers: getAuthHeaders()
            });
            
            if (!res.ok) {
                // Fallback: get count from first page
                const fallbackRes = await fetch(`${API_BASE}/${mod}/trash?limit=1`, {
                    headers: getAuthHeaders()
                });
                if (!fallbackRes.ok) throw new Error(`Failed to fetch ${mod} count`);
                const data = await fallbackRes.json();
                const count = data.count || data.data?.length || 0;
                updateBadge(mod, count);
                continue;
            }
            
            const data = await res.json();
            const count = data.count || 0;
            updateBadge(mod, count);
            
        } catch (err) {
            console.error(`Error fetching ${mod} count:`, err);
            updateBadge(mod, 0);
        }
    }
}

function updateBadge(module, count) {
    const badge = document.getElementById(`badge-${module}`);
    if (badge) {
        badge.textContent = count;
    }
}

// ================================================================
// Fetch Trash Items
// ================================================================
async function fetchTrash(module = currentModule) {
    contentEl.innerHTML = '<div class="loading-spinner">Loading</div>';
    
    try {
        const res = await fetch(`${API_BASE}/${module}/trash`, {
            headers: getAuthHeaders()
        });
        
        if (!res.ok) {
            if (res.status === 401) {
                window.location.href = 'login.html';
                return;
            }
            throw new Error(`HTTP ${res.status} - ${res.statusText}`);
        }
        
        const data = await res.json();
        trashData = data.data || [];
        const total = data.count || trashData.length;
        
        // Update UI
        totalSpan.textContent = total;
        emptyBtn.disabled = total === 0;
        renderTrash(module, trashData);
        
        // Refresh badges
        await fetchAllCounts();
        
    } catch (err) {
        console.error('Error fetching trash:', err);
        contentEl.innerHTML = `
            <div class="empty-state">
                <span class="icon">⚠️</span>
                <h3>Error loading trash</h3>
                <p>${err.message}</p>
                <button onclick="fetchTrash('${module}')" style="margin-top:12px;padding:8px 20px;border:none;border-radius:6px;background:#007bff;color:#fff;cursor:pointer;">
                    🔄 Retry
                </button>
            </div>
        `;
    }
}

// ================================================================
// Render Trash Items
// ================================================================
function renderTrash(module, items) {
    if (!items || items.length === 0) {
        contentEl.innerHTML = `
            <div class="empty-state">
                <span class="icon">✨</span>
                <h3>Trash is empty</h3>
                <p>All ${module} have been restored or purged.</p>
            </div>
        `;
        return;
    }

    let html = '<ul class="trash-list">';
    
    items.forEach(item => {
        const display = getDisplayFields(module, item);
        html += `
            <li class="trash-item" data-id="${item._id}">
                <div class="info">
                    <span class="title">${escapeHtml(display.title)}</span>
                    ${display.subtitle ? `<span class="subtitle">${escapeHtml(display.subtitle)}</span>` : ''}
                    ${display.detail ? `<span class="detail">${escapeHtml(display.detail)}</span>` : ''}
                    <span class="meta">🗑️ Deleted: ${formatDate(item.updatedAt)}</span>
                </div>
                <div class="actions">
                    <button class="btn-restore" onclick="restoreItem('${module}', '${item._id}')">
                        ↩️ Restore
                    </button>
                    <button class="btn-purge" onclick="purgeItem('${module}', '${item._id}')">
                        🗑️ Purge
                    </button>
                </div>
            </li>
        `;
    });
    
    html += '</ul>';
    contentEl.innerHTML = html;
}

// ================================================================
// Actions: Restore, Purge, Empty All
// ================================================================

// ✅ Restore single item
window.restoreItem = async function(module, id) {
    if (!confirm('♻️ Restore this item to active list?')) return;
    
    const btn = event?.target;
    if (btn) {
        btn.disabled = true;
        btn.textContent = '⏳ Restoring...';
    }
    
    try {
        const res = await fetch(`${API_BASE}/${module}/restore/${id}`, {
            method: 'PUT',
            headers: getAuthHeaders()
        });
        
        if (!res.ok) {
            const error = await res.json();
            throw new Error(error.message || 'Restore failed');
        }
        
        showToast('✅ Item restored successfully', 'success');
        await fetchTrash(module);
        await fetchAllCounts();
        
    } catch (err) {
        console.error('Restore error:', err);
        showToast(`❌ ${err.message}`, 'error');
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.textContent = '↩️ Restore';
        }
    }
};

// ✅ Purge single item
window.purgeItem = async function(module, id) {
    if (!confirm('⚠️ Permanently delete this item? This cannot be undone.')) return;
    
    const btn = event?.target;
    if (btn) {
        btn.disabled = true;
        btn.textContent = '⏳ Deleting...';
    }
    
    try {
        const res = await fetch(`${API_BASE}/${module}/purge/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        
        if (!res.ok) {
            const error = await res.json();
            throw new Error(error.message || 'Purge failed');
        }
        
        showToast('🗑️ Item permanently deleted', 'success');
        await fetchTrash(module);
        await fetchAllCounts();
        
    } catch (err) {
        console.error('Purge error:', err);
        showToast(`❌ ${err.message}`, 'error');
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.textContent = '🗑️ Purge';
        }
    }
};

// ✅ Empty all trash
emptyBtn.addEventListener('click', async function() {
    if (!confirm('⚠️ Permanently delete ALL items in trash? This cannot be undone.')) return;
    
    this.disabled = true;
    this.textContent = '⏳ Emptying...';
    
    try {
        const res = await fetch(`${API_BASE}/${currentModule}/empty-trash`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        
        if (!res.ok) {
            const error = await res.json();
            throw new Error(error.message || 'Empty trash failed');
        }
        
        const data = await res.json();
        showToast(`🗑️ ${data.count || 0} items permanently deleted`, 'success');
        await fetchTrash(currentModule);
        await fetchAllCounts();
        
    } catch (err) {
        console.error('Empty trash error:', err);
        showToast(`❌ ${err.message}`, 'error');
    } finally {
        this.disabled = false;
        this.textContent = 'Empty All';
    }
});

// ================================================================
// Tab Switching
// ================================================================
tabs.forEach(tab => {
    tab.addEventListener('click', function() {
        tabs.forEach(t => t.classList.remove('active'));
        this.classList.add('active');
        currentModule = this.dataset.module;
        fetchTrash(currentModule);
    });
});

// ================================================================
// Init
// ================================================================
document.addEventListener('DOMContentLoaded', () => {
    // Check authentication
    if (!token) {
        window.location.href = 'login.html';
        return;
    }
    
    // Load initial data
    fetchAllCounts();
    fetchTrash('services');
    
    // Refresh counts periodically (every 60 seconds)
    setInterval(fetchAllCounts, 60000);
});

// ✅ Handle token expiration globally
window.addEventListener('unhandledrejection', (event) => {
    if (event.reason?.message?.includes('401') || event.reason?.message?.includes('Unauthorized')) {
        localStorage.removeItem('token');
        window.location.href = 'login.html';
    }
});