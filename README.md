# kvarenya.github.io

My personal site: [kvarenya.github.io](https://kvarenya.github.io). Plain HTML, CSS and a little JavaScript. GitHub Actions builds it and publishes it on every push to `main`.

## Changing things

| To change | Edit |
| --- | --- |
| Resume, CV page, job and research cards | `documents/resume.tex` |
| Any other homepage text | `pages/index.html` |
| Menu | `pages/_nav.html` |
| Styles | `css/style.css` |
| "Page not found" page | `pages/404.html` |

In `resume.tex`, a `%web:` line under a job sets its homepage blurb. Those lines never show in the PDF.

The Projects section is hidden. Search for "Projects" in `pages/index.html` and `pages/_nav.html` to bring it back.

## Previewing

```
python3 scripts/build.py --serve
```

Then open http://localhost:8000. The PDF link only works on the live site, because GitHub builds the PDF.

## If a build fails

The live site stays as it was. The red run in the Actions tab shows what broke, including the line number for LaTeX errors.
