# Star fix: *word goes into the message and corrects it

You sent a message with a typo and type the right word with a star, as everybody does.
The word goes into the message and takes the place of the wrong one.

[![The word *Tuesday goes from the input field into the sent message](Media/preview.jpg)](Media/demo.mp4)

* [Media/demo.mp4](Media/demo.mp4): the concept (1080×1080, 60 fps, loops)
* [Media/calm.mp4](Media/calm.mp4): the same story with an almost still camera
* [Media/interface.mp4](Media/interface.mp4): a plain screen recording, without the 3D phone

## Why

"Tuseday", and right after it "*Tuesday". People have been correcting themselves like this for years, and the chat keeps both the mistake and the correction.
Editing exists, but it takes a long press, a menu, the cursor in the right place.

* **Type \*word.** While you type, the word it is meant for lights up in your last message, and the arrow on the button turns into a tick.
* **Send**, and the word goes to its place. There is no extra message, the old one is marked as edited.
* **Not that word?** Tap the lit one, and the text goes out as an ordinary message.

The star can stand before the word or after it.

## Try it

Download [prototype.html](prototype.html) and open it in a browser, on a computer or on a phone. One file, works offline.

Build it yourself (Node 18+):

```sh
npm install
node build.mjs      # dist/star-fix.html
```

## Status

This is a **working standalone prototype** in TypeScript: every gesture and animation in the videos runs from this code.
It is not wired into a Telegram client yet, that would be the next step.

The search for the word, the typing and the correction are live: type your own words with a mistake and correct them.

## How it could plug into Telegram iOS

The prototype follows the metrics and behaviour of the official sources (`4334a025cfdf`, 30 Nov 2026).

| Step | What is already there |
|---|---|
| The correction | An ordinary edit of the message, with the same time limit and the same "edited" mark |
| Which word is meant | `src/match.ts`: the word that needs the fewest changes. It works on the phone, for any language with letters |
| The button | `ChatTextInputPanelNode` already shows a tick when a message is edited |

**What is open.** How many messages back to look: the prototype takes the last one. Two similar words in one message: now the later one is taken.
A correction of several words ("*on Tuesday") needs a comparison of phrases.

## Repository

| Path | What |
|---|---|
| `src/match.ts` | Finds the word that is meant |
| `src/fix.ts` | The word goes to the bubble and takes its place |
| `src/input.ts` | The input field and the button |
| `src/keyboard.ts` | The keyboard on the screen |
| `src/main.ts` | Gestures |
| `src/feed.ts`, `src/screen.ts` | Chat history, title bar, input field |
| `src/motion.ts` | Exact springs, finger velocity, scrolling with inertia |
| `src/glass.ts`, `src/liquid.ts` | The glass of the buttons |
| `src/chat.ts` | The conversation in the prototype |

## Good to know

* No libraries. The render loop sleeps when nothing moves.
* Works with a real keyboard too.
* The conversation and the people are made up. The authors of the photos are in [PHOTOS.md](PHOTOS.md).
* The bubble shape is ported from Telegram iOS, the icons and the chat pattern come from its resources, so the code is under
  [GPL-2.0](LICENSE).

Concept and design: [@waxe07](https://t.me/waxe07)
