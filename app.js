const passages = {
    easy: [
        "Typing is the dance between fingers and thoughts.",
        "Sunrise paints the sky with soft gold and coral hues.",
        "Practice daily and the keyboard becomes a trusted friend.",
        "Whales sing songs that travel across the quiet sea.",
        "Warm tea and a good book make for a peaceful evening."
    ],
    medium: [
        "Curiosity fuels discovery, pushing explorers past the edge of comfort.",
        "The orchestra tuned their instruments as the theater lights dimmed quietly.",
        "Engineers build bridges of logic, connecting ideas to practical solutions.",
        "Waves hammered the coastline, sculpting the cliffs into rugged mosaics.",
        "The artisan perfected every detail, weaving patience into each delicate stitch."
    ],
    hard: [
        "Quantum phenomena challenge intuition, compelling scientists to rethink certainty.",
        "Intricate algorithms orchestrate the choreography of autonomous flight paths.",
        "Beneath cathedral arches, whispered echoes recounted centuries of devotion.",
        "A labyrinth of neon alleyways hummed with cryptic, nocturnal negotiations.",
        "Meticulous archivists catalogued fragments of civilizations lost to shifting sands."
    ]
};

const SELECTORS = {
    difficultyChips: '[data-difficulty]',
    timerChips: '[data-timer]',
    textDisplay: '#textDisplay',
    typingInput: '#typingInput',
    timerDisplay: '#timerDisplay',
    wpmDisplay: '#wpmDisplay',
    accuracyDisplay: '#accuracyDisplay',
    errorsDisplay: '#errorsDisplay',
    resultDifficulty: '#resultDifficulty',
    resultWpm: '#resultWpm',
    resultAccuracy: '#resultAccuracy',
    resultErrors: '#resultErrors',
    resultDuration: '#resultDuration',
    finalWpm: '#finalWpm',
    finalAccuracy: '#finalAccuracy',
    finalErrors: '#finalErrors',
    finalDifficulty: '#finalDifficulty',
    finalDuration: '#finalDuration',
    resultsOverlay: '#resultsOverlay',
    historyList: '#historyList',
    progressChart: '#progressChart'
};

const STORAGE_KEY = 'typing-speed-lab-history';

const state = {
    difficulty: 'easy',
    duration: 60,
    remainingTime: 60,
    started: false,
    finished: false,
    startTime: null,
    timerId: null,
    currentText: '',
    spans: [],
    typedCharacters: 0,
    correctCharacters: 0,
    incorrectCharacters: 0,
    mistakes: 0,
    lastInputLength: 0,
    history: []
};

const elements = Object.fromEntries(
    Object.entries(SELECTORS).map(([key, selector]) => [key, document.querySelector(selector)])
);

document.querySelectorAll(SELECTORS.difficultyChips).forEach((button) => {
    button.addEventListener('click', () => setDifficulty(button.dataset.difficulty));
});

document.querySelectorAll(SELECTORS.timerChips).forEach((button) => {
    button.addEventListener('click', () => setDuration(Number(button.dataset.timer)));
});

const typingInput = document.querySelector(SELECTORS.typingInput);
typingInput.addEventListener('input', handleTyping);
typingInput.addEventListener('keydown', (event) => {
    if (event.key === 'Tab') {
        event.preventDefault();
    }
});

const newTextButton = document.getElementById('newTextButton');
newTextButton.addEventListener('click', () => {
    resetTest({ newText: true });
});

const retryButton = document.getElementById('retryButton');
retryButton.addEventListener('click', () => resetTest({ newText: true }));

const modalRetryButton = document.getElementById('modalRetryButton');
modalRetryButton.addEventListener('click', () => {
    toggleResultsModal(false);
    resetTest({ newText: true });
});

const closeResultsButton = document.getElementById('closeResultsButton');
closeResultsButton.addEventListener('click', () => toggleResultsModal(false));

window.addEventListener('beforeunload', () => {
    if (state.timerId) {
        clearInterval(state.timerId);
    }
});

initialize();

function initialize() {
    loadHistory();
    setDifficulty('easy');
    setDuration(60);
    resetTest({ newText: true, keepDifficulty: true });
    renderHistory();
    drawChart();
    updateResultCard({
        difficulty: 'Easy',
        wpm: 0,
        accuracy: 100,
        errors: 0,
        duration: state.duration
    });
}

function setDifficulty(level) {
    if (!passages[level]) return;
    state.difficulty = level;
    document.querySelectorAll(SELECTORS.difficultyChips).forEach((chip) => {
        chip.classList.toggle('chip-active', chip.dataset.difficulty === level);
    });
    resetTest({ newText: true, keepDifficulty: true });
}

function setDuration(seconds) {
    state.duration = seconds;
    state.remainingTime = seconds;
    document.querySelectorAll(SELECTORS.timerChips).forEach((chip) => {
        chip.classList.toggle('chip-active', Number(chip.dataset.timer) === seconds);
    });
    updateTimerDisplay(seconds);
    if (!state.started) {
        updateResultCard({
            difficulty: capitalize(state.difficulty),
            wpm: 0,
            accuracy: 100,
            errors: 0,
            duration: seconds
        });
    }
    if (!state.started) {
        typingInput.value = '';
    }
}

