// Modern Hospital Management System Frontend
// Global Variables
let API_BASE_URL = localStorage.getItem('hospital_api_url') || 'https://se-final-project.onrender.com';
let patients = [];
let doctors = [];
let appointments = [];
let appointmentsChart = null;

// DOM Elements
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 MediCare Hub Frontend Initialized');
    
    // Hide loading screen after 1.5 seconds
    setTimeout(() => {
        document.getElementById('loading-screen').classList.add('fade-out');
        setTimeout(() => {
            document.getElementById('loading-screen').style.display = 'none';
        }, 500);
    }, 1500);
    
    // Initialize the application
    initApp();
    
    // Navigation click events
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', function(e) {
            e.preventDefault();
            const tabId = this.getAttribute('data-tab');
            switchTab(tabId);
        });
    });
    
    // Create tab buttons
    document.querySelectorAll('.create-tab').forEach(button => {
        button.addEventListener('click', function() {
            const formType = this.getAttribute('data-form');
            switchCreateTab(formType);
        });
    });
    
    // API Configuration
    document.getElementById('save-api').addEventListener('click', saveApiUrl);
    
    // Quick action buttons
    document.getElementById('quick-patient').addEventListener('click', () => {
        switchTab('create');
        switchCreateTab('patient');
    });
    
    document.getElementById('quick-appointment').addEventListener('click', () => {
        switchTab('create');
        switchCreateTab('appointment');
    });
    
    // Refresh buttons
    document.getElementById('refresh-all').addEventListener('click', refreshAll);
    
    // Search functionality
    document.getElementById('global-search').addEventListener('input', handleGlobalSearch);
    document.getElementById('patient-search').addEventListener('input', filterPatients);
    document.getElementById('doctor-search').addEventListener('input', filterDoctors);
    
    // Filter functionality
    document.getElementById('patient-filter').addEventListener('change', filterPatients);
    document.getElementById('status-filter').addEventListener('change', filterAppointments);
    document.getElementById('date-filter').addEventListener('change', filterAppointments);
    
    // Form submissions
    document.getElementById('create-patient-form').addEventListener('submit', handleCreatePatient);
    document.getElementById('create-doctor-form').addEventListener('submit', handleCreateDoctor);
    document.getElementById('create-appointment-form').addEventListener('submit', handleCreateAppointment);
    
    // View tabs
    document.querySelectorAll('.view-tab').forEach(tab => {
        tab.addEventListener('click', function() {
            const view = this.getAttribute('data-view');
            switchAppointmentView(view);
        });
    });
    
    // Modal close
    document.querySelector('.close-modal').addEventListener('click', closeModal);
    document.querySelector('.modal-overlay').addEventListener('click', closeModal);
    
    // Set current API URL if stored
    const apiUrlInput = document.getElementById('api-url');
    const currentApiUrlSpan = document.getElementById('current-api-url');
    
    if (API_BASE_URL) {
        apiUrlInput.value = API_BASE_URL;
        currentApiUrlSpan.textContent = API_BASE_URL;
        testApiConnection();
    } else {
        // Set a default for testing
        API_BASE_URL = 'https://hospital-api.onrender.com';
        apiUrlInput.value = API_BASE_URL;
        localStorage.setItem('hospital_api_url', API_BASE_URL);
        currentApiUrlSpan.textContent = API_BASE_URL;
        testApiConnection();
    }
});

// Initialize Application
function initApp() {
    if (API_BASE_URL) {
        // Load initial data
        loadPatients();
        loadDoctors();
        loadAppointments();
        initCharts();
    }
}

// Save API URL
async function saveApiUrl() {
    const apiUrlInput = document.getElementById('api-url');
    const url = apiUrlInput.value.trim();
    
    if (!url) {
        showToast('Please enter a valid API URL', 'error');
        return;
    }
    
    // Remove trailing slash if present
    API_BASE_URL = url.endsWith('/') ? url.slice(0, -1) : url;
    localStorage.setItem('hospital_api_url', API_BASE_URL);
    document.getElementById('current-api-url').textContent = API_BASE_URL;
    
    showToast('API URL saved successfully', 'success');
    await testApiConnection();
}

// Test API Connection
async function testApiConnection() {
    const statusDot = document.getElementById('status-dot');
    const statusText = document.getElementById('status-text');
    
    if (!API_BASE_URL) {
        statusDot.className = 'status-dot';
        statusText.textContent = 'Disconnected';
        return;
    }
    
    statusDot.className = 'status-dot connecting';
    statusText.textContent = 'Connecting...';
    
    try {
        const response = await fetch(`${API_BASE_URL}/health`);
        if (response.ok) {
            statusDot.className = 'status-dot connected';
            statusText.textContent = 'Connected';
            showToast('Connected to backend API', 'success');
            
            // Load data
            await Promise.all([
                loadPatients(),
                loadDoctors(),
                loadAppointments()
            ]);
            
            updateDashboardStats();
            initCharts();
        } else {
            throw new Error('Connection failed');
        }
    } catch (error) {
        statusDot.className = 'status-dot';
        statusText.textContent = 'Disconnected';
        showToast('Failed to connect to backend API', 'error');
        console.error('API connection error:', error);
    }
}

// Switch between main tabs
function switchTab(tabId) {
    // Update navigation items
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    document.querySelector(`[data-tab="${tabId}"]`).classList.add('active');
    
    // Update tab content
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    document.getElementById(tabId).classList.add('active');
    
    // Load data for the active tab if needed
    if (tabId === 'dashboard') {
        updateDashboardStats();
        updateCharts();
    } else if (tabId === 'create') {
        populateAppointmentFormSelects();
    }
}

// Switch between create tabs
function switchCreateTab(formType) {
    // Update tab buttons
    document.querySelectorAll('.create-tab').forEach(button => {
        button.classList.remove('active');
    });
    document.querySelector(`[data-form="${formType}"]`).classList.add('active');
    
    // Update forms
    document.querySelectorAll('.create-form').forEach(form => {
        form.classList.remove('active');
    });
    document.getElementById(`create-${formType}-form`).classList.add('active');
    
    // Load data for appointment form
    if (formType === 'appointment') {
        populateAppointmentFormSelects();
        setDefaultAppointmentDateTime();
    }
}

// Set default date and time for appointment form
function setDefaultAppointmentDateTime() {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    // Format date as YYYY-MM-DD
    const dateStr = tomorrow.toISOString().split('T')[0];
    // Default time: 9:00 AM
    const timeStr = '09:00';
    
    document.getElementById('appointment-date').value = dateStr;
    document.getElementById('appointment-time').value = timeStr;
}

// Refresh all data
async function refreshAll() {
    showToast('Refreshing all data...', 'info');
    try {
        await Promise.all([
            loadPatients(),
            loadDoctors(),
            loadAppointments()
        ]);
        updateDashboardStats();
        updateCharts();
        showToast('All data refreshed successfully', 'success');
    } catch (error) {
        showToast('Failed to refresh data', 'error');
    }
}

