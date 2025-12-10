// ========================================
// FINITE STATE AUTOMATON - WASHING MACHINE
// ========================================

// FSA States
const STATES = {
    IDLE: 'IDLE',
    PRE_WASH: 'PRE_WASH',
    WASH: 'WASH',
    RINSE: 'RINSE',
    SPIN: 'SPIN',
    COMPLETE: 'COMPLETE',
    PAUSED: 'PAUSED',
    STOPPED: 'STOPPED'
};

// Washing Modes Configuration (Optimized for Demo)
// All times are now in SECONDS (not minutes)
const MODES = {
    N: {
        name: 'Normal',
        icon: '🌊',
        hasPreWash: true,
        preWashTime: 3,  // 3 seconds
        washTime: 8,     // 8 seconds
        rinseTime: 2,    // 2 seconds
        totalTime: 14    // 14 seconds total (including spin)
    },
    Q: {
        name: 'Quick',
        icon: '⚡',
        hasPreWash: false,
        preWashTime: 0,
        washTime: 5,     // 5 seconds
        rinseTime: 2,    // 2 seconds
        totalTime: 8     // 8 seconds total
    },
    H: {
        name: 'Heavy',
        icon: '⚙️',
        hasPreWash: true,
        preWashTime: 3,  // 3 seconds
        washTime: 10,    // 10 seconds
        rinseTime: 3,    // 3 seconds
        totalTime: 18    // 18 seconds total
    },
    D: {
        name: 'Delicate',
        icon: '👕',
        hasPreWash: false,
        preWashTime: 0,
        washTime: 6,     // 6 seconds
        rinseTime: 2,    // 2 seconds
        totalTime: 10    // 10 seconds total
    },
    E: {
        name: 'Eco',
        icon: '♻️',
        hasPreWash: true,
        preWashTime: 2,  // 2 seconds
        washTime: 7,     // 7 seconds
        rinseTime: 2,    // 2 seconds
        totalTime: 13    // 13 seconds total
    }
};

// Spin Speeds (Optimized for Demo)
// All times are now in SECONDS (not minutes)
const SPIN_SPEEDS = {
    low: { rpm: 400, time: 2 },     // 2 seconds
    medium: { rpm: 800, time: 2 },  // 2 seconds
    high: { rpm: 1200, time: 2 }    // 2 seconds
};

// ========================================
// WASHING MACHINE CLASS (FSA Implementation)
// ========================================
class WashingMachine {
    constructor() {
        this.currentState = STATES.IDLE;
        this.previousState = null;
        this.selectedMode = null;
        this.extraRinse = false;
        this.spinSpeed = 'medium';
        this.isDoorLocked = false;
        this.timer = null;
        this.timeRemaining = 0;
        this.totalTime = 0;
        this.currentPhaseTime = 0;
        this.rinseCount = 0;

        this.initializeUI();
        this.attachEventListeners();
    }

    initializeUI() {
        // DOM Elements
        this.elements = {
            // Mode buttons
            modeBtns: document.querySelectorAll('.mode-btn'),
            selectedModeText: document.getElementById('selectedModeText'),

            // Options
            extraRinseToggle: document.getElementById('extraRinse'),
            spinBtns: document.querySelectorAll('.spin-btn'),
            spinSpeedDesc: document.getElementById('spinSpeedDesc'),

            // Control buttons
            startBtn: document.getElementById('startBtn'),
            pauseBtn: document.getElementById('pauseBtn'),
            stopBtn: document.getElementById('stopBtn'),

            // Machine display
            doorLock: document.getElementById('doorLock'),
            drum: document.getElementById('drum'),
            waterLevel: document.getElementById('waterLevel'),
            currentState: document.getElementById('currentState'),
            progressText: document.getElementById('progressText'),
            timeRemaining: document.getElementById('timeRemaining'),
            progressFill: document.getElementById('progressFill'),
            progressPercentage: document.getElementById('progressPercentage'),

            // State flow nodes
            stateFlowNodes: {
                idle: document.getElementById('flow-idle'),
                prewash: document.getElementById('flow-prewash'),
                wash: document.getElementById('flow-wash'),
                rinse: document.getElementById('flow-rinse'),
                spin: document.getElementById('flow-spin'),
                complete: document.getElementById('flow-complete')
            },

            notification: document.getElementById('notification')
        };
    }

