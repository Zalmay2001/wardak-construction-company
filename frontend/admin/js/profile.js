// ============================================
// PROFILE - User Settings Module
// ============================================

// ✅ BACKEND URL CONFIGURATION
const BACKEND_URL = 'http://localhost:5000';

let currentUser = null;

function initProfile() {
    loadProfile();
}

// ============================================
// IMAGE URL HELPER
// ============================================
function getImageUrl(imagePath) {
    if (!imagePath) return null;
    // If it's already a full URL, return as-is
    if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
        return imagePath;
    }
    // Otherwise, prepend the backend URL
    return `${BACKEND_URL}${imagePath}`;
}

// ============================================
// LOAD PROFILE
// ============================================
async function loadProfile() {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            window.location.href = 'login.html';
            return;
        }

        const response = await fetch(`${BACKEND_URL}/api/auth/me`, {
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
            throw new Error('Failed to load profile');
        }

        const data = await response.json();
        currentUser = data.user || data.data;
        renderProfile(currentUser);
    } catch (error) {
        console.error('Failed to load profile:', error);
        showToast('Failed to load profile', 'error');
    }
}

// ============================================
// RENDER PROFILE
// ============================================
function renderProfile(user) {
    if (!user) return;

    // Avatar
    const avatarEl = document.getElementById('avatarPlaceholder');
    const avatarImg = document.getElementById('profileAvatar');
    
    if (avatarEl) {
        const imagePath = user.profileImage || user.image || null;
        const fullImageUrl = getImageUrl(imagePath);

        if (fullImageUrl) {
            // Show image
            avatarEl.style.display = 'none';
            if (avatarImg) {
                avatarImg.src = fullImageUrl;
                avatarImg.style.display = 'block';
                avatarImg.onerror = function() {
                    // Fallback to initials if image fails
                    this.style.display = 'none';
                    avatarEl.style.display = 'flex';
                    avatarEl.textContent = user.name ? user.name.charAt(0).toUpperCase() : '?';
                };
            }
        } else {
            // Show initials
            if (avatarImg) avatarImg.style.display = 'none';
            avatarEl.style.display = 'flex';
            avatarEl.textContent = user.name ? user.name.charAt(0).toUpperCase() : '?';
        }
    }

    // Name & Email
    document.getElementById('profileName').textContent = user.name || 'Unknown';
    document.getElementById('profileEmail').textContent = user.email || 'No email';

    // Role
    const roleEl = document.getElementById('profileRole');
    if (roleEl) {
        const roleMap = {
            'superadmin': 'Super Admin',
            'admin': 'Admin',
            'user': 'User'
        };
        roleEl.textContent = roleMap[user.role] || user.role || 'User';
        // Apply badge color
        roleEl.className = 'badge';
        if (user.role === 'superadmin') {
            roleEl.classList.add('badge-danger');
        } else if (user.role === 'admin') {
            roleEl.classList.add('badge-warning');
        } else {
            roleEl.classList.add('badge-primary');
        }
    }

    // Joined date
    const joinedEl = document.getElementById('profileJoined');
    if (joinedEl && user.createdAt) {
        joinedEl.textContent = new Date(user.createdAt).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    }

    // Edit form
    document.getElementById('editName').value = user.name || '';
    document.getElementById('editEmail').value = user.email || '';

    // Profile image upload
    const imageInput = document.getElementById('profileImageInput');
    if (imageInput) {
        // Remove old listener to avoid duplicates
        imageInput.removeEventListener('change', uploadProfileImage);
        imageInput.addEventListener('change', uploadProfileImage);
    }
}

// ============================================
// UPLOAD PROFILE IMAGE
// ============================================
async function uploadProfileImage(event) {
    const file = event.target.files[0];
    if (!file) return;

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
        showToast('Image must be less than 5MB', 'error');
        return;
    }

    // Validate file type
    const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!validTypes.includes(file.type)) {
        showToast('Please upload a valid image (JPEG, PNG, GIF, WEBP)', 'error');
        return;
    }

    const formData = new FormData();
    formData.append('image', file);

    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${BACKEND_URL}/api/users/upload-avatar`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: formData
        });

        const data = await response.json();

        if (!response.ok) {
            showToast(data.message || 'Upload failed', 'error');
            return;
        }

        showToast('Profile image updated successfully!', 'success');
        // Reload profile to show new image
        await loadProfile();
    } catch (error) {
        console.error('Upload error:', error);
        showToast('Upload failed', 'error');
    }
}

// ============================================
// UPDATE PROFILE
// ============================================
async function updateProfile(event) {
    event.preventDefault();

    const name = document.getElementById('editName').value.trim();
    const email = document.getElementById('editEmail').value.trim();

    if (!name || !email) {
        showToast('All fields are required', 'warning');
        return;
    }

    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${BACKEND_URL}/api/users/update-profile`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ name, email })
        });

        const data = await response.json();

        if (!response.ok) {
            showToast(data.message || 'Update failed', 'error');
            return;
        }

        showToast('Profile updated successfully!', 'success');
        await loadProfile();
    } catch (error) {
        console.error('Update error:', error);
        showToast('Update failed', 'error');
    }
}

// ============================================
// CHANGE PASSWORD
// ============================================
async function changePassword(event) {
    event.preventDefault();

    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    if (!currentPassword || !newPassword || !confirmPassword) {
        showToast('All password fields are required', 'warning');
        return;
    }

    if (newPassword.length < 6) {
        showToast('New password must be at least 6 characters', 'warning');
        return;
    }

    if (newPassword !== confirmPassword) {
        showToast('Passwords do not match', 'error');
        return;
    }

    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${BACKEND_URL}/api/users/change-password`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ currentPassword, newPassword })
        });

        const data = await response.json();

        if (!response.ok) {
            showToast(data.message || 'Password change failed', 'error');
            return;
        }

        showToast('Password changed successfully!', 'success');
        document.getElementById('passwordForm').reset();
    } catch (error) {
        console.error('Password change error:', error);
        showToast('Password change failed', 'error');
    }
}

// ============================================
// REFRESH PROFILE
// ============================================
function refreshProfile() {
    loadProfile();
}

// ============================================
// EXPOSE FUNCTIONS GLOBALLY
// ============================================
window.initProfile = initProfile;
window.loadProfile = loadProfile;
window.updateProfile = updateProfile;
window.changePassword = changePassword;
window.refreshProfile = refreshProfile;
window.uploadProfileImage = uploadProfileImage;