// Load Patients
async function loadPatients() {
    if (!API_BASE_URL) return;
    
    try {
        const response = await fetch(`${API_BASE_URL}/api/patients`);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        
        const data = await response.json();
        patients = data.data || [];
        
        renderPatientsTable();
        updateBadges();
    } catch (error) {
        console.error('Error loading patients:', error);
        showToast('Failed to load patients', 'error');
    }
}

// Render Patients Table
function renderPatientsTable(filteredPatients = patients) {
    const tableBody = document.getElementById('patients-table');
    
    if (!filteredPatients.length) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center">
                    <div class="empty-state">
                        <i class="fas fa-user-injured"></i>
                        <p>No patients found</p>
                        <button class="btn-secondary" onclick="switchTab('create'); switchCreateTab('patient')">
                            Add Patient
                        </button>
                    </div>
                </td>
            </tr>
        `;
        return;
    }
    
    let html = '';
    
    filteredPatients.forEach(patient => {
        const birthDate = new Date(patient.birthDate).toLocaleDateString();
        const createdAt = new Date(patient.createdAt).toLocaleDateString();
        const isToday = new Date(patient.createdAt).toDateString() === new Date().toDateString();
        
        html += `
            <tr onclick="viewPatient('${patient._id}')" style="cursor: pointer;">
                <td>
                    <div class="user-cell">
                        <div class="user-avatar">
                            <i class="fas fa-user"></i>
                        </div>
                        <div>
                            <strong>${patient.name}</strong>
                            <small>Created: ${createdAt}</small>
                        </div>
                    </div>
                </td>
                <td>${patient.email}</td>
                <td>${patient.phone}</td>
                <td>${birthDate}</td>
                <td>
                    <span class="status-badge ${isToday ? 'status-scheduled' : 'status-completed'}">
                        ${isToday ? 'New' : 'Active'}
                    </span>
                </td>
                <td>
                    <div class="table-actions">
                        <button class="btn-icon edit" onclick="event.stopPropagation(); editPatient('${patient._id}')">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn-icon delete" onclick="event.stopPropagation(); deletePatient('${patient._id}', '${patient.name}')">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    });
    
    tableBody.innerHTML = html;
}

// Filter Patients
function filterPatients() {
    const searchTerm = document.getElementById('patient-search').value.toLowerCase();
    const filterValue = document.getElementById('patient-filter').value;
    
    let filtered = patients;
    
    // Apply search filter
    if (searchTerm) {
        filtered = filtered.filter(patient => 
            patient.name.toLowerCase().includes(searchTerm) ||
            patient.email.toLowerCase().includes(searchTerm) ||
            patient.phone.toLowerCase().includes(searchTerm)
        );
    }
    
    // Apply date filter
    if (filterValue !== 'all') {
        const now = new Date();
        filtered = filtered.filter(patient => {
            const createdDate = new Date(patient.createdAt);
            
            switch(filterValue) {
                case 'today':
                    return createdDate.toDateString() === now.toDateString();
                case 'week':
                    const weekAgo = new Date(now);
                    weekAgo.setDate(weekAgo.getDate() - 7);
                    return createdDate >= weekAgo;
                case 'month':
                    const monthAgo = new Date(now);
                    monthAgo.setMonth(monthAgo.getMonth() - 1);
                    return createdDate >= monthAgo;
                default:
                    return true;
            }
        });
    }
    
    renderPatientsTable(filtered);
}

// Load Doctors
async function loadDoctors() {
    if (!API_BASE_URL) return;
    
    try {
        const response = await fetch(`${API_BASE_URL}/api/doctors`);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        
        const data = await response.json();
        doctors = data.data || [];
        
        renderDoctorsCards();
        updateBadges();
    } catch (error) {
        console.error('Error loading doctors:', error);
        showToast('Failed to load doctors', 'error');
    }
}

