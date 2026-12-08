# Typing Speed Lab

![Typing speed test preview](./preview.png)

A distraction-free typing speed test built with vanilla HTML, CSS, and JavaScript. Practice with curated passages, track accuracy in real time, and review how your performance evolves across sessions.

## ✨ Features

- **Random passages** grouped into easy, medium, and hard difficulty tiers.
- **Live feedback** with WPM, accuracy, timer countdown, and error tally.
- **Character highlighting** that marks correct letters in green and mistakes in red as you type.
- **Configurable timers** for 30, 60, or 90-second tests.
- **Results modal** summarizing each run with WPM, accuracy, errors, duration, and difficulty.
- **Persistent history** stored in `localStorage` so past attempts reappear on refresh.
- **Progress chart** plotting WPM over time to visualize improvements.
- **Quick retry** and shuffle controls to jump into a new test instantly.

## 🧮 Metrics

- **Words per minute**: $\text{WPM} = \frac{\text{characters typed} / 5}{\text{minutes elapsed}}$
- **Accuracy**: $\text{Accuracy} = \frac{\text{correct characters}}{\text{total characters typed}} \times 100$
- **Errors**: counts every incorrect keystroke (even if corrected later), while the prompt highlights the characters currently wrong in red.

## 🚀 Getting Started

1. Clone or download this folder.
2. Open `index.html` in a modern browser (Chrome, Edge, Firefox, or Safari).
3. Pick a difficulty and timer, press **Shuffle Text** if you want a different passage, and start typing in the input field.

No build tools or dependencies are required.

## 🧭 Layout Overview

```
/Typing Speed Test
├── index.html   # App layout and controls
├── styles.css   # Visual design and responsive styling
├── app.js       # Typing logic, metrics, history, and chart rendering
└── README.md    # This guide
```

## 🛠 Customizing

- Add your own passages by editing the `passages` object in `app.js`.
- Adjust timer options by changing the timer buttons in `index.html`.
- Tweak styling variables (colors, spacing) by updating CSS custom properties at the top of `styles.css`.

## 🧹 Clearing History

The app saves up to 25 past attempts in `localStorage`. To remove them, run the snippet below in your browser console:

```js
localStorage.removeItem('typing-speed-lab-history');
```

## ✅ Quality Notes

- Vanilla JavaScript only—no external dependencies.
- Tested in Chromium-based browsers; other modern browsers should work equivalently.
- Designed to be responsive from mobile to desktop.

Enjoy tracking your typing progress! 🎯
