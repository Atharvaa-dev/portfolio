# Atharva Halam’s portfolio

[Open the portfolio](https://portfolio-atharvaa1.vercel.app/) · [Smart Campus on GitHub](https://github.com/Atharvaa-dev/smart-campus-management) · [Smart Campus portal](https://smart-campus-management-rouge.vercel.app/login.html)

## Local preview

Run `python -m http.server 8000 --bind 127.0.0.1` from the repository root and open [localhost](http://127.0.0.1:8000/). The site is static and needs no build step. Opening the HTML directly from disk uses the still renders.

## Editing the site

- `index.html` contains the content, navigation and project links. The previous HTML page URLs forward to their sections.
- `style.css` contains the responsive layout, themes and motion preferences.
- `app.js` handles navigation, theme storage and contact actions. The form opens a draft in the visitor’s email client.
- `developer.js` builds the character and moves its eyes, head, arm and fingers. `models.js` sets up the Three.js cameras, lights, campus, editor and roadmap rocket. `parts.js` contains the shared shapes and mesh batching.
- `interaction.js` handles drag, touch and keyboard controls. Visible models share one renderer. On phones, WebGL drawing pauses during swipes and resumes once scrolling settles.
- `flight.js` moves the developer between the section headings, cards and learning path. `rider.js` combines the original Three.js character and rocket to generate the 12 poses in `assets/rider.webp`. The browser moves one image with CSS transforms while scrolling.
- `assets/` includes WebP renders for browsers without WebGL, locally hosted fonts and a tree-shaken Three.js r180 module. Font and library licenses sit alongside the files.

## Interaction checks

Tap the developer to get a wave. Drag the character or either project horizontally to turn it, or focus a scene and use the arrow keys. Home resets the view. Enter or Space triggers the scene’s action.

Use **Night view** to light the campus windows. Choose **Run sketch** to spin the cube, then **Stop sketch** to return to the code. With WebGL disabled, the same buttons switch between still renders.

Each project title links to the project repository. **Live Demo** opens the Smart Campus sign-in screen or the portfolio itself.

Scroll down to launch the rider. Tap him to wave, try both project switches, then follow the highlighted tech stack and learning path. Scroll back up to return him to his desk. With reduced motion enabled, scrolling leaves the models still.

## Updating the rider artwork

After editing the models, open the local preview and run this in the browser console to download a fresh `rider.webp`. Replace the copy in `assets/` with the download.

```js
const { createRenderer } = await import('./models.js');
const { renderPoses } = await import('./rider.js');
const renderer = createRenderer();
const link = document.createElement('a');
link.href = renderPoses(renderer).toDataURL('image/webp', 0.874);
link.download = 'rider.webp';
link.click();
renderer.dispose();
```