// Render Doctors Cards
function renderDoctorsCards(filteredDoctors = doctors) {
    const container = document.getElementById('doctors-container');
    
    if (!filteredDoctors.length) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-user-md"></i>
                <h3>No Doctors Found</h3>
                <p>Add your first doctor to get started</p>
                <button class="btn-primary" onclick="switchTab('create'); switchCreateTab('doctor')">
                    <i class="fas fa-plus"></i> Add Doctor
                </button>
            </div>
        `;
        return;
    }
    
    let html = '';
    
    filteredDoctors.forEach(doctor => {
        const createdAt = new Date(doctor.createdAt).toLocaleDateString();
        
        html += `
            <div class="doctor-card" onclick="viewDoctor('${doctor._id}')">
                <div class="doctor-header">
                    <div class="doctor-avatar">
                        <i class="fas fa-user-md"></i>
                    </div>
                    <div class="doctor-info">
                        <h3>Dr. ${doctor.name}</h3>
                        <p>${doctor.specialty || 'General Medicine'}</p>
                    </div>
                </div>
                <div class="doctor-body">
                    <div class="doctor-field">
                        <i class="fas fa-stethoscope"></i>
                        <span>${doctor.specialty || 'Not specified'}</span>
                    </div>
                    <div class="doctor-field">
                        <i class="fas fa-briefcase"></i>
                        <span>${doctor.experience || 'Experience not specified'}</span>
                    </div>
                </div>
                <div class="doctor-footer">
                    <span>Added: ${createdAt}</span>
                    <div class="doctor-actions">
                        <button class="btn-icon edit" onclick="event.stopPropagation(); editDoctor('${doctor._id}')">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn-icon delete" onclick="event.stopPropagation(); deleteDoctor('${doctor._id}', '${doctor.name}')">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

// Filter Doctors
function filterDoctors() {
    const searchTerm = document.getElementById('doctor-search').value.toLowerCase();
    const filtered = doctors.filter(doctor => 
        doctor.name.toLowerCase().includes(searchTerm) ||
        (doctor.specialty && doctor.specialty.toLowerCase().includes(searchTerm))
    );
    renderDoctorsCards(filtered);
}

// Load Appointments
async function loadAppointments() {
    if (!API_BASE_URL) return;
    
    try {
        const response = await fetch(`${API_BASE_URL}/api/appointments`);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        
        const data = await response.json();
        appointments = data.data || [];
        
        renderAppointmentsList();
        updateBadges();
        updateDashboardStats();
    } catch (error) {
        console.error('Error loading appointments:', error);
        showToast('Failed to load appointments', 'error');
    }
}

// Render Appointments List
function renderAppointmentsList(filteredAppointments = appointments) {
    const container = document.getElementById('appointments-container');
    
    if (!filteredAppointments.length) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-calendar-times"></i>
                <h3>No Appointments Found</h3>
                <p>Schedule your first appointment to get started</p>
                <button class="btn-primary" onclick="switchTab('create'); switchCreateTab('appointment')">
                    <i class="fas fa-plus"></i> Schedule Appointment
                </button>
            </div>
        `;
        return;
    }
    
    let html = '';
    
    filteredAppointments.forEach(appointment => {
        const startAt = new Date(appointment.startAt);
        const endAt = new Date(appointment.endAt);
        const timeStr = startAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const dateStr = startAt.toLocaleDateString();
        const patientName = appointment.patientId ? appointment.patientId.name : 'Unknown Patient';
        const doctorName = appointment.doctorId ? `Dr. ${appointment.doctorId.name}` : 'Unknown Doctor';
        
        html += `
            <div class="appointment-item" onclick="viewAppointment('${appointment._id}')">
                <div class="appointment-time">
                    <span class="time">${timeStr}</span>
                    <span class="date">${dateStr}</span>
                </div>
                <div class="appointment-info">
                    <h4>${patientName} - ${doctorName}</h4>
                    <p>
                        <i class="fas fa-clock"></i>
                        ${startAt.toLocaleTimeString()} - ${endAt.toLocaleTimeString()}
                    </p>
                </div>
                <span class="appointment-status status-${appointment.status}">
                    ${appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1)}
                </span>
                <div class="appointment-actions">
                    <button class="btn-icon edit" onclick="event.stopPropagation(); editAppointment('${appointment._id}')">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-icon delete" onclick="event.stopPropagation(); deleteAppointment('${appointment._id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

// Filter Appointments
function filterAppointments() {
    const statusFilter = document.getElementById('status-filter').value;
    const dateFilter = document.getElementById('date-filter').value;
    
    let filtered = appointments;
    
    if (statusFilter !== 'all') {
        filtered = filtered.filter(app => app.status === statusFilter);
    }
    
    if (dateFilter) {
        const filterDate = new Date(dateFilter);
        filtered = filtered.filter(app => {
            const appDate = new Date(app.startAt);
            return appDate.toDateString() === filterDate.toDateString();
        });
    }
    
    renderAppointmentsList(filtered);
}

// Switch Appointment View
function switchAppointmentView(view) {
    document.querySelectorAll('.view-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelector(`[data-view="${view}"]`).classList.add('active');
    
    // For now, just show list view
    // In a full implementation, you'd show calendar view here
    if (view === 'calendar') {
        showToast('Calendar view coming soon!', 'info');
    }
}

// Update Dashboard Stats
function updateDashboardStats() {
    // Update counts
    document.getElementById('total-patients').textContent = patients.length;
    document.getElementById('total-doctors').textContent = doctors.length;
    
    const today = new Date().toDateString();
    const todayAppointments = appointments.filter(app => 
        new Date(app.startAt).toDateString() === today
    );
    document.getElementById('total-appointments').textContent = todayAppointments.length;
    
    const upcoming = appointments.filter(app => 
        new Date(app.startAt) > new Date() && app.status === 'scheduled'
    );
    document.getElementById('upcoming-count').textContent = upcoming.length;
    
    // Update recent patients
    const recentPatientsList = document.getElementById('recent-patients');
    const recentPatients = [...patients]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 5);
    
    if (recentPatients.length) {
        let html = '';
        recentPatients.forEach(patient => {
            const timeAgo = getTimeAgo(new Date(patient.createdAt));
            html += `
                <div class="recent-item" onclick="viewPatient('${patient._id}')">
                    <i class="fas fa-user"></i>
                    <div class="recent-item-content">
                        <h4>${patient.name}</h4>
                        <p>${patient.email} • ${timeAgo}</p>
                    </div>
                </div>
            `;
        });
        recentPatientsList.innerHTML = html;
    } else {
        recentPatientsList.innerHTML = '<p class="no-data">No patients yet</p>';
    }
    
    // Update upcoming appointments
    const upcomingList = document.getElementById('upcoming-appointments');
    const now = new Date();
    const upcomingAppointments = appointments
        .filter(app => new Date(app.startAt) > now && app.status === 'scheduled')
        .sort((a, b) => new Date(a.startAt) - new Date(b.startAt))
        .slice(0, 5);
    
    if (upcomingAppointments.length) {
        let html = '';
        upcomingAppointments.forEach(app => {
            const time = new Date(app.startAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            const patientName = app.patientId ? app.patientId.name : 'Unknown';
            html += `
                <div class="recent-item" onclick="viewAppointment('${app._id}')">
                    <i class="fas fa-calendar-alt"></i>
                    <div class="recent-item-content">
                        <h4>${patientName}</h4>
                        <p>${time} • ${app.status}</p>
                    </div>
                </div>
            `;
        });
        upcomingList.innerHTML = html;
    } else {
        upcomingList.innerHTML = '<p class="no-data">No upcoming appointments</p>';
    }
}

// Update Badges
function updateBadges() {
    document.getElementById('patients-badge').textContent = patients.length;
    document.getElementById('doctors-badge').textContent = doctors.length;
    document.getElementById('appointments-badge').textContent = appointments.length;
}

// Initialize Charts
function initCharts() {
    const ctx = document.getElementById('appointments-chart').getContext('2d');
    
    appointmentsChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
            datasets: [{
                label: 'Appointments',
                data: [12, 19, 8, 15, 22, 10, 7],
                backgroundColor: 'rgba(67, 97, 238, 0.2)',
                borderColor: 'rgba(67, 97, 238, 1)',
                borderWidth: 2,
                borderRadius: 6,
                borderSkipped: false,
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    titleFont: {
                        size: 14,
                        family: 'Inter'
                    },
                    bodyFont: {
                        size: 14,
                        family: 'Inter'
                    },
                    padding: 12,
                    cornerRadius: 6
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: {
                        color: 'rgba(0, 0, 0, 0.05)'
                    },
                    ticks: {
                        font: {
                            family: 'Inter',
                            size: 12
                        }
                    }
                },
                x: {
                    grid: {
                        display: false
                    },
                    ticks: {
                        font: {
                            family: 'Inter',
                            size: 12
                        }
                    }
                }
            }
        }
    });
}

// Update Charts
function updateCharts() {
    if (!appointmentsChart) return;
    
    // Generate random data for demo
    const data = Array.from({length: 7}, () => Math.floor(Math.random() * 30) + 5);
    appointmentsChart.data.datasets[0].data = data;
    appointmentsChart.update();
}

// Populate Select Options in Appointment Form
async function populateAppointmentFormSelects() {
    if (!API_BASE_URL) return;
    
    try {
        // Load patients and doctors if not already loaded
        if (patients.length === 0) await loadPatients();
        if (doctors.length === 0) await loadDoctors();
        
        // Populate patient select
        const patientSelect = document.getElementById('appointment-patient');
        patientSelect.innerHTML = '<option value="">Select Patient</option>';
        patients.forEach(patient => {
            patientSelect.innerHTML += `<option value="${patient._id}">${patient.name} (${patient.email})</option>`;
        });
        
        // Populate doctor select
        const doctorSelect = document.getElementById('appointment-doctor');
        doctorSelect.innerHTML = '<option value="">Select Doctor</option>';
        doctors.forEach(doctor => {
            doctorSelect.innerHTML += `<option value="${doctor._id}">Dr. ${doctor.name} (${doctor.specialty || 'General'})</option>`;
        });
    } catch (error) {
        console.error('Error populating appointment form selects:', error);
    }
}

