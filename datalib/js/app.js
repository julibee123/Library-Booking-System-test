document.addEventListener('DOMContentLoaded', () => {

    const grid = document.getElementById('sessions-grid');
    const refreshBtn = document.getElementById('refresh-btn');

    // Modals
    const successModal = document.getElementById('success-modal');
    const closeSuccessBtn = document.getElementById('btn-close-success');

    // Advanced Booking References
    const advBookingModal = document.getElementById('advanced-booking-modal');
    const advBookingForm = document.getElementById('advanced-booking-form');
    const advTopicSelect = document.getElementById('adv-topic-select');

    // User Sidebar References
    const avatarBtn = document.getElementById('avatar-btn');
    const userSidebar = document.getElementById('user-sidebar');

    let scrollTimeout = null;
    let clickTimer = null;
    let selectedFacId = null;


    if (avatarBtn && userSidebar) {
        avatarBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            userSidebar.classList.toggle('active');
        });

        document.addEventListener('click', (e) => {
            if (userSidebar.classList.contains('active') && !userSidebar.contains(e.target) && e.target !== avatarBtn && !avatarBtn.contains(e.target)) {
                userSidebar.classList.remove('active');
            }
        });
    }




    // Scroll Awareness Logic
    const header = document.querySelector('header');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    });

    // Tab Switching Logic
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabPanes = document.querySelectorAll('.tab-pane');

    if (tabBtns.length > 0) {
        tabBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const targetTab = btn.getAttribute('data-tab');

                // Update buttons
                tabBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');

                // Update panes
                tabPanes.forEach(pane => {
                    pane.classList.remove('active');
                    if (pane.id === `${targetTab}-pane`) {
                        pane.classList.add('active');
                    }
                });

                if (targetTab === 'appointments') {
                    loadAppointments();
                }
            });
        });
    }

    // Calendar State
    let currentMonth = new Date().getMonth();
    let currentYear = new Date().getFullYear();
    let selectedDate = new Date().toISOString().split('T')[0];
    let allSessions = [];

    const monthDisplay = document.getElementById('calendar-month-year');
    const calendarGrid = document.getElementById('calendar-grid');
    const prevMonthBtn = document.getElementById('prev-month');
    const nextMonthBtn = document.getElementById('next-month');
    const todayBtn = document.getElementById('today-btn');
    const selectedDateLabel = document.getElementById('selected-date-label');

    // Calendar Navigation Listeners
    if (prevMonthBtn) {
        prevMonthBtn.addEventListener('click', () => {
            currentMonth--;
            if (currentMonth < 0) {
                currentMonth = 11;
                currentYear--;
            }
            updateCalendar();
        });
    }

    if (nextMonthBtn) {
        nextMonthBtn.addEventListener('click', () => {
            currentMonth++;
            if (currentMonth > 11) {
                currentMonth = 0;
                currentYear++;
            }
            updateCalendar();
        });
    }

    if (todayBtn) {
        todayBtn.addEventListener('click', () => {
            const now = new Date();
            currentMonth = now.getMonth();
            currentYear = now.getFullYear();
            selectedDate = now.toISOString().split('T')[0];
            updateCalendar();
        });
    }

    // Main logic to refresh calendar view
    async function updateCalendar(forceFetch = false) {
        const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
        if (monthDisplay) {
            monthDisplay.textContent = `${monthNames[currentMonth]} ${currentYear}`;
        }

        if (allSessions.length === 0 || forceFetch) {
            try {
                const res = await fetch('api.php?action=get_appointments');
                const data = await res.json();
                if (data.success) allSessions = data.appointments;
            } catch (e) {
                console.error("Failed to sync sessions:", e);
            }
        }

        renderCalendarGrid();
    }

    function renderCalendarGrid() {
        if (!calendarGrid) return;
        calendarGrid.innerHTML = '';

        const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay();
        const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
        const prevMonthLastDay = new Date(currentYear, currentMonth, 0).getDate();

        // Previous month padding cells
        for (let i = firstDayOfMonth - 1; i >= 0; i--) {
            const cell = createCell(prevMonthLastDay - i, true);
            calendarGrid.appendChild(cell);
        }

        // Current month cells
        const todayStr = new Date().toISOString().split('T')[0];
        for (let i = 1; i <= daysInMonth; i++) {
            const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
            const cell = createCell(i, false, dateStr === todayStr, dateStr === selectedDate);

            // Check for sessions on this day
            const daySessions = allSessions.filter(s => s.date_time.startsWith(dateStr) && s.booking_status !== 'Cancelled');
            if (daySessions.length > 0) {
                const dotContainer = cell.querySelector('.day-content');

                const dot = document.createElement('div');
                dot.className = `event-dot dot-booked`;
                dotContainer.appendChild(dot);

                if (daySessions.length > 1) {
                    const count = document.createElement('span');
                    count.style.fontSize = '0.7rem';
                    count.style.color = 'var(--text-secondary)';
                    count.textContent = `${daySessions.length} slots`;
                    dotContainer.appendChild(count);
                }
            } else {
                // If it's a weekend (Sat/Sun), mark as closed for demo
                const dayOfWeek = new Date(currentYear, currentMonth, i).getDay();
                if (dayOfWeek === 0 || dayOfWeek === 6) {
                    const dot = document.createElement('div');
                    dot.className = 'event-dot dot-closed';
                    cell.querySelector('.day-content').appendChild(dot);
                }
            }

            let longPressTimer = null;
            let longPressTriggered = false;

            const clearLongPress = () => {
                if (longPressTimer) {
                    clearTimeout(longPressTimer);
                    longPressTimer = null;
                }
            };

            cell.addEventListener('pointerdown', (e) => {
                // Only start long-press for primary pointer (touch or left-click)
                if (e.pointerType === 'mouse' && e.button !== 0) return;

                longPressTriggered = false;
                longPressTimer = setTimeout(() => {
                    longPressTriggered = true;
                    if (clickTimer) clearTimeout(clickTimer);
                    if (scrollTimeout) clearTimeout(scrollTimeout);

                    e.stopPropagation();
                    selectedDate = dateStr;
                    openAdvancedBooking(dateStr);
                }, 600); // long press duration
            });

            ['pointerup', 'pointerleave', 'pointercancel'].forEach(evt => {
                cell.addEventListener(evt, () => clearLongPress());
            });

            cell.addEventListener('click', () => {
                if (longPressTriggered) return;
                if (clickTimer) clearTimeout(clickTimer);

                clickTimer = setTimeout(() => {
                    selectedDate = dateStr;
                    document.querySelectorAll('.calendar-cell').forEach(c => c.classList.remove('selected'));
                    cell.classList.add('selected');
                    openAdvancedBooking(dateStr);
                }, 200); // Brief delay for dblclick awareness
            });

            cell.addEventListener('dblclick', (e) => {
                if (longPressTriggered) return;
                if (clickTimer) clearTimeout(clickTimer);
                if (scrollTimeout) clearTimeout(scrollTimeout);

                e.stopPropagation();
                selectedDate = dateStr;
                openAdvancedBooking(dateStr);
            });

            calendarGrid.appendChild(cell);
        }

        // Next month padding cells to complete 6-row grid (42 cells)
        const totalUsed = firstDayOfMonth + daysInMonth;
        const paddingNeeded = 42 - totalUsed;
        for (let i = 1; i <= paddingNeeded; i++) {
            const cell = createCell(i, true);
            calendarGrid.appendChild(cell);
        }
    }

    function createCell(day, inactive, isToday, isSelected) {
        const cell = document.createElement('div');
        cell.className = `calendar-cell ${inactive ? 'inactive' : ''} ${isToday ? 'today' : ''} ${isSelected ? 'selected' : ''}`;
        cell.innerHTML = `
            <span class="day-number">${day}</span>
            <div class="day-content"></div>
        `;
        return cell;
    }



    // Facilitators & Admin Access Logic
    const adminLoginModal = document.getElementById('admin-login-modal');
    const adminLoginForm = document.getElementById('admin-login-form');
    let isFacilitatorAuthenticated = false;

    const facilitatorsModal = document.getElementById('facilitators-modal');
    const facilitatorsBtn = document.getElementById('view-facilitators-btn');
    const facilitatorsList = document.getElementById('facilitators-list');

    if (facilitatorsBtn) {
        facilitatorsBtn.addEventListener('click', (e) => {
            e.preventDefault();
            if (isFacilitatorAuthenticated) {
                facilitatorsModal.classList.add('active');
                loadFacilitators();
            } else {
                adminLoginModal.classList.add('active');
                document.getElementById('admin-password').focus();
            }
        });
    }

    if (adminLoginForm) {
        adminLoginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const pass = document.getElementById('admin-password').value;
            const errorMsg = document.getElementById('admin-error');

            // Hardcoded management password for Demo
            if (pass === 'admin') {
                isFacilitatorAuthenticated = true;
                adminLoginModal.classList.remove('active');
                adminLoginForm.reset();
                errorMsg.style.display = 'none';

                // Proceed to facilitators modal
                facilitatorsModal.classList.add('active');
                loadFacilitators();
            } else {
                errorMsg.style.display = 'block';
                document.getElementById('admin-password').classList.add('shake');
                setTimeout(() => document.getElementById('admin-password').classList.remove('shake'), 400);
            }
        });
    }

    async function loadFacilitators() {
        if (!facilitatorsList) return;
        facilitatorsList.innerHTML = '<div class="loader-container">Fetching instructors...</div>';

        try {
            const res = await fetch('api.php?action=get_facilitators');
            const data = await res.json();

            if (data.success) {
                renderFacilitators(data.facilitators);
            }
        } catch (e) {
            console.error(e);
        }
    }

    function renderFacilitators(facilitators) {
        facilitatorsList.innerHTML = '';
        facilitators.forEach(f => {
            const card = document.createElement('div');
            card.className = 'facilitator-card';
            card.style.position = 'relative';
            card.innerHTML = `
                <div style="position: absolute; top: 0.75rem; right: 0.75rem; display: flex; gap: 0.25rem;">
                    <button class="btn-icon" title="Edit Instructor" onclick="handleEditFacilitator(${f.id}, '${f.name.replace(/'/g, "\\'")}', '${f.expertise ? f.expertise.replace(/'/g, "\\'") : ''}')">
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                    </button>
                    <button class="btn-icon" title="Remove Instructor" style="color: var(--danger);" onclick="handleDeleteFacilitator(${f.id}, '${f.name.replace(/'/g, "\\'")}')">
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
                    </button>
                </div>
                <div class="fac-avatar">${f.name.charAt(0)}</div>
                <div class="fac-info">
                    <h4>${f.name}</h4>
                    <p>${f.expertise}</p>
                    <div style="display: flex; gap: 0.5rem; margin-top: 1rem;">
                        <button class="btn btn-primary btn-sm shatter-btn" onclick="handleShatterAndBook(this, ${f.id}, '${f.name}')">
                            Book
                        </button>
                        <button class="btn btn-outline btn-sm" onclick="handleManageHours(${f.id}, '${f.name.replace(/'/g, "\\'")}')">
                            Schedule
                        </button>
                    </div>
                </div>
            `;
            facilitatorsList.appendChild(card);
        });
    }

    const facFormPanel = document.getElementById('facilitator-form-panel');
    const facCrudForm = document.getElementById('fac-crud-form');
    const facFormTitle = document.getElementById('fac-form-title');
    const facSaveBtn = document.getElementById('fac-save-btn');

    window.showFacilitatorForm = () => {
        facFormPanel.style.display = 'block';
        facFormTitle.textContent = 'Add New Instructor';
        facCrudForm.reset();
        document.getElementById('edit-fac-id').value = '';
        document.getElementById('fac-name').focus();

        const facTopics = document.getElementById('fac-topic-ids');
        if (facTopics) {
            facTopics.innerHTML = '';
            allTopics.forEach(t => {
                const opt = document.createElement('option');
                opt.value = t.id;
                opt.textContent = t.name;
                facTopics.appendChild(opt);
            });
        }
    };

    window.hideFacilitatorForm = () => {
        facFormPanel.style.display = 'none';
        facCrudForm.reset();
    };

    window.handleEditFacilitator = (id, name, expertise) => {
        facFormPanel.style.display = 'block';
        facFormTitle.textContent = `Edit Profile: ${name}`;
        document.getElementById('edit-fac-id').value = id;
        document.getElementById('fac-name').value = name;

        const facTopics = document.getElementById('fac-topic-ids');
        if (facTopics) {
            facTopics.innerHTML = '';
            allTopics.forEach(t => {
                const opt = document.createElement('option');
                opt.value = t.id;
                opt.textContent = t.name;
                // Pre-select if expertise string contains topic name
                if (expertise && expertise.includes(t.name)) {
                    opt.selected = true;
                }
                facTopics.appendChild(opt);
            });
        }

        facFormPanel.scrollIntoView({ behavior: 'smooth' });
    };

    window.handleDeleteFacilitator = async (id, name) => {
        if (!confirm(`Are you sure you want to completely remove ${name}? This will also wipe all their scheduled sessions.`)) return;

        try {
            const res = await fetch('api.php?action=delete_facilitator', {
                method: 'POST',
                body: JSON.stringify({ id: id })
            });
            const data = await res.json();
            if (data.success) {
                loadFacilitators();
                await updateCalendar(true);
            }
        } catch (e) { console.error(e); }
    };

    if (facCrudForm) {
        facCrudForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const id = document.getElementById('edit-fac-id').value;
            const name = document.getElementById('fac-name').value;

            const facTopics = document.getElementById('fac-topic-ids');
            const topicIds = Array.from(facTopics.selectedOptions).map(opt => parseInt(opt.value));

            const action = id ? 'update_facilitator' : 'add_facilitator';
            const payload = id ? { id, name, topic_ids: topicIds } : { name, topic_ids: topicIds };

            try {
                const res = await fetch(`api.php?action=${action}`, {
                    method: 'POST',
                    body: JSON.stringify(payload)
                });
                const data = await res.json();
                if (data.success) {
                    hideFacilitatorForm();
                    loadFacilitators();
                } else {
                    alert('Error saving facilitator data.');
                }
            } catch (e) { console.error(e); }
        });
    }

    const managePanel = document.getElementById('facilitator-manage-panel');
    const manageFacName = document.getElementById('manage-facilitator-name');
    const manageFacIdInput = document.getElementById('manage-facilitator-id');
    const manageSessionsList = document.getElementById('manage-sessions-list');
    const addSessionForm = document.getElementById('add-session-form');

    window.handleManageHours = (id, name) => {
        facilitatorsList.style.display = 'none';
        managePanel.style.display = 'block';
        manageFacName.textContent = `Manage Hours for ${name}`;
        manageFacIdInput.value = id;

        const newTopicSelect = document.getElementById('new-session-topic');
        if (newTopicSelect) {
            newTopicSelect.innerHTML = '';
            // Since a session must have a topic, we populate it with all topics
            allTopics.forEach(t => {
                const opt = document.createElement('option');
                opt.value = t.name; // Keep as name string since add_session takes a string topic and DB is string
                opt.textContent = t.name;
                newTopicSelect.appendChild(opt);
            });
        }

        loadFacilitatorSessions(id);
    };

    window.closeManagePanel = () => {
        facilitatorsList.style.display = 'grid';
        managePanel.style.display = 'none';
    };

    async function loadFacilitatorSessions(fid) {
        manageSessionsList.innerHTML = '<div class="loader-container">Loading slots...</div>';

        // Use allSessions if already loaded, or fetch fresh
        if (allSessions.length === 0) await updateCalendar(true);

        const mine = allSessions.filter(s => s.facilitator_id == fid);
        renderManageSlots(mine, fid);
    }

    function renderManageSlots(sessions, fid) {
        if (sessions.length === 0) {
            manageSessionsList.innerHTML = '<p style="text-align: center; color: var(--text-secondary); padding: 1rem;">No hours scheduled yet.</p>';
            return;
        }

        let html = `
            <div style="background: #fff; border: 1px solid var(--border); border-radius: 12px; overflow: hidden; box-shadow: var(--shadow-sm);">
                <table style="width: 100%; border-collapse: collapse;">
                    <thead>
                        <tr style="text-align: left; background: #f8fafc; border-bottom: 2px solid var(--border); color: var(--text-secondary); font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.05em;">
                            <th style="padding: 1rem;">Topic</th>
                            <th style="padding: 1rem;">Schedule</th>
                            <th style="padding: 1rem;">Mode</th>
                            <th style="padding: 1rem;">Status</th>
                            <th style="padding: 1rem; text-align: right;">Action</th>
                        </tr>
                    </thead>
                    <tbody>
        `;

        sessions.forEach(s => {
            const statusColor = s.status === 'AVAILABLE' ? 'var(--success)' : 'var(--danger)';
            html += `
                <tr style="border-bottom: 1px solid var(--border); transition: background 0.2s ease;">
                    <td style="padding: 1rem; font-weight: 600;">${s.topic}</td>
                    <td style="padding: 1rem; font-size: 0.9rem;">${s.date_time}</td>
                    <td style="padding: 1rem;"><span class="badge ${s.mode.toLowerCase() === 'online' ? 'badge-online' : 'badge-onsite'}">${s.mode}</span></td>
                    <td style="padding: 1rem;"><span style="color: ${statusColor}; font-weight: 700; font-size: 0.8rem;">${s.status}</span></td>
                    <td style="padding: 1rem; text-align: right;">
                        ${s.status === 'AVAILABLE' ? `<button class="btn btn-muted btn-sm" style="color: var(--danger); border-color: rgba(207, 34, 46, 0.2);" onclick="handleDeleteSession(${s.id}, ${fid})">Remove</button>` : '<span style="color: var(--text-secondary); font-style: italic; font-size: 0.8rem;">Locked</span>'}
                    </td>
                </tr>
            `;
        });

        html += '</tbody></table></div>';
        manageSessionsList.innerHTML = html;
    }

    window.handleDeleteSession = async (sid, fid) => {
        if (!confirm('Are you sure you want to remove this available slot?')) return;

        const res = await fetch('api.php?action=remove_session', {
            method: 'POST',
            body: JSON.stringify({ session_id: sid })
        });
        const data = await res.json();

        if (data.success) {
            await updateCalendar(true); // Master refresh
            loadFacilitatorSessions(fid); // Panel refresh
        }
    };

    if (addSessionForm) {
        addSessionForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const fid = manageFacIdInput.value;
            const topic = document.getElementById('new-session-topic').value;
            const dt = document.getElementById('new-session-dt').value;
            const mode = document.getElementById('new-session-mode').value;

            const res = await fetch('api.php?action=add_session', {
                method: 'POST',
                body: JSON.stringify({ facilitator_id: fid, topic, date_time: dt, mode })
            });
            const data = await res.json();

            if (data.success) {
                addSessionForm.reset();
                await updateCalendar(true);
                loadFacilitatorSessions(fid);
            } else {
                alert('Error adding session slot.');
            }
        });
    }

    window.handleShatterAndBook = (btn, id, name) => {
        // Prevent multiple clicks
        if (btn.classList.contains('shattered')) return;
        btn.classList.add('shattered');

        const rect = btn.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;

        // Create particles
        const particleCount = 20;
        for (let i = 0; i < particleCount; i++) {
            createParticle(centerX, centerY);
        }

        // Hide button after a tiny delay
        setTimeout(() => {
            btn.style.opacity = '0';
            btn.style.transform = 'scale(0)';
        }, 50);

        // Redirect after the effect
        setTimeout(() => {
            viewInstructorSlots(id, name);
        }, 800);
    };

    function createParticle(x, y) {
        const particle = document.createElement('div');
        particle.className = 'shatter-particle';

        // Random trajectory
        const angle = Math.random() * Math.PI * 2;
        const velocity = 2 + Math.random() * 5;
        const vx = Math.cos(angle) * velocity;
        const vy = Math.sin(angle) * velocity;

        particle.style.left = `${x}px`;
        particle.style.top = `${y}px`;

        // Custom colors (blueish light)
        const colors = ['#ffffff', '#79c0ff', '#2f81f7', '#e0f2fe'];
        particle.style.background = colors[Math.floor(Math.random() * colors.length)];

        document.body.appendChild(particle);

        let posX = x;
        let posY = y;
        let opacity = 1;

        function animate() {
            posX += vx;
            posY += vy;
            opacity -= 0.02;

            particle.style.left = `${posX}px`;
            particle.style.top = `${posY}px`;
            particle.style.opacity = opacity;

            if (opacity > 0) {
                requestAnimationFrame(animate);
            } else {
                particle.remove();
            }
        }

        requestAnimationFrame(animate);
    }

    window.viewInstructorSlots = (id, name) => {
        facilitatorsModal.classList.remove('active');
        // Filter current list to only this instructor
        const filtered = allSessions.filter(s => s.facilitator_id == id);
        selectedDateLabel.textContent = `Sessions with ${name}`;
        renderSessions(filtered);
        // Scroll to sessions
        document.getElementById('sessions-grid').scrollIntoView({ behavior: 'smooth' });
    };



    closeSuccessBtn.addEventListener('click', () => {
        successModal.classList.remove('active');
        updateCalendar(true);
    });

    // Provide the dynamic style injector needed for local load instances
    const style = document.createElement('style');
    style.innerHTML = `
        @keyframes spinner { to { transform: rotate(360deg); } } 
        .spin { animation: spinner .6s linear infinite; }
        
        .shatter-particle {
            position: fixed;
            width: 6px;
            height: 6px;
            border-radius: 50%;
            pointer-events: none;
            z-index: 9999;
            box-shadow: 0 0 10px rgba(255,255,255,0.8);
        }
        
        .shattered {
            pointer-events: none;
            transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1) !important;
        }
    `;
    document.head.appendChild(style);

    let allFacilitators = [];

    let allTopics = [];

    async function loadTopics() {
        if (!advTopicSelect) return;
        try {
            const res = await fetch('api.php?action=get_topics');
            const data = await res.json();
            if (data.success) {
                allTopics = data.topics;
                advTopicSelect.innerHTML = '<option value="All">All Topics</option>';
                allTopics.forEach(t => {
                    const opt = document.createElement('option');
                    opt.value = t.id;
                    opt.textContent = t.name;
                    advTopicSelect.appendChild(opt);
                });
            }
        } catch (e) {
            console.error(e);
        }
    }

    // Load topics initially
    loadTopics();

    if (advTopicSelect) {
        advTopicSelect.addEventListener('change', async (e) => {
            const topicIdVal = e.target.value;

            const modalFacList = document.getElementById('modal-instructor-list');
            if (modalFacList) modalFacList.innerHTML = '<div class="loader-container">Syncing faculty...</div>';

            try {
                let url = 'api.php?action=get_facilitators';
                if (topicIdVal !== 'All') {
                    url += `&topic_id=${topicIdVal}`;
                }
                const res = await fetch(url);
                const data = await res.json();
                if (data.success) {
                    renderModalInstructors(data.facilitators);
                } else {
                    if (modalFacList) modalFacList.innerHTML = '<p>Error loading instructors.</p>';
                }
            } catch (err) {
                if (modalFacList) modalFacList.innerHTML = '<p>Error loading instructors.</p>';
            }

            selectedFacId = null;
        });
    }

    // Attach event listeners for the advanced booking type and time inputs
    const advBookingType = document.getElementById('adv-booking-type');
    const bookingStartTime = document.getElementById('booking-start-time');
    const bookingEndTime = document.getElementById('booking-end-time');

    if (advBookingType) {
        advBookingType.addEventListener('change', handleBookingTypeChange);
    }
    if (bookingStartTime) {
        bookingStartTime.addEventListener('change', validateBookingTime);
    }
    if (bookingEndTime) {
        bookingEndTime.addEventListener('change', validateBookingTime);
    }

    function handleBookingTypeChange() {
        if (!advBookingType) return;
        const type = advBookingType.value;
        const topicSec = document.getElementById('topic-section');
        const instSec = document.getElementById('instructor-section');
        const timeSec = document.getElementById('time-selection-section');

        if (!topicSec || !instSec || !timeSec) return;

        if (type === 'Instructional Program') {
            topicSec.style.display = 'block';
            instSec.style.display = 'block';
        } else {
            topicSec.style.display = 'none';
            instSec.style.display = 'none';
        }

        // Show time selection when a type is picked
        if (type) {
            timeSec.style.display = 'block';
            validateBookingTime();
        } else {
            timeSec.style.display = 'none';
        }
    }

    function validateBookingTime() {
        if (!advBookingType) return true;
        const type = advBookingType.value;
        const startObj = bookingStartTime;
        const endObj = bookingEndTime;
        const errorEl = document.getElementById('time-error-msg');

        if (!errorEl || !startObj || !endObj) return true;

        if (!startObj.value || !endObj.value) {
            errorEl.style.display = 'none';
            return true;
        }

        const startStr = startObj.value;
        const endStr = endObj.value;

        const [h1, m1] = startStr.split(':').map(Number);
        const [h2, m2] = endStr.split(':').map(Number);

        const startMins = h1 * 60 + m1;
        const endMins = h2 * 60 + m2;

        const diff = endMins - startMins;

        errorEl.style.display = 'none';

        if (diff <= 0) {
            errorEl.innerHTML = '<svg style="width:14px;height:14px;display:inline;margin-right:4px;vertical-align:-2px" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>End time must be after start time.';
            errorEl.style.display = 'block';
            return false;
        } else if (type === 'Instructional Program') {
            if (diff < 30) {
                errorEl.innerHTML = '<svg style="width:14px;height:14px;display:inline;margin-right:4px;vertical-align:-2px" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>Instructional programs must be at least 30 minutes.';
                errorEl.style.display = 'block';
                return false;
            } else if (diff > 240) {
                errorEl.innerHTML = '<svg style="width:14px;height:14px;display:inline;margin-right:4px;vertical-align:-2px" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>Instructional programs cannot exceed 4 hours.';
                errorEl.style.display = 'block';
                return false;
            }
        }
        return true;
    }

    function openAdvancedBooking(date) {
        const dateObj = new Date(date);
        document.getElementById('booking-date-display').textContent = dateObj.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

        selectedFacId = null;

        // Reset new fields
        const typeSelect = document.getElementById('adv-booking-type');
        if (typeSelect) typeSelect.value = '';

        const startTime = document.getElementById('booking-start-time');
        const endTime = document.getElementById('booking-end-time');
        if (startTime) startTime.value = '';
        if (endTime) endTime.value = '';

        const errorEl = document.getElementById('time-error-msg');
        if (errorEl) errorEl.style.display = 'none';

        if (advTopicSelect) advTopicSelect.value = 'All';

        loadModalInstructors();
        advBookingModal.classList.add('active');

        // Ensure UI state is reset
        if (typeof handleBookingTypeChange === 'function') {
            handleBookingTypeChange();
        }

        // Sequential pop-in transitions
        const leftPanel = document.querySelector('.booking-left');
        const rightPanel = document.querySelector('.booking-right');

        setTimeout(() => leftPanel.classList.add('pop-in'), 100);
        setTimeout(() => rightPanel.classList.add('pop-in'), 300);
    }

    window.closeAdvancedBooking = () => {
        const leftPanel = document.querySelector('.booking-left');
        const rightPanel = document.querySelector('.booking-right');

        advBookingModal.classList.remove('active');
        leftPanel.classList.remove('pop-in');
        rightPanel.classList.remove('pop-in');
    };

    const modalFacList = document.getElementById('modal-instructor-list');

    async function loadModalInstructors() {
        if (!modalFacList) return;

        // Trigger the change event to fetch initial instructors based on selected topic
        if (advTopicSelect) {
            advTopicSelect.dispatchEvent(new Event('change'));
        }
    }

    function renderModalInstructors(facilitators) {
        modalFacList.innerHTML = '';
        facilitators.forEach(f => {
            const div = document.createElement('div');
            div.className = 'instructor-select-card';
            div.innerHTML = `
                <div class="compact-av">${f.name.charAt(0)}</div>
                <div class="ins-meta">
                    <h5>${f.name}</h5>
                    <p>${f.expertise}</p>
                </div>
            `;

            div.addEventListener('click', () => {
                document.querySelectorAll('.instructor-select-card').forEach(c => c.classList.remove('selected'));
                div.classList.add('selected');
                selectedFacId = f.id;
            });

            modalFacList.appendChild(div);
        });
    }

    // generateAdvancedSlots removed as we now use custom time range inputs


    // Helper to format time for comparison
    function formatTimeTo24h(timeStr) {
        const [time, modifier] = timeStr.split(' ');
        let [hours, minutes] = time.split(':');
        if (hours === '12') {
            hours = modifier === 'AM' ? '00' : '12';
        } else if (modifier === 'PM') {
            hours = parseInt(hours, 10) + 12;
        }
        return `${String(hours).padStart(2, '0')}:${minutes}:00`;
    }

    if (advBookingForm) {
        advBookingForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const type = document.getElementById('adv-booking-type').value;
            const startTime = document.getElementById('booking-start-time').value;
            const endTime = document.getElementById('booking-end-time').value;

            if (!type) {
                alert('Please select a booking type.');
                return;
            }

            if (!startTime || !endTime) {
                alert('Please select both start and end times.');
                return;
            }

            if (type === 'Instructional Program' && !selectedFacId) {
                alert('Please select an instructor for the Instructional Program.');
                return;
            }

            // Client-side validation for time range (if not already handled by inline script)
            if (typeof validateBookingTime === 'function' && !validateBookingTime()) {
                return;
            }

            const btn = document.getElementById('btn-confirm-advanced');
            const orig = btn.textContent;
            btn.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" class="spin"><circle cx="12" cy="12" r="10" stroke="rgba(255,255,255,0.3)" stroke-width="3"></circle><path d="M12 2a10 10 0 0 1 10 10" stroke="#fff" stroke-width="3"></path></svg> Linking...';
            btn.disabled = true;

            const mode = document.querySelector('input[name="book-mode"]:checked').value;

            let finalTopic = type;
            let finalFacId = selectedFacId || 1; // Default to first facilitator for non-instructional if needed, or handle in API

            if (type === 'Instructional Program') {
                finalTopic = (advTopicSelect && advTopicSelect.value !== 'All') ? advTopicSelect.options[advTopicSelect.selectedIndex].text : 'Library Consultation';
            } else {
                finalFacId = 1; // Assign to a default instructor or 0 if API allows
            }

            const slotString = `${startTime} - ${endTime}`;


            const payload = {
                type: type,
                topic: finalTopic,
                name: document.getElementById('book-name').value,
                email: document.getElementById('book-email').value,
                phone: document.getElementById('book-phone').value,
                notes: document.getElementById('book-notes').value,
                reminder: document.getElementById('book-reminder').value,
                mode: mode,
                facilitator_id: finalFacId,
                date: selectedDate,
                date_time: `${selectedDate} ${startTime}:00`,
                end_time: `${selectedDate} ${endTime}:00`
            };

            try {
                const res = await fetch('api.php?action=advanced_booking', {
                    method: 'POST',
                    body: JSON.stringify(payload)
                });
                const data = await res.json();

                btn.textContent = orig;
                btn.disabled = false;

                if (data.success) {
                    advBookingModal.classList.remove('active');
                    advBookingForm.reset();
                    selectedFacId = null;

                    // Show success
                    document.getElementById('success-modal').classList.add('active');

                    // DEEP SYNC: Ensure everything is updated
                    await updateCalendar(true);

                    // If manage panel is open, refresh it manually
                    const currentManageId = document.getElementById('manage-facilitator-id').value;
                    if (currentManageId) {
                        loadFacilitatorSessions(currentManageId);
                    }
                } else {
                    alert('Error: ' + (data.message || 'The system could not establish the link.'));
                }
            } catch (e) {
                console.error(e);
                btn.textContent = orig;
                btn.disabled = false;
            }
        });
    }

    async function loadAppointments() {
        const grid = document.getElementById('my-appointments-grid');
        if (!grid) return;

        grid.innerHTML = '<div class="loader-container">Loading appointments...</div>';

        // Ensure facilitators are loaded for admin view
        if (isFacilitatorAuthenticated && (!allFacilitators || allFacilitators.length === 0)) {
            try {
                const resF = await fetch('api.php?action=get_facilitators');
                const dataF = await resF.json();
                if (dataF.success) allFacilitators = dataF.facilitators;
            } catch (e) { }
        }

        try {
            const res = await fetch('api.php?action=get_appointments');
            const data = await res.json();

            if (data.success) {
                renderAppointments(data.appointments);
            } else {
                grid.innerHTML = '<p>Failed to load appointments.</p>';
            }
        } catch (e) {
            console.error(e);
            grid.innerHTML = '<p>Error loading appointments.</p>';
        }
    }

    function renderAppointments(apps) {
        const grid = document.getElementById('my-appointments-grid');
        if (apps.length === 0) {
            grid.innerHTML = '<div class="loader-container">No appointments found.</div>';
            return;
        }

        grid.innerHTML = '';
        apps.forEach(app => {
            const dateObj = new Date(app.date_time.replace(/-/g, '/'));
            const dateStr = !isNaN(dateObj) ? dateObj.toLocaleDateString() : app.date_time.split(' ')[0];
            const timeStr = !isNaN(dateObj) ? dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : app.date_time.split(' ')[1];

            let endTimeStr = 'N/A';
            if (app.end_time) {
                const eObj = new Date(app.end_time.replace(/-/g, '/'));
                endTimeStr = !isNaN(eObj) ? eObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : app.end_time.split(' ')[1] || 'N/A';
            }

            const card = document.createElement('div');
            card.className = 'session-card';

            let html = `
                <div class="session-info">
                    <h4>${app.appointment_type || 'Consultation'} ${app.topic && app.topic !== app.appointment_type ? `- ${app.topic}` : ''}</h4>
                    <p style="margin-bottom: 0.5rem"><strong>Date:</strong> ${dateStr} (${timeStr} - ${endTimeStr})</p>
                    <p style="margin-bottom: 0.5rem"><strong>Mode:</strong> ${app.mode}</p>
                    <p style="margin-bottom: 0.5rem"><strong>Status:</strong> ${app.booking_status}</p>
            `;

            if (isFacilitatorAuthenticated) {
                html += `
                    <div style="margin-top: 1rem; padding-top: 1rem; border-top: 1px dashed var(--border);">
                        <strong>Admin Controls:</strong>
                        <div class="form-group" style="margin-top: 0.5rem;">
                            <label>Status</label>
                            <select id="status-${app.booking_id}" class="login-input">
                                <option value="PENDING" ${app.booking_status === 'PENDING' ? 'selected' : ''}>Pending</option>
                                <option value="CONFIRMED" ${app.booking_status === 'CONFIRMED' ? 'selected' : ''}>Confirmed</option>
                                <option value="Cancelled" ${app.booking_status === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Venue</label>
                            <input type="text" id="venue-${app.booking_id}" class="login-input" value="${app.venue || 'TBA'}">
                        </div>
                        <div class="form-group">
                            <label>Facilitator</label>
                            <select id="fac-${app.booking_id}" class="login-input">
                                <option value="null">TBA</option>
                                ${(allFacilitators || []).map(f => `<option value="${f.id}" ${app.facilitator_id == f.id ? 'selected' : ''}>${f.name}</option>`).join('')}
                            </select>
                        </div>
                        <button class="btn btn-primary btn-sm" onclick="saveAppointmentAdmin(${app.booking_id})" style="width: 100%; margin-top: 0.5rem;">Save Changes</button>
                    </div>
                `;
            } else {
                html += `
                    <p style="margin-bottom: 0.5rem"><strong>Venue:</strong> ${app.venue || 'TBA'}</p>
                    <p style="margin-bottom: 0.5rem"><strong>Instructor:</strong> ${app.facilitator_name || 'TBA'}</p>
                    <div style="display: flex; gap: 0.5rem; margin-top: 1rem;">
                        ${app.booking_status !== 'Cancelled' ? `<button class="btn btn-outline btn-sm" onclick="cancelAppointmentUser(${app.booking_id})" style="color: var(--danger); border-color: var(--danger);">Cancel</button>` : ''}
                        ${app.appointment_type === 'Instructional Program' && app.facilitator_id && app.booking_status !== 'Cancelled' ? `<button class="btn btn-muted btn-sm" onclick="changeInstructor(${app.booking_id})">Change Instructor</button>` : ''}
                    </div>
                `;
            }

            html += `</div>`;
            card.innerHTML = html;
            grid.appendChild(card);
        });
    }

    window.saveAppointmentAdmin = async (bookingId) => {
        const st = document.getElementById(`status-${bookingId}`).value;
        const vn = document.getElementById(`venue-${bookingId}`).value;
        const fc = document.getElementById(`fac-${bookingId}`).value;

        try {
            const res = await fetch('api.php?action=update_appointment', {
                method: 'POST',
                body: JSON.stringify({ id: bookingId, status: st, venue: vn, facilitator_id: fc })
            });
            const data = await res.json();
            if (data.success) {
                loadAppointments();
            } else {
                alert('Failed to update.');
            }
        } catch (e) {
            console.error(e);
        }
    };

    window.cancelAppointmentUser = async (bookingId) => {
        if (!confirm('Are you sure you want to cancel this appointment?')) return;
        try {
            const res = await fetch('api.php?action=cancel_appointment', {
                method: 'POST',
                body: JSON.stringify({ id: bookingId })
            });
            const data = await res.json();
            if (data.success) {
                loadAppointments();
                updateCalendar(true);
            }
        } catch (e) { }
    };

    window.changeInstructor = async (bookingId) => {
        if (!confirm('This will move the appointment back to Pending status until an Admin assigns a new instructor. Continue?')) return;
        try {
            const res = await fetch('api.php?action=change_instructor', {
                method: 'POST',
                body: JSON.stringify({ id: bookingId })
            });
            const data = await res.json();
            if (data.success) {
                loadAppointments();
            }
        } catch (e) { }
    };

    // Initial load
    updateCalendar(true);
});