function resetTest({ newText = false, keepDifficulty = false } = {}) {
    if (state.timerId) {
        clearInterval(state.timerId);
    }

    state.started = false;
    state.finished = false;
    state.startTime = null;
    state.timerId = null;
    state.remainingTime = state.duration;
    state.typedCharacters = 0;
    state.correctCharacters = 0;
    state.incorrectCharacters = 0;
    state.mistakes = 0;
    state.lastInputLength = 0;

    if (newText || !state.currentText) {
        state.currentText = getRandomText(state.difficulty);
        hydrateTextDisplay(state.currentText);
    } else {
        updateHighlights('');
    }

    typingInput.value = '';
    typingInput.disabled = false;
    typingInput.focus();

    updateTimerDisplay(state.duration);
    updateLiveStats();
    updateResultCard({
        difficulty: capitalize(state.difficulty),
        wpm: 0,
        accuracy: 100,
        errors: 0,
        duration: state.duration
    });
}

function handleTyping(event) {
    const value = event.target.value;

    if (!state.started && value.length > 0) {
        startTest();
    }

    const text = state.currentText;
    const chars = value.split('');

    state.typedCharacters = chars.length;

    let correct = 0;

    const minLength = Math.min(chars.length, text.length);
    for (let i = 0; i < minLength; i++) {
        const expectedChar = text[i];
        const typedChar = chars[i];

        if (typedChar === expectedChar) {
            correct += 1;
        }
    }

    state.correctCharacters = correct;
    state.incorrectCharacters = Math.max(0, state.typedCharacters - state.correctCharacters);

    if (value.length > state.lastInputLength) {
        const indexOfNewChar = value.length - 1;
        const expected = text[indexOfNewChar];
        const actual = value[indexOfNewChar];
        if (expected === undefined || expected !== actual) {
            state.mistakes += 1;
        }
    }

    updateHighlights(value);
    updateLiveStats();

    state.lastInputLength = value.length;

    if (value.length >= text.length) {
        finishTest(true);
    }
}

function startTest() {
    state.started = true;
    state.startTime = Date.now();
    const durationMs = state.duration * 1000;
    state.timerId = setInterval(() => {
        const elapsed = Date.now() - state.startTime;
        const remaining = Math.max(0, durationMs - elapsed);
        state.remainingTime = remaining / 1000;
        updateTimerDisplay(state.remainingTime);
        updateLiveStats();
        if (remaining <= 0) {
            finishTest();
        }
    }, 100);
}

function finishTest(forceComplete = false) {
    if (state.finished) return;
    state.finished = true;

    if (state.timerId) {
        clearInterval(state.timerId);
        state.timerId = null;
    }

    const elapsedSeconds = state.started
        ? Math.min(state.duration, (Date.now() - state.startTime) / 1000)
        : 0;

    const wpm = calculateWpm(state.typedCharacters, elapsedSeconds || state.duration);
    const accuracy = calculateAccuracy(state.correctCharacters, state.typedCharacters);

    updateResultCard({
        difficulty: capitalize(state.difficulty),
        wpm,
        accuracy,
        errors: state.mistakes,
        duration: Math.round(elapsedSeconds || state.duration)
    });

    toggleResultsModal(true, {
        wpm,
        accuracy,
        errors: state.mistakes,
        duration: Math.round(elapsedSeconds || state.duration)
    });

    const record = {
        id: crypto.randomUUID(),
        timestamp: Date.now(),
        wpm,
        accuracy,
        errors: state.mistakes,
        duration: Math.round(elapsedSeconds || state.duration),
        difficulty: state.difficulty
    };

    addToHistory(record);
    renderHistory();
    drawChart();

    typingInput.disabled = true;
}

function updateHighlights(value) {
    const spans = state.spans;
    const text = state.currentText;

    const length = Math.max(value.length, text.length);

    for (let i = 0; i < length; i++) {
        const span = spans[i];
        if (!span) continue;

        span.classList.remove('correct', 'incorrect', 'current');

        const expectedChar = text[i];
        const actualChar = value[i];

        if (actualChar == null) {
            continue;
        }

        if (actualChar === expectedChar) {
            span.classList.add('correct');
        } else {
            span.classList.add('incorrect');
        }
    }

    const currentIndex = Math.min(value.length, text.length - 1);
    if (spans[currentIndex]) {
        spans[currentIndex].classList.add('current');
    }
}

function hydrateTextDisplay(text) {
    elements.textDisplay.innerHTML = '';
    state.spans = [];
    for (const char of text) {
        const span = document.createElement('span');
        span.textContent = char;
        state.spans.push(span);
        elements.textDisplay.append(span);
    }
    if (state.spans[0]) {
        state.spans[0].classList.add('current');
    }
}