// Create Patient
async function handleCreatePatient(e) {
    e.preventDefault();
    
    if (!API_BASE_URL) {
        showToast('Please configure the API URL first', 'error');
        return;
    }
    
    const name = document.getElementById('patient-name').value.trim();
    const email = document.getElementById('patient-email').value.trim();
    const phone = document.getElementById('patient-phone').value.trim();
    const birthDate = document.getElementById('patient-birthdate').value;
    
    // Validation
    if (!name || !email || !phone || !birthDate) {
        showFormMessage('Please fill all required fields', 'error', 'patient-form-message');
        return;
    }
    
    if (!isValidEmail(email)) {
        showFormMessage('Please enter a valid email address', 'error', 'patient-form-message');
        return;
    }
    
    if (!isValidPhone(phone)) {
        showFormMessage('Please enter a valid phone number', 'error', 'patient-form-message');
        return;
    }
    
    const patientData = {
        name,
        email,
        phone,
        birthDate: new Date(birthDate).toISOString()
    };
    
    try {
        const response = await fetch(`${API_BASE_URL}/api/patients`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(patientData)
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showFormMessage('Patient created successfully!', 'success', 'patient-form-message');
            document.getElementById('create-patient-form').reset();
            
            await loadPatients();
            await populateAppointmentFormSelects();
            updateDashboardStats();
            
            showToast('Patient created successfully', 'success');
            
            // Switch to patients tab after 2 seconds
            setTimeout(() => {
                switchTab('patients');
            }, 2000);
        } else {
            showFormMessage(`Error: ${data.error || 'Failed to create patient'}`, 'error', 'patient-form-message');
        }
    } catch (error) {
        console.error('Error creating patient:', error);
        showFormMessage('Failed to create patient. Please check your connection.', 'error', 'patient-form-message');
    }
}

// Create Doctor
async function handleCreateDoctor(e) {
    e.preventDefault();
    
    if (!API_BASE_URL) {
        showToast('Please configure the API URL first', 'error');
        return;
    }
    
    const name = document.getElementById('doctor-name').value.trim();
    const specialty = document.getElementById('doctor-specialty').value;
    const qualification = document.getElementById('doctor-qualification').value.trim();
    
    // Validation
    if (!name || !specialty) {
        showFormMessage('Please fill all required fields', 'error', 'doctor-form-message');
        return;
    }
    
    const doctorData = {
        name,
        specialty,
        qualification
    };
    
    try {
        const response = await fetch(`${API_BASE_URL}/api/doctors`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(doctorData)
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showFormMessage('Doctor created successfully!', 'success', 'doctor-form-message');
            document.getElementById('create-doctor-form').reset();
            
            await loadDoctors();
            await populateAppointmentFormSelects();
            updateDashboardStats();
            
            showToast('Doctor created successfully', 'success');
            
            // Switch to doctors tab after 2 seconds
            setTimeout(() => {
                switchTab('doctors');
            }, 2000);
        } else {
            showFormMessage(`Error: ${data.error || 'Failed to create doctor'}`, 'error', 'doctor-form-message');
        }
    } catch (error) {
        console.error('Error creating doctor:', error);
        showFormMessage('Failed to create doctor. Please check your connection.', 'error', 'doctor-form-message');
    }
}

// Create Appointment
async function handleCreateAppointment(e) {
    e.preventDefault();
    
    if (!API_BASE_URL) {
        showToast('Please configure the API URL first', 'error');
        return;
    }
    
    const patientId = document.getElementById('appointment-patient').value;
    const doctorId = document.getElementById('appointment-doctor').value;
    const date = document.getElementById('appointment-date').value;
    const time = document.getElementById('appointment-time').value;
    const duration = parseInt(document.getElementById('appointment-duration').value);
    const type = document.getElementById('appointment-type').value;
    const notes = document.getElementById('appointment-notes').value.trim();
    
    // Validation
    if (!patientId || !doctorId || !date || !time) {
        showFormMessage('Please fill all required fields', 'error', 'appointment-form-message');
        return;
    }
    
    // Create start and end times
    const startAt = new Date(`${date}T${time}`);
    const endAt = new Date(startAt.getTime() + duration * 60000);
    
    // Validate that appointment is in the future
    if (startAt < new Date()) {
        showFormMessage('Appointment time must be in the future', 'error', 'appointment-form-message');
        return;
    }
    
    const appointmentData = {
        patientId,
        doctorId,
        startAt: startAt.toISOString(),
        endAt: endAt.toISOString(),
        notes,
        type,
        status: 'scheduled'
    };
    
    try {
        const response = await fetch(`${API_BASE_URL}/api/appointments`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(appointmentData)
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showFormMessage('Appointment scheduled successfully!', 'success', 'appointment-form-message');
            document.getElementById('create-appointment-form').reset();
            setDefaultAppointmentDateTime();
            
            await loadAppointments();
            updateDashboardStats();
            updateCharts();
            
            showToast('Appointment scheduled successfully', 'success');
            
            // Switch to appointments tab after 2 seconds
            setTimeout(() => {
                switchTab('appointments');
            }, 2000);
        } else {
            showFormMessage(`Error: ${data.error || 'Failed to schedule appointment'}`, 'error', 'appointment-form-message');
        }
    } catch (error) {
        console.error('Error creating appointment:', error);
        showFormMessage('Failed to schedule appointment. Please check your connection.', 'error', 'appointment-form-message');
    }
}