    attachEventListeners() {
        // Mode selection
        this.elements.modeBtns.forEach(btn => {
            btn.addEventListener('click', () => this.selectMode(btn.dataset.mode));
        });

        // Extra rinse toggle
        this.elements.extraRinseToggle.addEventListener('change', (e) => {
            this.extraRinse = e.target.checked;
            this.showNotification(
                this.extraRinse ? 'Extra Rinse diaktifkan ✓' : 'Extra Rinse dinonaktifkan',
                this.extraRinse ? 'success' : 'info'
            );
        });

        // Spin speed selection
        this.elements.spinBtns.forEach(btn => {
            btn.addEventListener('click', () => this.selectSpinSpeed(btn.dataset.speed));
        });

        // Control buttons
        this.elements.startBtn.addEventListener('click', () => this.start());
        this.elements.pauseBtn.addEventListener('click', () => this.togglePause());
        this.elements.stopBtn.addEventListener('click', () => this.stop());
    }

    // ========================================
    // MODE & OPTIONS SELECTION
    // ========================================
    selectMode(mode) {
        if (!MODES[mode]) {
            this.showNotification('Mode tidak valid! Pilih N/Q/H/D/E', 'error');
            return;
        }

        this.selectedMode = mode;
        const modeConfig = MODES[mode];

        // Update UI
        this.elements.modeBtns.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.mode === mode);
        });

        this.elements.selectedModeText.textContent =
            `${modeConfig.icon} ${modeConfig.name} (${modeConfig.totalTime} detik)`;

        // Enable start button
        this.elements.startBtn.disabled = false;

        this.showNotification(`Mode ${modeConfig.name} dipilih`, 'success');
    }

    selectSpinSpeed(speed) {
        this.spinSpeed = speed;

        this.elements.spinBtns.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.speed === speed);
        });

        const rpm = SPIN_SPEEDS[speed].rpm;
        this.elements.spinSpeedDesc.textContent = `${rpm} RPM`;

        this.showNotification(`Spin Speed: ${rpm} RPM`, 'success');
    }

    // ========================================
    // CONTROL METHODS
    // ========================================
    start() {
        if (!this.selectedMode) {
            this.showNotification('Pilih mode terlebih dahulu!', 'error');
            return;
        }

        const mode = MODES[this.selectedMode];

        // Calculate total time
        this.totalTime = 0;
        if (mode.hasPreWash) this.totalTime += mode.preWashTime;
        this.totalTime += mode.washTime;
        this.totalTime += mode.rinseTime;
        if (this.extraRinse) this.totalTime += mode.rinseTime;
        this.totalTime += SPIN_SPEEDS[this.spinSpeed].time;

        this.timeRemaining = this.totalTime; // Already in seconds

        // Lock door
        this.lockDoor();

        // Update UI
        this.elements.startBtn.disabled = true;
        this.elements.pauseBtn.disabled = false;
        this.elements.stopBtn.disabled = false;

        // Disable mode and option changes
        this.elements.modeBtns.forEach(btn => btn.disabled = true);
        this.elements.extraRinseToggle.disabled = true;
        this.elements.spinBtns.forEach(btn => btn.disabled = true);

        // Start FSA
        if (mode.hasPreWash) {
            this.transitionTo(STATES.PRE_WASH, mode.preWashTime);
        } else {
            this.transitionTo(STATES.WASH, mode.washTime);
        }

        this.showNotification('Pencucian dimulai! 🌀', 'success');
        this.startTimer();
    }

    togglePause() {
        if (this.currentState === STATES.PAUSED) {
            // Resume
            this.resume();
        } else {
            // Pause
            this.pause();
        }
    }

    pause() {
        if ([STATES.PRE_WASH, STATES.WASH, STATES.RINSE, STATES.SPIN].includes(this.currentState)) {
            this.previousState = this.currentState;
            this.stopTimer();
            this.updateState(STATES.PAUSED);
            this.elements.drum.classList.remove('spinning', 'spinning-slow', 'spinning-fast');
            this.elements.pauseBtn.innerHTML = '<span class="btn-icon">▶</span><span>RESUME</span>';
            this.showNotification('Mesin dijeda ⏸', 'info');
        }
    }

    resume() {
        if (this.currentState === STATES.PAUSED && this.previousState) {
            this.updateState(this.previousState);
            this.startTimer();
            this.applyStateEffects();
            this.elements.pauseBtn.innerHTML = '<span class="btn-icon">⏸</span><span>PAUSE</span>';
            this.showNotification('Pencucian dilanjutkan ▶', 'success');
        }
    }

    stop() {
        if (confirm('Apakah Anda yakin ingin menghentikan pencucian?')) {
            this.stopTimer();
            this.updateState(STATES.STOPPED);
            this.elements.progressText.textContent = 'Mengeluarkan air...';
            this.elements.drum.classList.remove('spinning', 'spinning-slow', 'spinning-fast');

            // Simulate water drainage
            setTimeout(() => {
                this.elements.waterLevel.style.height = '0%';
                setTimeout(() => {
                    this.reset();
                    this.showNotification('Pencucian dibatalkan', 'error');
                }, 1000);
            }, 1500);
        }
    }

    reset() {
        // Reset state
        this.currentState = STATES.IDLE;
        this.previousState = null;
        this.selectedMode = null;
        this.timeRemaining = 0;
        this.totalTime = 0;
        this.rinseCount = 0;

        // Unlock door
        this.unlockDoor();

        // Reset UI
        this.updateState(STATES.IDLE);
        this.elements.progressFill.style.width = '0%';
        this.elements.progressPercentage.textContent = '0%';
        this.elements.progressText.textContent = 'Siap untuk memulai';
        this.elements.timeRemaining.textContent = '--:--';
        this.elements.waterLevel.style.height = '0%';
        this.elements.drum.classList.remove('spinning', 'spinning-slow', 'spinning-fast');

        // Enable controls
        this.elements.startBtn.disabled = true;
        this.elements.pauseBtn.disabled = true;
        this.elements.stopBtn.disabled = true;
        this.elements.pauseBtn.innerHTML = '<span class="btn-icon">⏸</span><span>PAUSE</span>';

        // Enable mode and options
        this.elements.modeBtns.forEach(btn => {
            btn.disabled = false;
            btn.classList.remove('active');
        });
        this.elements.extraRinseToggle.disabled = false;
        this.elements.extraRinseToggle.checked = false;
        this.extraRinse = false;
        this.elements.spinBtns.forEach(btn => btn.disabled = false);
        this.elements.selectedModeText.textContent = 'Pilih mode pencucian';
    }

    // ========================================
    // STATE TRANSITIONS (FSA Core)
    // ========================================
    transitionTo(newState, phaseTime = 0) {
        this.currentPhaseTime = phaseTime; // Already in seconds
        this.updateState(newState);
        this.applyStateEffects();
    }

    updateState(newState) {
        this.currentState = newState;
        this.elements.currentState.textContent = newState.replace('_', '-');
        this.updateStateFlow();
    }

    applyStateEffects() {
        const mode = MODES[this.selectedMode];

        switch (this.currentState) {
            case STATES.PRE_WASH:
                this.elements.progressText.textContent = 'Pre-wash...';
                this.elements.waterLevel.style.height = '40%';
                this.elements.drum.classList.add('spinning-slow');
                break;

            case STATES.WASH:
                this.elements.progressText.textContent = 'Mencuci...';
                this.elements.waterLevel.style.height = '60%';
                this.elements.drum.classList.remove('spinning-slow');
                this.elements.drum.classList.add('spinning');
                break;

            case STATES.RINSE:
                this.rinseCount++;
                const rinseText = this.extraRinse ? ` (${this.rinseCount}/2)` : '';
                this.elements.progressText.textContent = `Membilas${rinseText}...`;
                this.elements.waterLevel.style.height = '50%';
                this.elements.drum.classList.remove('spinning-fast');
                this.elements.drum.classList.add('spinning');
                break;

            case STATES.SPIN:
                this.elements.progressText.textContent = `Memeras (${SPIN_SPEEDS[this.spinSpeed].rpm} RPM)...`;
                this.elements.waterLevel.style.height = '0%';
                this.elements.drum.classList.remove('spinning', 'spinning-slow');

                if (this.spinSpeed === 'low') {
                    this.elements.drum.classList.add('spinning');
                } else if (this.spinSpeed === 'medium') {
                    this.elements.drum.classList.add('spinning');
                } else {
                    this.elements.drum.classList.add('spinning-fast');
                }
                break;

            case STATES.COMPLETE:
                this.elements.progressText.textContent = '✓ Pencucian selesai!';
                this.elements.waterLevel.style.height = '0%';
                this.elements.drum.classList.remove('spinning', 'spinning-slow', 'spinning-fast');
                this.complete();
                break;

            case STATES.IDLE:
                this.elements.progressText.textContent = 'Siap untuk memulai';
                break;

            case STATES.PAUSED:
                this.elements.progressText.textContent = '⏸ Dijeda';
                break;
        }
    }

    onPhaseComplete() {
        const mode = MODES[this.selectedMode];

        switch (this.currentState) {
            case STATES.PRE_WASH:
                this.transitionTo(STATES.WASH, mode.washTime);
                break;

            case STATES.WASH:
                this.rinseCount = 0;
                this.transitionTo(STATES.RINSE, mode.rinseTime);
                break;

            case STATES.RINSE:
                if (this.extraRinse && this.rinseCount === 1) {
                    // Do extra rinse
                    this.transitionTo(STATES.RINSE, mode.rinseTime);
                } else {
                    // Move to spin
                    this.transitionTo(STATES.SPIN, SPIN_SPEEDS[this.spinSpeed].time);
                }
                break;

            case STATES.SPIN:
                this.transitionTo(STATES.COMPLETE);
                break;
        }
    }

    complete() {
        this.stopTimer();
        this.unlockDoor();
        this.elements.progressFill.style.width = '100%';
        this.elements.progressPercentage.textContent = '100%';
        this.elements.timeRemaining.textContent = '00:00';

        // Play completion sound (simulated)
        this.showNotification('🎉 Pencucian selesai! Pintu terbuka.', 'success');

        // Auto reset after 5 seconds
        setTimeout(() => {
            this.reset();
        }, 5000);
    }

    // ========================================
    // TIMER MANAGEMENT
    // ========================================
    startTimer() {
        this.timer = setInterval(() => {
            if (this.timeRemaining > 0) {
                this.timeRemaining--;
                this.updateProgress();

                // Check if current phase is complete
                if (this.currentPhaseTime > 0) {
                    this.currentPhaseTime--;
                    if (this.currentPhaseTime === 0) {
                        this.onPhaseComplete();
                    }
                }
            }
        }, 1000);
    }

    stopTimer() {
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
    }

    updateProgress() {
        // Update time remaining
        const minutes = Math.floor(this.timeRemaining / 60);
        const seconds = this.timeRemaining % 60;
        this.elements.timeRemaining.textContent =
            `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

        // Update progress bar
        const totalSeconds = this.totalTime; // Already in seconds
        const progress = ((totalSeconds - this.timeRemaining) / totalSeconds) * 100;
        this.elements.progressFill.style.width = `${progress}%`;
        this.elements.progressPercentage.textContent = `${Math.round(progress)}%`;
    }

    // ========================================
    // DOOR LOCK MANAGEMENT
    // ========================================
    lockDoor() {
        this.isDoorLocked = true;
        this.elements.doorLock.classList.add('locked');
        this.elements.doorLock.querySelector('.lock-icon').textContent = '🔒';
        this.elements.doorLock.querySelector('.lock-text').textContent = 'Locked';
    }

    unlockDoor() {
        this.isDoorLocked = false;
        this.elements.doorLock.classList.remove('locked');
        this.elements.doorLock.querySelector('.lock-icon').textContent = '🔓';
        this.elements.doorLock.querySelector('.lock-text').textContent = 'Unlocked';
    }

    // ========================================
    // STATE FLOW UPDATE
    // ========================================
    updateStateFlow() {
        // Remove all active states
        Object.values(this.elements.stateFlowNodes).forEach(node => {
            if (node) node.classList.remove('active');
        });

        // Highlight current state
        const stateMap = {
            [STATES.IDLE]: 'idle',
            [STATES.PRE_WASH]: 'prewash',
            [STATES.WASH]: 'wash',
            [STATES.RINSE]: 'rinse',
            [STATES.SPIN]: 'spin',
            [STATES.COMPLETE]: 'complete',
            [STATES.PAUSED]: this.previousState ? this.previousState.toLowerCase().replace('_', '') : 'idle'
        };

        const nodeKey = stateMap[this.currentState];
        if (nodeKey && this.elements.stateFlowNodes[nodeKey]) {
            this.elements.stateFlowNodes[nodeKey].classList.add('active');
        }
    }


    // ========================================
    // NOTIFICATION SYSTEM
    // ========================================
    showNotification(message, type = 'info') {
        const notification = this.elements.notification;
        notification.textContent = message;
        notification.className = `notification ${type}`;
        notification.classList.add('show');

        setTimeout(() => {
            notification.classList.remove('show');
        }, 3000);
    }
}

// ========================================
// INITIALIZE APPLICATION
// ========================================
document.addEventListener('DOMContentLoaded', () => {
    const washingMachine = new WashingMachine();
    console.log('🌀 Washing Machine FSA System initialized');
});
