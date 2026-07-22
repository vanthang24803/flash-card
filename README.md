# 🎴 KaChiKa Japanese Vocabulary App

A premium mobile-first Japanese vocabulary learning web application inspired by the elegant user interface and interactive experience of [Kachika.app](https://kachika.app/en/).

## ✨ Key Features

- **📱 Premium Mobile-First Layout**: Sleek card design with warm background palettes, rounded corners, and glowing borders. Optimized layout with centered study cards and a locked navigation bar pinned to the bottom of the screen.
- **🎴 3D Spaced-Repetition Flashcards**: Interactive 3D card flipping to learn Kanji, Hiragana reading, and English/Vietnamese meanings. Features drag-and-swipe gestures (swipe right to mark as **"GOT IT / KNOWN"**, swipe left to mark as **"REVIEW AGAIN / UNKNOWN"**) complete with tilt effects and animated stickers.
- **🔊 AI Audio Pronunciation**: Built-in browser-native Text-to-Speech (TTS) integration that automatically reads Japanese words using standard native pronunciation when flipping cards or clicking the audio icon.
- **✍️ Interactive Quiz Mode**: Dynamically generates multiple-choice questions (Kanji ➜ Meaning, Kanji ➜ Hiragana, Meaning ➜ Kanji) using random distractors from other units to test your memory.
- **🔍 Full-Text Search Dictionary**: Real-time dictionary search across all vocabulary terms by Kanji, reading, or meaning, filterable by specific units.
- **📊 Stats & Streak Tracker**: Tracks consecutive study days (Streak), word status distributions, and saves progress directly in the browser's LocalStorage.
- **🌐 Bilingual English-Vietnamese Translations**: Toggle between English and Vietnamese definitions instantly using a polished language switcher button.
- **📲 Progressive Web App (PWA)**: Install the app directly onto your mobile home screen (iPhone, iPad, Android). Supports full-screen standalone window display and offline usage.

---

## 🚀 Getting Started

Please follow these simple steps to run the application locally on your machine:

### Step 1: Copy the `db.json` Database File

To populate the application, copy the source `db.json` file into the `public/` directory of the project:

- Source Path: `\db.json`
- Destination Path: `\kachika-app\public\db.json`

### Step 2: Install Dependencies and Start Development Server

Open your terminal (Command Prompt, PowerShell, or WSL) and execute the following commands:

```bash
# Navigate into the project directory
cd D:/Workspace/Node/kachika-app

# Install package dependencies
npm install

# Start the local development server
npm run dev
```

### Step 3: Open the Web Application

Once the dev server is active, open your web browser and navigate to:
👉 **[http://localhost:3000](http://localhost:3000)** (or the port specified in your terminal).

---

## 📲 Installing the Mobile App (PWA Setup)

To use the web application on your mobile device as if it were a native app:

1. Access the web app using your mobile browser using the local network IP address (displayed in the terminal after running `npm run dev`).
2. Follow these setup steps depending on your operating system:
   - **On iPhone/iPad (Safari)**: Tap the **Share** button ➜ Select **"Add to Home Screen"**.
   - **On Android (Chrome/Firefox)**: Tap the **3-dots menu** ➜ Select **"Install App"** or **"Add to Home Screen"**.

_Once added, tap the KaChiKa logo icon on your home screen to launch the app in standalone fullscreen mode (no browser address bars) with full offline caching support._

---

> [!TIP]
> For the best testing experience on desktop browsers, press **F12** and enable the mobile emulation overlay (**Responsive Device Mode**) to preview the mobile interface correctly.