// View Patient Details
async function viewPatient(patientId) {
    try {
        const response = await fetch(`${API_BASE_URL}/api/patients/${patientId}`);
        if (!response.ok) throw new Error('Failed to fetch patient data');
        
        const data = await response.json();
        const patient = data.data;
        
        const birthDate = new Date(patient.birthDate).toLocaleDateString();
        const createdAt = new Date(patient.createdAt).toLocaleDateString();
        
        const modalBody = document.getElementById('modal-body');
        modalBody.innerHTML = `
            <div class="modal-patient">
                <div class="patient-header">
                    <div class="patient-avatar">
                        <i class="fas fa-user-injured"></i>
                    </div>
                    <div class="patient-info">
                        <h3>${patient.name}</h3>
                        <p>${patient.email}</p>
                    </div>
                </div>
                
                <div class="patient-details">
                    <div class="detail-section">
                        <h4><i class="fas fa-info-circle"></i> Personal Information</h4>
                        <div class="detail-grid">
                            <div class="detail-item">
                                <span class="label">Email</span>
                                <span class="value">${patient.email}</span>
                            </div>
                            <div class="detail-item">
                                <span class="label">Phone</span>
                                <span class="value">${patient.phone}</span>
                            </div>
                            <div class="detail-item">
                                <span class="label">Date of Birth</span>
                                <span class="value">${birthDate}</span>
                            </div>
                            <div class="detail-item">
                                <span class="label">Member Since</span>
                                <span class="value">${createdAt}</span>
                            </div>
                        </div>
                    </div>
                    
                    <div class="detail-section">
                        <h4><i class="fas fa-calendar-check"></i> Recent Appointments</h4>
                        <div id="patient-appointments" class="appointments-mini">
                            <p class="loading">Loading appointments...</p>
                        </div>
                    </div>
                </div>
                
                <div class="modal-actions">
                    <button class="btn-primary" onclick="editPatient('${patient._id}')">
                        <i class="fas fa-edit"></i> Edit Patient
                    </button>
                    <button class="btn-secondary" onclick="closeModal()">
                        <i class="fas fa-times"></i> Close
                    </button>
                </div>
            </div>
        `;
        
        // Load patient's appointments
        setTimeout(async () => {
            try {
                const appointmentsRes = await fetch(`${API_BASE_URL}/api/appointments/patient/${patientId}`);
                if (appointmentsRes.ok) {
                    const appointmentsData = await appointmentsRes.json();
                    const patientAppointments = appointmentsData.data || [];
                    
                    const appointmentsContainer = document.getElementById('patient-appointments');
                    if (patientAppointments.length) {
                        let html = '';
                        patientAppointments.slice(0, 3).forEach(app => {
                            const date = new Date(app.startAt).toLocaleDateString();
                            const doctorName = app.doctorId ? app.doctorId.name : 'Unknown Doctor';
                            html += `
                                <div class="mini-appointment">
                                    <span class="date">${date}</span>
                                    <span class="doctor">Dr. ${doctorName}</span>
                                    <span class="status status-${app.status}">${app.status}</span>
                                </div>
                            `;
                        });
                        appointmentsContainer.innerHTML = html;
                    } else {
                        appointmentsContainer.innerHTML = '<p class="no-data">No appointments yet</p>';
                    }
                }
            } catch (error) {
                console.error('Error loading patient appointments:', error);
            }
        }, 100);
        
        document.getElementById('modal-title').innerHTML = `<i class="fas fa-user-injured"></i> Patient Details`;
        openModal();
    } catch (error) {
        console.error('Error fetching patient details:', error);
        showToast('Failed to load patient details', 'error');
    }
}