function updateLiveStats() {
    elements.wpmDisplay.textContent = calculateLiveWpm();
    elements.accuracyDisplay.textContent = `${calculateAccuracy(state.correctCharacters, state.typedCharacters).toFixed(0)}%`;
    elements.errorsDisplay.textContent = state.mistakes;
}

function calculateLiveWpm() {
    if (!state.started) return 0;
    const elapsedSeconds = Math.max(1, (Date.now() - state.startTime) / 1000);
    return calculateWpm(state.typedCharacters, elapsedSeconds);
}

function calculateWpm(characters, seconds) {
    if (seconds <= 0) return 0;
    const words = characters / 5;
    const minutes = seconds / 60;
    if (minutes === 0) return 0;
    return Math.max(0, Math.round(words / minutes));
}

function calculateAccuracy(correct, total) {
    if (total === 0) return 100;
    return Math.max(0, Math.min(100, (correct / total) * 100));
}

function updateTimerDisplay(timeInSeconds) {
    const value = Math.ceil(timeInSeconds);
    elements.timerDisplay.textContent = value.toString().padStart(2, '0');
}

function updateResultCard({ difficulty, wpm, accuracy, errors, duration }) {
    elements.resultDifficulty.textContent = difficulty;
    elements.resultWpm.textContent = wpm;
    elements.resultAccuracy.textContent = `${Math.round(accuracy)}%`;
    elements.resultErrors.textContent = errors;
    elements.resultDuration.textContent = `${duration}s`;
}

function toggleResultsModal(isVisible, result = null) {
    const overlay = elements.resultsOverlay;
    if (!overlay) return;

    if (isVisible) {
        overlay.classList.remove('hidden');
        if (result) {
            elements.finalWpm.textContent = result.wpm;
            elements.finalAccuracy.textContent = `${Math.round(result.accuracy)}%`;
            elements.finalErrors.textContent = result.errors;
            elements.finalDifficulty.textContent = capitalize(state.difficulty);
            elements.finalDuration.textContent = `${result.duration}s`;
        }
    } else {
        overlay.classList.add('hidden');
    }
}

function getRandomText(difficulty) {
    const options = passages[difficulty];
    return options[Math.floor(Math.random() * options.length)];
}

function addToHistory(record) {
    state.history.unshift(record);
    if (state.history.length > 25) {
        state.history = state.history.slice(0, 25);
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.history));
}

function loadHistory() {
    try {
        const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (Array.isArray(data)) {
            state.history = data;
        }
    } catch (error) {
        console.error('Failed to read history', error);
        state.history = [];
    }
}

function renderHistory() {
    const list = elements.historyList;
    list.innerHTML = '';

    if (!state.history.length) {
        const empty = document.createElement('li');
        empty.textContent = 'Complete a test to see your history.';
        empty.style.justifyContent = 'center';
        list.append(empty);
        return;
    }

    state.history.forEach((entry) => {
        const item = document.createElement('li');
        const date = new Date(entry.timestamp);
        const dateLabel = date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
        item.innerHTML = `
            <span>${entry.wpm} WPM</span>
            <span>${Math.round(entry.accuracy)}%</span>
            <span>${entry.difficulty}</span>
            <time datetime="${date.toISOString()}">${dateLabel}</time>
        `;
        list.append(item);
    });
}

function drawChart() {
    const canvas = elements.progressChart;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const padding = 32;
    const width = canvas.width - padding * 2;
    const height = canvas.height - padding * 2;

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padding, canvas.height - padding);
    ctx.lineTo(canvas.width - padding, canvas.height - padding);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(padding, padding);
    ctx.lineTo(padding, canvas.height - padding);
    ctx.stroke();

    if (!state.history.length) {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.8)';
        ctx.font = '14px Inter, system-ui';
        ctx.textAlign = 'center';
        ctx.fillText('Results will appear here after your first test.', canvas.width / 2, canvas.height / 2);
        return;
    }

    const values = state.history.map((entry) => entry.wpm);
    const maxValue = Math.max(50, ...values);

    ctx.strokeStyle = 'rgba(99, 102, 241, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();

    state.history.forEach((entry, index) => {
        const x = padding + (width * index) / Math.max(1, state.history.length - 1);
        const normalized = entry.wpm / maxValue;
        const y = canvas.height - padding - normalized * height;
        if (index === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }
    });
    ctx.stroke();

    ctx.fillStyle = 'rgba(99, 102, 241, 0.85)';
    state.history.forEach((entry, index) => {
        const x = padding + (width * index) / Math.max(1, state.history.length - 1);
        const normalized = entry.wpm / maxValue;
        const y = canvas.height - padding - normalized * height;
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
    });

    ctx.fillStyle = 'rgba(148, 163, 184, 0.9)';
    ctx.font = '12px Inter, system-ui';
    ctx.textAlign = 'right';
    ctx.fillText(`${maxValue} WPM`, canvas.width - padding, padding - 6);
}

function capitalize(value) {
    return value.charAt(0).toUpperCase() + value.slice(1);
}
