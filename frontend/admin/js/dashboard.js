// ============================================
// DASHBOARD - INITIALIZATION
// ============================================
function initDashboard() {
    console.log('Dashboard initialized');
    loadDashboardStats();
    loadRecentActivity();
}

async function loadDashboardStats() {
    try {
        // Fetch all data in parallel
        const [projects, services, testimonials, contacts] = await Promise.all([
            apiRequest('/projects?limit=1').catch(() => ({ data: [] })),
            apiRequest('/services?limit=1').catch(() => ({ data: [] })),
            apiRequest('/testimonials?limit=1').catch(() => ({ data: [] })),
            apiRequest('/contacts?limit=1').catch(() => ({ data: [] }))
        ]);

        // Update stats - with null checks
        const totalProjects = document.getElementById('totalProjects');
        const totalServices = document.getElementById('totalServices');
        const totalTestimonials = document.getElementById('totalTestimonials');
        const totalContacts = document.getElementById('totalContacts');

        if (totalProjects) totalProjects.textContent = projects.totalTestimonials || projects.data?.length || 0;
        if (totalServices) totalServices.textContent = services.totalTestimonials || services.data?.length || 0;
        if (totalTestimonials) totalTestimonials.textContent = testimonials.totalTestimonials || testimonials.data?.length || 0;
        if (totalContacts) totalContacts.textContent = contacts.totalContacts || contacts.data?.length || 0;

    } catch (error) {
        console.error('Failed to load stats:', error);
        showToast('Failed to load dashboard stats', 'error');
    }
}

async function loadRecentActivity() {
    const container = document.getElementById('recentActivity');
    if (!container) return;

    try {
        // Get recent contacts
        const contacts = await apiRequest('/contacts?limit=5');
        const items = contacts.data || [];

        if (!items.length) {
            container.innerHTML = `
                <div class="empty-state">
                    <p>📭 No recent activity</p>
                </div>
            `;
            return;
        }

        container.innerHTML = `
            <div class="activity-list">
                ${items.map(item => `
                    <div class="activity-item">
                        <div class="activity-icon">📧</div>
                        <div class="activity-content">
                            <strong>${item.name || 'Unknown'}</strong>
                            <p>${item.message ? item.message.substring(0, 50) + '...' : 'Sent a message'}</p>
                            <span class="activity-time">${new Date(item.createdAt).toLocaleDateString()}</span>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    } catch (error) {
        console.error('Failed to load recent activity:', error);
        container.innerHTML = `
            <div class="error-state">
                <p>Failed to load recent activity</p>
            </div>
        `;
    }
}

function refreshDashboard() {
    loadDashboardStats();
    loadRecentActivity();
    showToast('Dashboard refreshed', 'success');
}