// Edit Patient
async function editPatient(patientId) {
    try {
        const response = await fetch(`${API_BASE_URL}/api/patients/${patientId}`);
        if (!response.ok) throw new Error('Failed to fetch patient data');
        
        const data = await response.json();
        const patient = data.data;
        
        const birthDate = new Date(patient.birthDate).toISOString().split('T')[0];
        
        const modalBody = document.getElementById('modal-body');
        modalBody.innerHTML = `
            <div class="modal-form">
                <div class="form-header">
                    <h3><i class="fas fa-user-edit"></i> Edit Patient</h3>
                    <p>Update patient information</p>
                </div>
                
                <form id="edit-patient-form">
                    <div class="form-grid">
                        <div class="form-group">
                            <label for="edit-patient-name">
                                <i class="fas fa-user"></i> Full Name *
                            </label>
                            <input type="text" id="edit-patient-name" value="${patient.name}" required>
                        </div>
                        <div class="form-group">
                            <label for="edit-patient-email">
                                <i class="fas fa-envelope"></i> Email Address *
                            </label>
                            <input type="email" id="edit-patient-email" value="${patient.email}" required>
                        </div>
                        <div class="form-group">
                            <label for="edit-patient-phone">
                                <i class="fas fa-phone"></i> Phone Number *
                            </label>
                            <input type="tel" id="edit-patient-phone" value="${patient.phone}" required>
                        </div>
                        <div class="form-group">
                            <label for="edit-patient-birthdate">
                                <i class="fas fa-calendar"></i> Date of Birth *
                            </label>
                            <input type="date" id="edit-patient-birthdate" value="${birthDate}" required>
                        </div>
                    </div>
                    
                    <div class="form-message" id="edit-patient-message"></div>
                    
                    <div class="modal-actions">
                        <button type="submit" class="btn-submit">
                            <i class="fas fa-save"></i> Update Patient
                        </button>
                        <button type="button" class="btn-secondary" onclick="closeModal()">
                            <i class="fas fa-times"></i> Cancel
                        </button>
                    </div>
                </form>
            </div>
        `;
        
        document.getElementById('edit-patient-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const updatedPatient = {
                name: document.getElementById('edit-patient-name').value.trim(),
                email: document.getElementById('edit-patient-email').value.trim(),
                phone: document.getElementById('edit-patient-phone').value.trim(),
                birthDate: new Date(document.getElementById('edit-patient-birthdate').value).toISOString()
            };
            
            // Validation
            if (!updatedPatient.name || !updatedPatient.email || !updatedPatient.phone) {
                showFormMessage('Please fill all required fields', 'error', 'edit-patient-message');
                return;
            }
            
            if (!isValidEmail(updatedPatient.email)) {
                showFormMessage('Please enter a valid email address', 'error', 'edit-patient-message');
                return;
            }
            
            try {
                const updateResponse = await fetch(`${API_BASE_URL}/api/patients/${patientId}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(updatedPatient)
                });
                
                const updateData = await updateResponse.json();
                
                if (updateResponse.ok) {
                    showFormMessage('Patient updated successfully!', 'success', 'edit-patient-message');
                    setTimeout(() => {
                        closeModal();
                        loadPatients();
                        populateAppointmentFormSelects();
                        updateDashboardStats();
                        showToast('Patient updated successfully', 'success');
                    }, 1500);
                } else {
                    showFormMessage(`Error: ${updateData.error || 'Failed to update patient'}`, 'error', 'edit-patient-message');
                }
            } catch (error) {
                console.error('Error updating patient:', error);
                showFormMessage('Failed to update patient. Please check your connection.', 'error', 'edit-patient-message');
            }
        });
        
        document.getElementById('modal-title').innerHTML = `<i class="fas fa-user-edit"></i> Edit Patient`;
        openModal();
    } catch (error) {
        console.error('Error fetching patient for edit:', error);
        showToast('Failed to load patient data', 'error');
    }
}

// Delete Patient
async function deletePatient(patientId, patientName) {
    if (!confirm(`Are you sure you want to delete patient "${patientName}"? This action cannot be undone.`)) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/api/patients/${patientId}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            showToast('Patient deleted successfully!', 'success');
            await loadPatients();
            await populateAppointmentFormSelects();
            updateDashboardStats();
        } else {
            const data = await response.json();
            showToast(`Error: ${data.error || 'Failed to delete patient'}`, 'error');
        }
    } catch (error) {
        console.error('Error deleting patient:', error);
        showToast('Failed to delete patient. Please check your connection.', 'error');
    }
}

// View Doctor Details
async function viewDoctor(doctorId) {
    try {
        const response = await fetch(`${API_BASE_URL}/api/doctors/${doctorId}`);
        if (!response.ok) throw new Error('Failed to fetch doctor data');
        
        const data = await response.json();
        const doctor = data.data;
        
        const createdAt = new Date(doctor.createdAt).toLocaleDateString();
        
        const modalBody = document.getElementById('modal-body');
        modalBody.innerHTML = `
            <div class="modal-doctor">
                <div class="doctor-header">
                    <div class="doctor-avatar large">
                        <i class="fas fa-user-md"></i>
                    </div>
                    <div class="doctor-info">
                        <h3>Dr. ${doctor.name}</h3>
                        <p>${doctor.specialty || 'General Medicine'}</p>
                    </div>
                </div>
                
                <div class="doctor-details">
                    <div class="detail-section">
                        <h4><i class="fas fa-info-circle"></i> Professional Information</h4>
                        <div class="detail-grid">
                            <div class="detail-item">
                                <span class="label">Specialty</span>
                                <span class="value">${doctor.specialty || 'Not specified'}</span>
                            </div>
                            <div class="detail-item">
                                <span class="label">Qualifications</span>
                                <span class="value">${doctor.qualification || 'Not specified'}</span>
                            </div>
                            <div class="detail-item">
                                <span class="label">Experience</span>
                                <span class="value">${doctor.experience || 'Not specified'}</span>
                            </div>
                            <div class="detail-item">
                                <span class="label">Member Since</span>
                                <span class="value">${createdAt}</span>
                            </div>
                        </div>
                    </div>
                    
                    <div class="detail-section">
                        <h4><i class="fas fa-calendar-check"></i> Upcoming Appointments</h4>
                        <div id="doctor-appointments" class="appointments-mini">
                            <p class="loading">Loading appointments...</p>
                        </div>
                    </div>
                </div>
                
                <div class="modal-actions">
                    <button class="btn-primary" onclick="editDoctor('${doctor._id}')">
                        <i class="fas fa-edit"></i> Edit Doctor
                    </button>
                    <button class="btn-secondary" onclick="closeModal()">
                        <i class="fas fa-times"></i> Close
                    </button>
                </div>
            </div>
        `;
        
        // Load doctor's appointments
        setTimeout(async () => {
            try {
                const appointmentsRes = await fetch(`${API_BASE_URL}/api/appointments/doctor/${doctorId}`);
                if (appointmentsRes.ok) {
                    const appointmentsData = await appointmentsRes.json();
                    const doctorAppointments = appointmentsData.data || [];
                    
                    const appointmentsContainer = document.getElementById('doctor-appointments');
                    if (doctorAppointments.length) {
                        let html = '';
                        const upcoming = doctorAppointments
                            .filter(app => new Date(app.startAt) > new Date() && app.status === 'scheduled')
                            .slice(0, 3);
                        
                        if (upcoming.length) {
                            upcoming.forEach(app => {
                                const date = new Date(app.startAt).toLocaleDateString();
                                const patientName = app.patientId ? app.patientId.name : 'Unknown Patient';
                                html += `
                                    <div class="mini-appointment">
                                        <span class="date">${date}</span>
                                        <span class="patient">${patientName}</span>
                                        <span class="status status-${app.status}">${app.status}</span>
                                    </div>
                                `;
                            });
                        } else {
                            html = '<p class="no-data">No upcoming appointments</p>';
                        }
                        appointmentsContainer.innerHTML = html;
                    } else {
                        appointmentsContainer.innerHTML = '<p class="no-data">No appointments scheduled</p>';
                    }
                }
            } catch (error) {
                console.error('Error loading doctor appointments:', error);
            }
        }, 100);
        
        document.getElementById('modal-title').innerHTML = `<i class="fas fa-user-md"></i> Doctor Details`;
        openModal();
    } catch (error) {
        console.error('Error fetching doctor details:', error);
        showToast('Failed to load doctor details', 'error');
    }
}

// Edit Doctor (Similar to edit patient but for doctors)
async function editDoctor(doctorId) {
    try {
        const response = await fetch(`${API_BASE_URL}/api/doctors/${doctorId}`);
        if (!response.ok) throw new Error('Failed to fetch doctor data');
        
        const data = await response.json();
        const doctor = data.data;
        
        const modalBody = document.getElementById('modal-body');
        modalBody.innerHTML = `
            <div class="modal-form">
                <div class="form-header">
                    <h3><i class="fas fa-user-md"></i> Edit Doctor</h3>
                    <p>Update doctor information</p>
                </div>
                
                <form id="edit-doctor-form">
                    <div class="form-grid">
                        <div class="form-group">
                            <label for="edit-doctor-name">
                                <i class="fas fa-user"></i> Doctor Name *
                            </label>
                            <input type="text" id="edit-doctor-name" value="${doctor.name}" required>
                        </div>
                        <div class="form-group">
                            <label for="edit-doctor-specialty">
                                <i class="fas fa-stethoscope"></i> Specialty *
                            </label>
                            <select id="edit-doctor-specialty" required>
                                <option value="">Select Specialty</option>
                                <option value="Cardiology" ${doctor.specialty === 'Cardiology' ? 'selected' : ''}>Cardiology</option>
                                <option value="Dermatology" ${doctor.specialty === 'Dermatology' ? 'selected' : ''}>Dermatology</option>
                                <option value="Neurology" ${doctor.specialty === 'Neurology' ? 'selected' : ''}>Neurology</option>
                                <option value="Pediatrics" ${doctor.specialty === 'Pediatrics' ? 'selected' : ''}>Pediatrics</option>
                                <option value="Orthopedics" ${doctor.specialty === 'Orthopedics' ? 'selected' : ''}>Orthopedics</option>
                                <option value="Gynecology" ${doctor.specialty === 'Gynecology' ? 'selected' : ''}>Gynecology</option>
                                <option value="Psychiatry" ${doctor.specialty === 'Psychiatry' ? 'selected' : ''}>Psychiatry</option>
                                <option value="Dentistry" ${doctor.specialty === 'Dentistry' ? 'selected' : ''}>Dentistry</option>
                                <option value="Ophthalmology" ${doctor.specialty === 'Ophthalmology' ? 'selected' : ''}>Ophthalmology</option>
                                <option value="Surgery" ${doctor.specialty === 'Surgery' ? 'selected' : ''}>Surgery</option>
                            </select>
                        </div>
                        <div class="form-group full-width">
                            <label for="edit-doctor-qualification">
                                <i class="fas fa-graduation-cap"></i> Qualifications
                            </label>
                            <textarea id="edit-doctor-qualification" rows="3">${doctor.qualification || ''}</textarea>
                        </div>
                    </div>
                    
                    <div class="form-message" id="edit-doctor-message"></div>
                    
                    <div class="modal-actions">
                        <button type="submit" class="btn-submit">
                            <i class="fas fa-save"></i> Update Doctor
                        </button>
                        <button type="button" class="btn-secondary" onclick="closeModal()">
                            <i class="fas fa-times"></i> Cancel
                        </button>
                    </div>
                </form>
            </div>
        `;
        
        document.getElementById('edit-doctor-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const updatedDoctor = {
                name: document.getElementById('edit-doctor-name').value.trim(),
                specialty: document.getElementById('edit-doctor-specialty').value,
                qualification: document.getElementById('edit-doctor-qualification').value.trim()
            };
            
            // Validation
            if (!updatedDoctor.name || !updatedDoctor.specialty) {
                showFormMessage('Please fill all required fields', 'error', 'edit-doctor-message');
                return;
            }
            
            try {
                const updateResponse = await fetch(`${API_BASE_URL}/api/doctors/${doctorId}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(updatedDoctor)
                });
                
                const updateData = await updateResponse.json();
                
                if (updateResponse.ok) {
                    showFormMessage('Doctor updated successfully!', 'success', 'edit-doctor-message');
                    setTimeout(() => {
                        closeModal();
                        loadDoctors();
                        populateAppointmentFormSelects();
                        updateDashboardStats();
                        showToast('Doctor updated successfully', 'success');
                    }, 1500);
                } else {
                    showFormMessage(`Error: ${updateData.error || 'Failed to update doctor'}`, 'error', 'edit-doctor-message');
                }
            } catch (error) {
                console.error('Error updating doctor:', error);
                showFormMessage('Failed to update doctor. Please check your connection.', 'error', 'edit-doctor-message');
            }
        });
        
        document.getElementById('modal-title').innerHTML = `<i class="fas fa-user-md"></i> Edit Doctor`;
        openModal();
    } catch (error) {
        console.error('Error fetching doctor for edit:', error);
        showToast('Failed to load doctor data', 'error');
    }
}

