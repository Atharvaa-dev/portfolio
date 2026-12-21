# Atharva Halam’s portfolio

[Open the portfolio](https://portfolio-atharvaa1.vercel.app/) · [Smart Campus on GitHub](https://github.com/Atharvaa-dev/smart-campus-management) · [Smart Campus portal](https://smart-campus-management-rouge.vercel.app/login.html)

## Local preview

Run `python -m http.server 8000 --bind 127.0.0.1` from the repository root and open [localhost](http://127.0.0.1:8000/). The site is static and needs no build step. Opening the HTML directly from disk uses the still renders.

## Editing the site

- `index.html` contains the content, navigation and project links. The previous HTML page URLs forward to their sections.
- `style.css` contains the responsive layout, themes and motion preferences.
- `app.js` handles navigation, theme storage and contact actions. The form opens a draft in the visitor’s email client.
- `developer.js` builds the character and moves its eyes, head, arm and fingers. `models.js` sets up the Three.js cameras, lights, campus, editor and roadmap rocket. `parts.js` contains the shared shapes and mesh batching.
- `interaction.js` handles scrolling, drag, touch and keyboard controls. Visible models share one renderer and idle scenes keep their last frame.
- `assets/` includes WebP renders for browsers without WebGL, locally hosted fonts and a tree-shaken Three.js r180 module. Font and library licenses sit alongside the files.

## Interaction checks

Tap the developer to get a wave. Drag the character or either project horizontally to turn it, or focus a scene and use the arrow keys. Home resets the view. Enter or Space triggers the scene’s action.

Use **Night view** to light the campus windows. Choose **Run sketch** to spin the cube, then **Stop sketch** to return to the code. With WebGL disabled, the same buttons switch between still renders.

Each project title links to the project repository. **Live Demo** opens the Smart Campus sign-in screen or the portfolio itself.

Scroll from the projects to the learning roadmap to see the clock, editor pointer and rocket move. With reduced motion enabled, scrolling leaves the models still.
