// Section: DOM element references
const tapArea = document.getElementById("tapArea");
const controls = document.querySelector(".controls");
const resetBtn = document.getElementById("resetBtn");
const resetRecordBtn = document.getElementById("resetRecordBtn");
const deductToggle = document.getElementById("deductToggle");
const lockBtn = document.getElementById("lockBtn");
const themeToggleBtn = document.getElementById("themeToggleBtn");
const clickCountEl = document.getElementById("clickCount");
const timeElapsedEl = document.getElementById("timeElapsed");
const cpmEl = document.getElementById("cpm");
const highRecordEl = document.getElementById("highRecord");
const highRecordLabel = document.getElementById("highRecordLabel");
const recordProgress = document.getElementById("recordProgress");
const recordProgressFill = document.getElementById("recordProgressFill");
const recordProgressText = document.getElementById("recordProgressText");
const hintText = document.getElementById("hintText");

// Section: State variables
let clickCount = 0;
let startTime = null;
let timerId = null;
let lockedAtSixty = false;
let finished = false;
let isLight = false;
let isDeductMode = false;
let clickTimes = [];

// Section: Configuration constants
const freeModeMinWindowSec = 5;
const lockedModeWindowMs = 5000;
const lockedModeTotalDurationSec = 60;
const highRecordStorageKey = "clickTapCounterHighRecord";
const timedHighRecordStorageKey = "clickTapCounterTimedHighRecord";
/* suite-keyboard-navigation:start */
function suiteKeyboardFocusable(element) {
  if (!(element instanceof HTMLElement) || element.tabIndex < 0 || element.matches(':disabled') || element.getAttribute('aria-disabled') === 'true') return false;
  if (element.closest('[hidden], [inert], [aria-hidden="true"]')) return false;
  const style = window.getComputedStyle(element);
  return style.display !== 'none' && style.visibility !== 'hidden' && element.getClientRects().length > 0;
}

function suiteKeyboardFocusScope() {
  const dialogs = Array.from(document.querySelectorAll('dialog:modal, [role="dialog"][aria-modal="true"]'));
  return dialogs.reverse().find(dialog => {
    if (dialog.closest('[hidden], [inert], [aria-hidden="true"]')) return false;
    const style = window.getComputedStyle(dialog);
    return style.display !== 'none' && style.visibility !== 'hidden' && dialog.getClientRects().length > 0;
  }) || document;
}
function suiteKeyboardCanRestore(element) {
  return Boolean(element?.isConnected && suiteKeyboardFocusable(element) && suiteKeyboardFocusScope().contains(element));
}
/* suite-keyboard-navigation:end */
const FOCUSABLE_SELECTOR = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';
let highRecord = loadHighRecord(highRecordStorageKey);
let timedHighRecord = loadHighRecord(timedHighRecordStorageKey);
let recordToBeat = highRecord;

function getFocusableElements() {
    return Array.from(suiteKeyboardFocusScope().querySelectorAll(FOCUSABLE_SELECTOR)).filter(suiteKeyboardFocusable).filter((element) => {
        if (!(element instanceof HTMLElement)) return false;
        if (element.hidden || element.getAttribute("aria-hidden") === "true") return false;
        const style = window.getComputedStyle(element);
        return style.display !== "none" && style.visibility !== "hidden";
    });
}

function handleTabAndEscapeFocus(event) {
    if (event.defaultPrevented) return;

    if (event.key === "Escape") {
        const active = document.activeElement;
        if (active && active !== document.body && active !== document.documentElement && typeof active.blur === "function") {
            active.blur();
        }
        return;
    }

    if (event.key !== "Tab" || event.altKey || event.ctrlKey || event.metaKey) return;

    const focusable = getFocusableElements();
    const currentIndex = focusable.indexOf(document.activeElement);
    if (currentIndex === -1 || focusable.length < 2) return;

    const target = event.shiftKey && currentIndex === 0
        ? focusable[focusable.length - 1]
        : !event.shiftKey && currentIndex === focusable.length - 1
            ? focusable[0]
            : null;

    if (!target) return;
    event.preventDefault();
    target.focus();
}

document.addEventListener("keydown", handleTabAndEscapeFocus);

// Section: High record helpers
function loadHighRecord(storageKey) {
    try {
        const storedValue = Number(localStorage.getItem(storageKey));
        return Number.isFinite(storedValue) && storedValue > 0 ? Math.round(storedValue) : 0;
    } catch {
        return 0;
    }
}

