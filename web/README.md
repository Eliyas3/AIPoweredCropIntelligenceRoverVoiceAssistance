# The website of the Crop Intelligence Rover

React, Vite and plain JavaScript. The finished page is written into `../frontend`, and the Python server serves it from there. The server itself does not need Node.

## Start

Node 22 or newer. Start the Python server on port 8000 first, then:

```sh
npm install
npm run dev     # http://localhost:3000, asks the server on port 8000 for data
npm test
npm run build   # writes ../frontend/index.html and ../frontend/ui
```

Commit what `npm run build` writes. The live server only runs `git pull`.

## Where things are

| | |
|---|---|
| `src/words.js` | Every word on the page |
| `src/styles/tokens.css` | Every colour, size and time |
| `src/parts` | Button, menu, pane, number field, choice, notice |
| `src/pages` | One file for each page |
| `src/api` | Requests with a time limit, and what the answers mean |
| `src/leaf` | The camera, the photo, the check, and what may be said about a leaf |
| `src/glass` | The landscape and the glass in front of it |
| `src/test` | `look.test.js` keeps out what the design does not allow |

While developing, `http://localhost:3000/#/parts` shows every part in every state, also in Hindi and Punjabi. It is not in the build.

## A leaf

- `src/leaf/check.js` runs one check at a time: validate the photo, then ask for the answer. The photo stays in the memory of the page, and is gone when the page is closed.
- Below 50 percent `src/leaf/answer.js` gives out no name, no damage and no treatment, so no page can show them by mistake.
- A photo is made smaller (2048 pixels), turned upright, and loses the place where it was taken before it is sent.
- When the owner of the server has set a Groq key, the server sends a small copy of each photo to Groq. The page says so before a photo is taken.
- The page may only open the camera over https or on `localhost`. Everywhere else the phone's own camera opens.
- `src/leaf/advice.js` puts known sentences of the server into plain words, and leaves out advice that belongs to another illness.

## The glass

One picture, or the photo of the leaf, and up to three pieces of glass are drawn with WebGL, and only while something moves. Without WebGL, with "save data", with less transparency or more contrast, or on a phone that turns out to be too slow, the page shows plain tinted shapes with the same words in the same places.

## Good to know

- Addresses stand behind a hash, such as `#/field`, because the server only knows `/`.
- The landscapes are computer-made. They do not show a real field, and they are never used as a result.
- The Hindi and Punjabi words on the parts page only test the letters. Somebody who speaks these languages must check them before they are used.
- The typefaces are Host Grotesk, Anek Devanagari and Anek Gurmukhi. Their licence is in `src/fonts/OFL.txt`.
