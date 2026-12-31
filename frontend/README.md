# The built website

`index.html` and `ui/` are made by `npm run build` in [`web/`](../web/README.md). Do not edit them by hand: the next build writes over them.

The Python server serves this folder at `http://localhost:8000/`. Opening `index.html` as a file does not work.

`samples/` holds the sample leaves. The website shows them, and the server tests use them.