// Delete Doctor
async function deleteDoctor(doctorId, doctorName) {
    if (!confirm(`Are you sure you want to delete doctor "${doctorName}"? This action cannot be undone.`)) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/api/doctors/${doctorId}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            showToast('Doctor deleted successfully!', 'success');
            await loadDoctors();
            await populateAppointmentFormSelects();
            updateDashboardStats();
        } else {
            const data = await response.json();
            showToast(`Error: ${data.error || 'Failed to delete doctor'}`, 'error');
        }
    } catch (error) {
        console.error('Error deleting doctor:', error);
        showToast('Failed to delete doctor. Please check your connection.', 'error');
    }
}

// View Appointment Details
async function viewAppointment(appointmentId) {
    try {
        const response = await fetch(`${API_BASE_URL}/api/appointments/${appointmentId}`);
        if (!response.ok) throw new Error('Failed to fetch appointment data');
        
        const data = await response.json();
        const appointment = data.data;
        
        const startAt = new Date(appointment.startAt);
        const endAt = new Date(appointment.endAt);
        const duration = Math.round((endAt - startAt) / (1000 * 60)); // in minutes
        const patientName = appointment.patientId ? appointment.patientId.name : 'Unknown Patient';
        const doctorName = appointment.doctorId ? `Dr. ${appointment.doctorId.name}` : 'Unknown Doctor';
        
        const modalBody = document.getElementById('modal-body');
        modalBody.innerHTML = `
            <div class="modal-appointment">
                <div class="appointment-header">
                    <div class="appointment-time-large">
                        <span class="time">${startAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        <span class="date">${startAt.toLocaleDateString()}</span>
                    </div>
                    <span class="appointment-status large status-${appointment.status}">
                        ${appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1)}
                    </span>
                </div>
                
                <div class="appointment-details">
                    <div class="detail-section">
                        <h4><i class="fas fa-info-circle"></i> Appointment Information</h4>
                        <div class="detail-grid">
                            <div class="detail-item">
                                <span class="label">Patient</span>
                                <span class="value">${patientName}</span>
                            </div>
                            <div class="detail-item">
                                <span class="label">Doctor</span>
                                <span class="value">${doctorName}</span>
                            </div>
                            <div class="detail-item">
                                <span class="label">Date & Time</span>
                                <span class="value">${startAt.toLocaleString()}</span>
                            </div>
                            <div class="detail-item">
                                <span class="label">Duration</span>
                                <span class="value">${duration} minutes</span>
                            </div>
                            <div class="detail-item">
                                <span class="label">Type</span>
                                <span class="value">${appointment.type || 'Regular Checkup'}</span>
                            </div>
                        </div>
                    </div>
                    
                    ${appointment.notes ? `
                    <div class="detail-section">
                        <h4><i class="fas fa-sticky-note"></i> Notes</h4>
                        <div class="notes">
                            ${appointment.notes}
                        </div>
                    </div>
                    ` : ''}
                </div>
                
                <div class="modal-actions">
                    <button class="btn-primary" onclick="editAppointment('${appointment._id}')">
                        <i class="fas fa-edit"></i> Edit Appointment
                    </button>
                    <button class="btn-secondary" onclick="closeModal()">
                        <i class="fas fa-times"></i> Close
                    </button>
                </div>
            </div>
        `;
        
        document.getElementById('modal-title').innerHTML = `<i class="fas fa-calendar-check"></i> Appointment Details`;
        openModal();
    } catch (error) {
        console.error('Error fetching appointment details:', error);
        showToast('Failed to load appointment details', 'error');
    }
}

// Edit Appointment (Implementation similar to edit patient/doctor)
async function editAppointment(appointmentId) {
    // Implementation similar to previous editAppointment function
    // Would include form to update appointment details
    showToast('Edit appointment feature coming soon!', 'info');
}

// Delete Appointment
async function deleteAppointment(appointmentId) {
    if (!confirm('Are you sure you want to delete this appointment? This action cannot be undone.')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/api/appointments/${appointmentId}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            showToast('Appointment deleted successfully!', 'success');
            await loadAppointments();
            updateDashboardStats();
            updateCharts();
        } else {
            const data = await response.json();
            showToast(`Error: ${data.error || 'Failed to delete appointment'}`, 'error');
        }
    } catch (error) {
        console.error('Error deleting appointment:', error);
        showToast('Failed to delete appointment. Please check your connection.', 'error');
    }
}

// Modal Functions
function openModal() {
    document.getElementById('modal').style.display = 'block';
    document.body.style.overflow = 'hidden';
}

function closeModal() {
    document.getElementById('modal').style.display = 'none';
    document.body.style.overflow = 'auto';
    document.getElementById('modal-body').innerHTML = '';
}

