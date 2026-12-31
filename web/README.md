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
| `src/api` | Requests with a time limit, what the answers mean, and the weather alerts in plain words |
| `src/scenes` | The landscapes, the leaf behind the camera page, and the photo of the rover |
| `src/leaf` | The camera, the rover's two cameras, the photo, the check, and what may be said about a leaf |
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

## The field and the rover

- A reading is live for 35 seconds. After that the page says how old it is, and gives no advice any more.
- `#/field/closer` shows the past as the surface of the water in the glass. It takes the newest readings without a break of more than 5 minutes, and never the values that somebody only tried.
- `src/api/weather.js` puts the twelve weather rules of the server into plain words. The names and amounts of medicines stay the server's own words, with the warning next to them. A test reads the rules of the server, so a new rule there makes it fail.
- `#/leaf/rover` asks for the two cameras only while it is open. The photo goes to the check byte for byte as the camera sent it, because the server compares it.
- There are no buttons that drive the rover, because no program on the rover listens to them.

## Crops

- `#/crops` asks for nothing of its own. The three crops come with the reading in `GET /latest`.
- `#/crops/try` sends `POST /predict` only when a person presses the button, because the server writes these numbers over the last measured ones. The whole page is milky, the fields start empty, and the answer begins with "If", so nobody takes tried numbers for the field.
- The server insists on the water in the soil, although it does not change the crops. When nobody measured it, 50 goes along, and the page says so.

## How it works

- `src/api/useSystem.js` asks every 15 seconds what is working, only while `#/how` is open.
- The limits in "When to water" are those of `backend/app/services/environmental_risk_service.py`. The test results come from the reports in the repository. When one of them changes, `src/words.js` must change too.

## The glass

One picture, or the photo of the leaf, and up to three pieces of glass are drawn with WebGL, and only while something moves or the wind blows. Without WebGL, with "save data", with less transparency or more contrast, or on a phone that turns out to be too slow, the page shows plain tinted shapes with the same words in the same places.

`src/glass/Stage.jsx` moves the glass with GSAP. GSAP is loaded after the first page, so the first words do not wait for it. Every movement can be interrupted, and people who want less motion get none.

`src/glass/wind.js` is the wind: plants sway, water ripples, clouds drift, and over the bare soil only mist and shadows pass. It is drawn by the same shader as the glass, about 30 times a second. `src/scenes/*-air.webp` say how far each place may move (red: plants, green: water, blue: clouds). Each landscape is measured first, and when one picture costs the graphics chip more than 9 ms, it stays still. It also stays still for people who want less motion, on a slow processor and with the simple glass, stops when the device cannot keep up, and rests when nobody touched anything for 90 seconds or the landscape is scrolled away.

`src/glass/Morning.jsx` lays a slow morning light over the sky of the start page, with ShaderGradient. It is large (270 KB compressed), so it is loaded only when the page is idle, and never with "save data", a slow connection, a slow phone, less motion or the simple glass. The picture below it is complete without it.

`index.html` asks for the newest reading while the program still loads, but only on the pages that begin with it.

## Good to know

- Addresses stand behind a hash, such as `#/field`, because the server only knows `/`.
- The landscapes are computer-made. They do not show a real field, and they are never used as a result.
- The Hindi and Punjabi words on the parts page only test the letters. Somebody who speaks these languages must check them before they are used.
- The typefaces are Host Grotesk, Anek Devanagari and Anek Gurmukhi. Their licence is in `src/fonts/OFL.txt`.
