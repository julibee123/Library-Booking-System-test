<?php
session_start();

// Authentication removed as per user request
// Set default view identities
$_SESSION['user_id'] = 1; 
$firstName = "Guest";
$studentInitials = "G";
$studentEmail = "guest@datalib.local";
?>
<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Library Booking System</title>
    <!-- Modern Typography: Outfit -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&display=swap"
        rel="stylesheet">
    <link rel="stylesheet" href="css/style.css">
</head>

<body>
    <!-- Main Header Component -->
    <?php include 'components/header.php'; ?>

    <!-- User Account Sidebar -->
    <div class="user-sidebar" id="user-sidebar">
        <div class="sidebar-header">
            <div class="avatar-large"><?= htmlspecialchars($studentInitials) ?></div>
            <h3><?= htmlspecialchars($firstName) ?></h3>
            <p><?= htmlspecialchars($studentEmail) ?></p>
        </div>
    </div>

    <main class="dashboard">
        <div class="tabs-nav">
            <button class="tab-btn active" data-tab="explore">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                Explore & Book
            </button>
            <button class="tab-btn" data-tab="appointments">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="8.5" cy="7" r="4"></circle><polyline points="17 11 19 13 23 9"></polyline></svg>
                My Appointments
            </button>
        </div>

        <div class="tab-content">
            <!-- Explore Tab Pane -->
            <div class="tab-pane active" id="explore-pane">
                <div class="calendar-hero">
                    <div class="calendar-card">
                        <div class="calendar-top">
                            <h2 id="calendar-month-year">Month Year</h2>
                            <div class="calendar-controls">
                                <button class="btn btn-outline btn-sm" id="prev-month">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24"
                                        fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"
                                        stroke-linejoin="round">
                                        <polyline points="15 18 9 12 15 6"></polyline>
                                    </svg>
                                </button>
                                <button class="btn btn-primary btn-sm" id="today-btn">Today</button>
                                <button class="btn btn-outline btn-sm" id="next-month">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24"
                                        fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"
                                        stroke-linejoin="round">
                                        <polyline points="9 18 15 12 9 6"></polyline>
                                    </svg>
                                </button>
                            </div>
                        </div>
                        <div class="calendar-days-header">
                            <span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span>
                        </div>
                        <div id="calendar-grid" class="calendar-grid-cells">
                            <!-- Populate via JS -->
                        </div>
                    </div>
                    <div class="calendar-legend">
                        <div class="legend-item"><span class="dot dot-available"></span> Available</div>
                        <div class="legend-item"><span class="dot dot-booked"></span> Fully Booked</div>
                        <div class="legend-item"><span class="dot dot-closed"></span> Library Closed</div>
                    </div>
                </div>

            </div>

            <!-- Appointments Tab Pane -->
            <div class="tab-pane" id="appointments-pane">
                <div class="section-title">
                    <h3>My Scheduled Appointments</h3>
                    <p style="color: var(--text-secondary); margin-top: 0.5rem;">Manage and view your upcoming library sessions.</p>
                </div>
                
                <div id="my-appointments-grid" class="sessions-grid" style="margin-top: 2rem;">
                    <div class="loader-container">
                        <div style="margin-bottom: 1rem; opacity: 0.5;">
                            <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                        </div>
                        You don't have any appointments scheduled yet.
                    </div>
                </div>
            </div>
        </div>
    </main>


    <!-- Notification Modal Validation -->
    <div class="modal-overlay" id="success-modal">
        <div class="modal-content success-box">
            <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none"
                stroke="#10b981" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="success-icon">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                <polyline points="22 4 12 14.01 9 11.01"></polyline>
            </svg>
            <h2>Booking Successful!</h2>
            <p>Your reservation has been confirmed. A confirmation email with details has been sent to your address.</p>
            <button class="btn btn-primary" id="btn-close-success" style="margin-top: 1.5rem;">Close</button>
        </div>
    </div>

    <!-- Advanced Booking Modal -->
    <?php include 'components/booking_modal.php'; ?>

    <!-- Facilitator Admin Access -->
    <?php include 'components/admin_login_modal.php'; ?>
    
    <!-- Facilitators Modal -->
    <?php include 'components/facilitators_modal.php'; ?>

    <footer class="app-footer">
        <div class="footer-grid">
            <div class="footer-section">
                <h4>Opening Hours</h4>
                <ul>
                    <li><span>Monday - Friday</span> <strong>7:30 AM - 7:00 PM</strong></li>
                    <li><span>Saturday</span> <strong>8:00 AM - 5:00 PM</strong></li>
                    <li><span>Sunday</span> <strong style="color: var(--danger)">Closed</strong></li>
                </ul>
            </div>
            <div class="footer-section">
                <h4>Location</h4>
                <p>AUF Main Library<br>Angeles City, Pampanga<br>Philippines</p>
            </div>
            <div class="footer-section">
                <h4>Contact Us</h4>
                <p>Email: library@auf.edu.ph<br>Phone: (045) 625-2888 local 712</p>
            </div>
        </div>
        <div class="footer-bottom">
            &copy; <?= date('Y') ?> Angeles University Foundation Library. All Rights Reserved.
        </div>
    </footer>

    <script src="js/app.js"></script>
</body>

</html>