function saveHighRecord() {
    try {
        localStorage.setItem(lockedAtSixty ? timedHighRecordStorageKey : highRecordStorageKey,
            String(lockedAtSixty ? timedHighRecord : highRecord));
    } catch {
        // Storage can be unavailable in restricted browser contexts.
    }
}

function updateHighRecord(currentCpm) {
    const roundedCpm = Math.round(currentCpm);
    if (roundedCpm <= highRecord) {
        return;
    }

    highRecord = roundedCpm;
    highRecordEl.textContent = String(highRecord);
    saveHighRecord();
}

function updateHighRecordUi() {
    highRecordEl.textContent = String(lockedAtSixty ? timedHighRecord : highRecord);
    if (highRecordLabel) {
        highRecordLabel.textContent = lockedAtSixty ? "High record (clicks in 60s)" : "High record (CPM)";
    }
}

updateHighRecordUi();
updateRecordProgress(0);

function updateRecordProgress(currentScore) {
    // A cached page may load the updated script before the new meter markup.
    // Keep counting available while the page and script versions catch up.
    if (!recordProgress || !recordProgressFill || !recordProgressText) {
        return;
    }

    const score = Math.max(0, Math.round(currentScore));
    const record = recordToBeat;
    const unit = lockedAtSixty ? "clicks" : "CPM";
    const percentage = record > 0 ? Math.min(100, score / record * 100) : score > 0 ? 100 : 0;
    const emptyText = lockedAtSixty
        ? "Complete a 60-second run to set a high score."
        : "Set a high score first to enjoy this feature.";
    recordProgressFill.style.width = `${percentage}%`;
    recordProgress.setAttribute("aria-valuenow", String(Math.round(percentage)));
    const progressText = score > record
        ? `High score reached! New high score: ${score} ${unit}`
        : record > 0 && score === record
            ? `High score reached! ${record} ${unit}`
            : record > 0
                ? `${score} / ${record} ${unit} · ${Math.round(percentage)}%`
                : emptyText;
    recordProgress.setAttribute("aria-valuetext", score >= record && score > 0 ? progressText : record > 0
        ? `${score} of ${record} ${lockedAtSixty ? "clicks in 60 seconds" : "clicks per minute"}`
        : emptyText);
    recordProgressText.textContent = progressText;
}

// Section: Count direction helpers
function updateDeductModeUi() {
    tapArea.textContent = finished ? "Play again" : isDeductMode ? "DEDUCT TAP" : "CLICK/TAP HERE";
    deductToggle.checked = isDeductMode;
}

function getTapDelta() {
    return isDeductMode ? -1 : 1;
}

function applyTapDelta(delta) {
    if (delta < 0 && clickCount === 0) {
        hintText.textContent = "Count is already at zero.";
        return false;
    }

    clickCount = Math.max(0, clickCount + delta);
    clickCountEl.textContent = String(clickCount);
    return true;
}

// Section: Free mode logic
function updateFreeStats(eventTimeMs) {
    if (!startTime) {
        return;
    }

    const elapsedMs = eventTimeMs - startTime;
    const rawSec = elapsedMs / 1000;
    const effectiveSec = Math.max(rawSec, freeModeMinWindowSec);
    const elapsedMin = effectiveSec / 60;
    const cpm = elapsedMin > 0 ? clickCount / elapsedMin : 0;

    timeElapsedEl.textContent = rawSec.toFixed(1);
    cpmEl.textContent = String(Math.round(cpm));
    updateHighRecord(cpm);
    updateRecordProgress(cpm);
}

function tickFreeMode() {
    if (lockedAtSixty || startTime === null) {
        if (timerId) {
            clearInterval(timerId);
            timerId = null;
        }
        return;
    }

    updateFreeStats(Date.now());
}

function startFreeRunIfNeeded() {
    if (startTime !== null) {
        return;
    }
    startTime = Date.now();
    finished = false;
    hintText.textContent = "Counting. CPM is based on current elapsed time.";

    if (!timerId) {
        timerId = setInterval(tickFreeMode, 100);
    }
}

// Section: Sixty second mode logic with decaying CPM
function startLockedRunIfNeeded() {
    if (startTime !== null) {
        return;
    }
    startTime = Date.now();
    finished = false;
    clickTimes = [];
    hintText.textContent = "Sixty second mode. CPM uses the last few seconds of clicks/taps.";

    if (!timerId) {
        timerId = setInterval(tickLockedMode, 100);
    }
}

