# Fullscreen Board for Chess.com

A small browser extension that makes the Chess.com board fill your screen, with black around it and nothing else in the way.

## What it does

- Makes the board as tall as your screen, in real full screen
- Shows both players' clocks next to the board
- Adds a **Resign** button that asks before it resigns (it says **Abort** in the first moves)
- Adds **New Game** and **Game Review** buttons after each game
- Works in live games and against bots

## Install

It works in Chrome, Edge, Brave and Opera. It isn't in the Chrome Web Store, so you load it by hand:

1. On this page, click **Code**, then **Download ZIP**, and unzip it somewhere you'll keep it.
2. Open `chrome://extensions` (`edge://extensions` in Edge).
3. Turn on **Developer mode**.
4. Click **Load unpacked** and pick the unzipped folder, the one with `manifest.json` in it.
5. Refresh Chess.com.

To update, replace the folder with the new version, click the reload arrow on the extension, and refresh Chess.com.

## Use

Click the green **Full screen board** button at the bottom right of a game, or press **Shift+F**.

| Key | What it does |
| --- | --- |
| Shift+F | Turn the full screen board on or off |
| Shift+S | Switch between the normal board and one stretched to fill the whole screen |
| Shift+C | Change the clock size |
| Esc | Exit |

No clocks showing? Bot games start with no timer. Pick a time under **Options** before you press Play.

## Fair play and privacy

- It never reads the position, suggests moves or plays for you.
- It only runs on `www.chess.com`, and it doesn't collect or send any data. Your board and clock size settings are saved in your own browser.

This is an unofficial project. It isn't made, approved or supported by Chess.com, so use it at your own risk. A change to their site can break it. If that happens, please open an issue.