// Toast Notification
function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type}`;
    toast.style.display = 'block';
    
    setTimeout(() => {
        toast.style.display = 'none';
    }, 3000);
}

// Form Message
function showFormMessage(message, type, elementId) {
    const element = document.getElementById(elementId);
    element.textContent = message;
    element.className = `form-message ${type}`;
}

// Global Search
function handleGlobalSearch(e) {
    const searchTerm = e.target.value.toLowerCase().trim();
    
    if (!searchTerm) return;
    
    // Search across patients, doctors, and appointments
    const results = {
        patients: patients.filter(p => 
            p.name.toLowerCase().includes(searchTerm) ||
            p.email.toLowerCase().includes(searchTerm)
        ),
        doctors: doctors.filter(d => 
            d.name.toLowerCase().includes(searchTerm) ||
            (d.specialty && d.specialty.toLowerCase().includes(searchTerm))
        ),
        appointments: appointments.filter(a => {
            const patientName = a.patientId ? a.patientId.name.toLowerCase() : '';
            const doctorName = a.doctorId ? a.doctorId.name.toLowerCase() : '';
            return patientName.includes(searchTerm) || doctorName.includes(searchTerm);
        })
    };
    
    // Show search results in a modal or dropdown
    if (results.patients.length > 0 || results.doctors.length > 0 || results.appointments.length > 0) {
        showSearchResults(results);
    }
}

// Show Search Results
function showSearchResults(results) {
    // This would typically show results in a dropdown
    // For now, just show a toast with count
    const total = results.patients.length + results.doctors.length + results.appointments.length;
    showToast(`Found ${total} results for your search`, 'info');
}

// Utility Functions
function isValidEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

function isValidPhone(phone) {
    // Basic phone validation - allows various formats
    const re = /^[\d\s\-\+\(\)]{10,}$/;
    return re.test(phone);
}

function getTimeAgo(date) {
    const now = new Date();
    const diff = now - date;
    
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 30) return `${days}d ago`;
    
    const months = Math.floor(days / 30);
    if (months < 12) return `${months}mo ago`;
    
    const years = Math.floor(months / 12);
    return `${years}y ago`;
}

// Report Generation
function showReport() {
    const totalPatients = patients.length;
    const totalDoctors = doctors.length;
    const totalAppointments = appointments.length;
    const scheduledAppointments = appointments.filter(a => a.status === 'scheduled').length;
    const completedAppointments = appointments.filter(a => a.status === 'completed').length;
    
    const report = `
        Hospital Report - ${new Date().toLocaleDateString()}
        =========================================
        Total Patients: ${totalPatients}
        Total Doctors: ${totalDoctors}
        Total Appointments: ${totalAppointments}
        Scheduled Appointments: ${scheduledAppointments}
        Completed Appointments: ${completedAppointments}
        =========================================
        Generated by MediCare Hub
    `;
    
    // In a real app, you would generate a PDF or download a file
    // For now, show in a modal
    const modalBody = document.getElementById('modal-body');
    modalBody.innerHTML = `
        <div class="modal-report">
            <h3><i class="fas fa-file-medical"></i> Hospital Report</h3>
            <div class="report-content">
                <pre>${report}</pre>
            </div>
            <div class="modal-actions">
                <button class="btn-primary" onclick="downloadReport()">
                    <i class="fas fa-download"></i> Download Report
                </button>
                <button class="btn-secondary" onclick="closeModal()">
                    <i class="fas fa-times"></i> Close
                </button>
            </div>
        </div>
    `;
    
    document.getElementById('modal-title').innerHTML = `<i class="fas fa-file-medical"></i> Generate Report`;
    openModal();
}

function downloadReport() {
    // In a real app, this would trigger a file download
    showToast('Report download feature coming soon!', 'info');
}

// Add CSS for modal content
const modalStyles = `
    .modal-patient,
    .modal-doctor,
    .modal-appointment,
    .modal-report,
    .modal-form {
        padding: 20px;
    }
    
    .patient-header,
    .doctor-header {
        display: flex;
        align-items: center;
        gap: 20px;
        margin-bottom: 30px;
        padding-bottom: 20px;
        border-bottom: 1px solid var(--gray-light);
    }
    
    .patient-avatar,
    .doctor-avatar {
        width: 80px;
        height: 80px;
        border-radius: 50%;
        background: linear-gradient(135deg, var(--primary), var(--secondary));
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-size: 32px;
    }
    
    .doctor-avatar.large {
        width: 100px;
        height: 100px;
        font-size: 40px;
    }
    
    .patient-info h3,
    .doctor-info h3 {
        font-size: 24px;
        font-weight: 700;
        margin-bottom: 5px;
    }
    
    .patient-info p,
    .doctor-info p {
        color: var(--gray);
        font-size: 16px;
    }
    
    .detail-section {
        margin-bottom: 30px;
    }
    
    .detail-section h4 {
        font-size: 18px;
        font-weight: 600;
        margin-bottom: 15px;
        color: var(--dark);
        display: flex;
        align-items: center;
        gap: 10px;
    }
    
    .detail-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: 15px;
    }
    
    .detail-item {
        background: var(--light);
        padding: 15px;
        border-radius: var(--border-radius-sm);
    }
    
    .detail-item .label {
        display: block;
        font-size: 12px;
        color: var(--gray);
        margin-bottom: 5px;
        text-transform: uppercase;
        letter-spacing: 0.5px;
    }
    
    .detail-item .value {
        font-size: 16px;
        font-weight: 500;
        color: var(--dark);
    }
    
    .appointments-mini {
        display: flex;
        flex-direction: column;
        gap: 10px;
    }
    
    .mini-appointment {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 12px 15px;
        background: var(--light);
        border-radius: var(--border-radius-sm);
        font-size: 14px;
    }
    
    .mini-appointment .date {
        font-weight: 600;
        color: var(--dark);
    }
    
    .mini-appointment .patient,
    .mini-appointment .doctor {
        color: var(--gray);
    }
    
    .mini-appointment .status {
        font-size: 11px;
        padding: 3px 8px;
        border-radius: 10px;
        font-weight: 600;
    }
    
    .appointment-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 30px;
        padding-bottom: 20px;
        border-bottom: 1px solid var(--gray-light);
    }
    
    .appointment-time-large {
        text-align: center;
    }
    
    .appointment-time-large .time {
        display: block;
        font-size: 32px;
        font-weight: 700;
        color: var(--dark);
        margin-bottom: 5px;
    }
    
    .appointment-time-large .date {
        font-size: 16px;
        color: var(--gray);
    }
    
    .appointment-status.large {
        padding: 10px 20px;
        font-size: 16px;
        border-radius: 20px;
    }
    
    .notes {
        background: var(--light);
        padding: 20px;
        border-radius: var(--border-radius-sm);
        font-size: 14px;
        line-height: 1.6;
        color: var(--dark);
    }
    
    .report-content {
        background: var(--light);
        padding: 20px;
        border-radius: var(--border-radius-sm);
        margin-bottom: 30px;
    }
    
    .report-content pre {
        font-family: 'Courier New', monospace;
        font-size: 14px;
        line-height: 1.5;
        color: var(--dark);
        white-space: pre-wrap;
        word-wrap: break-word;
    }
    
    .user-cell {
        display: flex;
        align-items: center;
        gap: 12px;
    }
    
    .user-avatar {
        width: 36px;
        height: 36px;
        border-radius: 50%;
        background: linear-gradient(135deg, var(--primary), var(--secondary));
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-size: 14px;
    }
    
    .text-center {
        text-align: center;
    }
    
    .no-data {
        text-align: center;
        color: var(--gray);
        padding: 20px;
        font-style: italic;
    }
    
    .loading {
        text-align: center;
        color: var(--gray);
        padding: 10px;
    }
    
    .table-actions {
        display: flex;
        gap: 8px;
    }
`;

// Add styles to document
const styleSheet = document.createElement('style');
styleSheet.textContent = modalStyles;
document.head.appendChild(styleSheet);