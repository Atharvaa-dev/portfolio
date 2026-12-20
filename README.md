# Atharva Halam’s portfolio

[Open the portfolio](https://portfolio-phi-blue-81.vercel.app/) · [Smart Campus on GitHub](https://github.com/Atharvaa-dev/smart-campus-management) · [Smart Campus portal](https://smart-campus-management-rouge.vercel.app/login.html) · [Dashboard demo](https://atharvaa-dev.github.io/smart-campus-dashboard/)

## Local preview

Run `python -m http.server 8000 --bind 127.0.0.1` from the repository root and open [localhost](http://127.0.0.1:8000/). The site is static and needs no build step. Opening the HTML directly from disk uses the still renders.

## Editing the site

- `index.html` contains the content, navigation and project links. The previous HTML page URLs forward to their sections.
- `style.css` contains the responsive layout, themes and motion preferences.
- `app.js` handles navigation, theme storage and contact actions. The form opens a draft in the visitor’s email client.
- `models.js` builds the computer, campus, analytics dashboard, editor and roadmap rocket with Three.js. `interaction.js` handles scroll, drag, touch and keyboard controls and draws only when a scene changes.
- `assets/` includes JPEG screenshots, WebP renders for browsers without WebGL, locally hosted fonts and a tree-shaken Three.js r180 module. Font and library licenses sit alongside the files.

## Interaction checks

Drag horizontally over the computer, or focus it and press the arrow keys. Home resets the view. Hover over a project illustration to change the viewing angle. Open a screenshot from the thumbnail and use the arrow keys to move between projects. Escape closes the gallery.

Each title and illustration links to the project repository. **Live Demo** opens the Smart Campus sign-in screen, the sample dashboard or the portfolio itself. The campus dashboard uses sample records.

Scroll from the projects to the learning roadmap to see the clock, bar chart, editor pointer and rocket move. With reduced motion enabled, scrolling leaves the models still.