function tickLockedMode() {
    if (!lockedAtSixty || startTime === null) {
        if (timerId) {
            clearInterval(timerId);
            timerId = null;
        }
        return;
    }

    const now = Date.now();
    let elapsedMs = now - startTime;
    let elapsedSec = elapsedMs / 1000;

    if (elapsedSec >= lockedModeTotalDurationSec) {
        elapsedSec = lockedModeTotalDurationSec;
        if (!finished && clickCount > timedHighRecord) {
            timedHighRecord = clickCount;
            saveHighRecord();
            updateHighRecordUi();
        }
        finished = true;
        if (timerId) {
            clearInterval(timerId);
            timerId = null;
        }
        updateDeductModeUi();
        hintText.textContent = `Sixty seconds reached. Final score: ${clickCount} clicks. Select Play again for a new game.`;
    }

    while (clickTimes.length > 0 && now - clickTimes[0].time > lockedModeWindowMs) {
        clickTimes.shift();
    }

    const windowClickCount = clickTimes.reduce((total, event) => total + event.delta, 0);
    const windowSec = lockedModeWindowMs / 1000;
    const cpm = Math.max(0, windowClickCount * (60 / windowSec));

    timeElapsedEl.textContent = elapsedSec.toFixed(1);
    cpmEl.textContent = String(Math.round(cpm));
    updateRecordProgress(clickCount);
}

// Section: Shared reset helpers
function resetAll() {
    clickCount = 0;
    startTime = null;
    finished = false;
    clickTimes = [];
    recordToBeat = lockedAtSixty ? timedHighRecord : highRecord;
    updateDeductModeUi();

    clickCountEl.textContent = "0";
    timeElapsedEl.textContent = "0.0";
    cpmEl.textContent = "0";
    updateRecordProgress(0);
    hintText.textContent = "First click/tap starts the timer. CPM updates live.";

    if (timerId) {
        clearInterval(timerId);
        timerId = null;
    }
}

// Section: Click handling
controls.addEventListener("pointerdown", (event) => {
    event.stopPropagation();
});

controls.addEventListener("click", (event) => {
    event.stopPropagation();
});

tapArea.addEventListener("click", () => {
    if (finished) {
        isDeductMode = false;
        resetAll();
        return;
    }
    if (lockedAtSixty) {
        // Enforce the deadline even if the interval was delayed.
        if (startTime !== null) {
            tickLockedMode();
        }
        if (finished) {
            return;
        }

        const now = Date.now();
        const delta = getTapDelta();
        if (delta < 0 && clickCount === 0) {
            hintText.textContent = "Count is already at zero.";
            return;
        }

        startLockedRunIfNeeded();

        applyTapDelta(delta);

        clickTimes.push({ time: now, delta });
        tickLockedMode();
        return;
    }

    const now = Date.now();
    const delta = getTapDelta();
    if (delta < 0 && clickCount === 0) {
        hintText.textContent = "Count is already at zero.";
        return;
    }

    startFreeRunIfNeeded();

    applyTapDelta(delta);
    updateFreeStats(now);
});

// Section: Reset handling
resetBtn.addEventListener("click", () => {
    resetAll();
});

// Section: High record reset handling
resetRecordBtn.addEventListener("click", () => {
    if (lockedAtSixty) {
        timedHighRecord = 0;
    } else {
        highRecord = 0;
    }
    updateHighRecordUi();
    saveHighRecord();
    recordToBeat = 0;
    updateRecordProgress(0);
});

// Section: Count direction toggle
deductToggle.addEventListener("change", () => {
    isDeductMode = deductToggle.checked;
    updateDeductModeUi();
    if (finished) return;
    hintText.textContent = isDeductMode
        ? "Deduct mode. Each tap subtracts one from the current count."
        : "Add mode. Each tap adds one to the current count.";
});

// Section: Lock at sixty seconds toggle
lockBtn.addEventListener("click", () => {
    const wasLocked = lockedAtSixty;
    lockedAtSixty = !lockedAtSixty;

    lockBtn.textContent = lockedAtSixty ? "Free mode" : "Lock at 60s";

    if (wasLocked !== lockedAtSixty) {
        updateHighRecordUi();
        resetAll();
        hintText.textContent = lockedAtSixty
            ? "Sixty second mode. Click/Tap to begin. CPM will fall toward zero if you stop clicking."
            : "Free mode. Click/Tap to begin. CPM updates on each click.";
    }
});

// Section: Theme toggle
themeToggleBtn.addEventListener("click", () => {
    isLight = !isLight;
    document.body.classList.toggle("light-theme", isLight);
    themeToggleBtn.textContent = isLight ? "Dark mode" : "Light mode";
});

updateDeductModeUi();
