# Atharva Halam’s portfolio

[Open the portfolio](https://portfolio-atharvaa1.vercel.app/) · [Smart Campus on GitHub](https://github.com/Atharvaa-dev/smart-campus-management) · [Smart Campus portal](https://smart-campus-management-rouge.vercel.app/login.html)

## Local preview

Run `python -m http.server 8000 --bind 127.0.0.1` from the repository root and open [localhost](http://127.0.0.1:8000/). The site is static and needs no build step. Opening the HTML directly from disk uses the still renders.

## Editing the site

- `index.html` contains the page sections, navigation, project card template and project dialog. The previous HTML page URLs forward to their sections.
- `profile.js` handles the About portrait flip, skill descriptions and pointer tilt. The timeline uses native HTML disclosure controls.
- `projects.js` contains the project list, card controls and screenshot gallery.
- `style.css` contains the responsive layout, themes and motion preferences.
- `app.js` handles navigation and theme storage. It caches section positions until the layout changes. Incoming links land directly on their section. Three.js loads when a model approaches the viewport.
- `contact.js` validates the form, submits messages to Web3Forms and handles the confirmation, copy-email button and footer year.
- `developer.js` builds the character and drives its shoulders, elbows, wrists, fingers, eyes and eyebrows. The `arm()` function also documents where a GLB rig could use the same hand targets later.
- `hero-motion.js` times breathing, typing, blinking, stretching, a coffee break, the wave and the theme reaction. `laptop.js` paints a code texture once and scrolls the visible portion as the character types.
- `models.js` sets up the Three.js cameras, lights, campus and roadmap rocket. The developer has a screen light and a close-up camera position. `parts.js` contains the shared shapes and mesh batching.
- `project-motion.js` uses GSAP and ScrollTrigger 3.13.0 from `assets/vendor/` under the [GSAP standard license](https://gsap.com/standard-license/). ScrollTrigger restarts the campus gate sequence on entry. The shared render clock advances the paused timelines only while visible. The campus visit eases into the doorway before the gallery opens.
- `interaction.js` handles drag, touch and keyboard controls. Live scenes on touchscreens take turns drawing and reduce resolution independently after repeated slow frames. Turning live animation off releases the renderer and leaves the page and contact form in place.
- `graphics.js` and `scene-worker.js` share one Three.js renderer across the visible scenes. On compatible phones a worker prepares the geometry and returns one frame at a time. Other browsers prepare scenes in stages on the page. Interactive stills stay visible until a complete frame is available. WebGL drawing pauses during mobile swipes, in background tabs, outside the viewport and while the project dialog is open.
- `parts.js` and `developer.js` reduce the detail of small curved surfaces on touchscreens and narrow windows. The phone layouts use `assets/dots.webp` and `assets/sky.webp` for the dotted hero backdrop and night sky.
- `flight.js` moves the developer between the section headings, cards and learning path. `rider.js` combines the original Three.js character and rocket to generate the 16 poses in `assets/rider.webp`. The browser moves one image with CSS transforms while scrolling.
- `roadmap.js` measures the centers of the three milestone icons after layout changes. The SVG and rider use the same curves. The full version uses ScrollTrigger and GSAP. The lightweight version calculates the same stops directly from scroll position.
- `assets/` includes WebP renders for browsers without WebGL, locally hosted fonts and a tree-shaken Three.js r180 module. Font and library licenses sit alongside the files.

## Live 3D and older devices

The **Live 3D** switch beside the character controls both models. The browser remembers a manual choice. The initial setting is off when the browser reports 4 GB of memory or less, four logical cores or fewer, data saving, a 2G connection, reduced motion or no support for container units. Browsers missing the required graphics or observer APIs use lightweight mode without a switch.

When starting in lightweight mode, the page skips Three.js, GSAP and ScrollTrigger. Tap the developer to wave, drag sideways to turn his head, or change the theme for a wink. He types and blinks between interactions. Hover over or focus **View Projects** to see him point. The campus night view and dashboard still work, and the rider moves at up to about 30 updates per second as you scroll.

`gestures.js` paints the desk once and updates only the head and arms from 28 poses in `assets/gestures.webp` (139 KiB). It pauses during scrolling and removes the canvas when the desk leaves view, the tab is hidden or **View screen** opens. Data Saver and 2G connections wait for the first wave before requesting the poses. Reduced motion skips the download and keeps the still images and buttons.

If repeated live draws take over 110 ms, the page switches to lightweight mode for the current tab. A single slow frame during initialization does not trigger the change. Turning the switch back on restores rotation. To test the automatic default again, clear the `effects` key in both local storage and session storage.

## Contact delivery

The form is connected to the portfolio inbox. To change the recipient, verify the new email address with Web3Forms and replace `YOUR_ACCESS_KEY` in `contact.js` with its [public form key](https://docs.web3forms.com/getting-started/faq). This value is visible to visitors. Keep account passwords and private tokens out of the site.

Use the [local contact page](http://127.0.0.1:8000/#contact) with an internet connection to test delivery. A valid submission sends a real email. To check validation without sending, leave a required field blank and choose **Send message**.

While a request is pending, the form blocks duplicate sends. It clears the fields and shows **Message sent!** only when Web3Forms accepts the request. If the request fails or times out, the draft stays on the page and visitors can use the direct email link.

## Updating About and Skills

- Replace `assets/profile.jpg` with your photo. The square frame crops from the center, so leave a little room around your face. The current placeholder is a portrait rendered from the portfolio’s 3D developer. Initials appear if the image fails to load.
- Edit the text on the back of the portrait and the two timeline entries in `index.html` under `#about`. The Smart Campus entry links to the featured project. Add a college, graduation date or work history when you want to publish those details.
- Each technology in `#skills` has a button and a short explanation. Keep its `aria-describedby` value matched to the ID of the accompanying tip. Use the learning group for skills you are still exploring.
- Technology logos in `assets/icons/` come from [Devicon](https://github.com/devicons/devicon). The [MIT license](assets/icons/LICENSE.txt) is included. Four icons with gradients also have 128 × 128 WebP versions for phones and tablets. Keep both files in sync when replacing an icon.

## Updating projects

Edit the `projects` array in `projects.js`. Smart Campus Management is the featured project. A single card uses the full row on wide screens. Adding a second published project restores the two-column grid. Four draft entries are ready for future work. Each entry needs a unique `slug`. Fill in its summary, tech stack, challenge, solution and links, then set `published: true`. A draft stays out of the page, but the JavaScript file is public.

Add two JPEGs named after the slug and set `screenshot` to a short description for screen readers. The current files use a 1440 × 864 desktop capture and an 820 × 1860 mobile capture. Replacing the files keeps the layout. Missing images show their expected paths.

| Project | Desktop | Mobile |
| --- | --- | --- |
| Smart Campus sign-in | `assets/screenshots/smart-campus-management.jpg` | `assets/screenshots/smart-campus-management-mobile.jpg` |
| Smart Campus dashboard with sample records | `assets/screenshots/campus-dashboard.jpg` | `assets/screenshots/campus-dashboard-mobile.jpg` |

Use `repo` for the GitHub URL and `demo` for a public demo. A project without a `model` opens in screenshot view. Smart Campus uses the `campus` model. Keep the static links in the `noscript` fallback in `index.html` up to date if the published repositories change.

## Interaction checks

Tap the developer to get a wave. Hover over **View Projects** or focus it with the keyboard to see the developer point toward it. Toggle the theme for a wink. Leave the hero visible for about 20 seconds to see the coffee break and stretch.

Choose **View screen** to move over the developer’s shoulder, then **Back to desk** to return. Reduced motion gives instant camera changes and disables automatic gestures. Browsers without WebGL can still show the desk, screen and wave as still renders.

Drag the character or campus horizontally to turn it, or focus a scene and use the arrow keys. Home resets the view. Enter or Space triggers the scene’s action.

Use **Night view** to light the windows in sequence. Tap the campus or choose **Dashboard** to zoom in and preview the student interface. These images were captured locally with sample records. Scrolling away or pressing Escape during the zoom cancels it.

With reduced motion enabled, controls change the view immediately. With WebGL disabled, they switch between still renders.

Switch between **3D** and **Screenshots** on the Smart Campus card. Choose **Expand** to compare desktop and mobile captures, then tap the image to zoom. Escape or the close button returns to the card.

**GitHub Repo** opens the Smart Campus repository. **Live Demo** opens Smart Campus sign-in.

Choose **Flip** on the portrait to see internship interests and a link to Contact. Expand the timeline entries with a tap, Enter or Space. Hover over a technology or use Tab to see its explanation. Tapping a skill on a phone opens the description below the icons. Tap again or use Escape to dismiss it. Reduced motion disables the portrait animation, tilt and floating icons.

Scroll down to launch the rider. Tap him to wave, try the campus night view, then follow the highlighted tech stack and learning path. Scroll back up to return him to his desk. In **Currently learning**, scroll down and back up. The rider shows a web page, chat bubble and trophy at the three stops. The trail and icons should light in order and reverse with scrolling. On large screens, **Replay flight** runs the trip once. Scroll to resume manual control. Reduced motion replaces the flight with a static rocket and keeps all three descriptions readable.

## Mobile and motion checks

- Start with an empty cache and swipe immediately to Contact. The rider should follow the page without starting a 3D scene at every stop. Return to the top and try **View screen** while the model loads. The camera should keep the requested view when the live scene replaces the still.
- With **Live 3D** off, reload and check that no worker, Three.js or animation libraries load. Test the wave, horizontal head turn, theme wink, screen, campus controls and three roadmap stops. Swipe vertically from the character and confirm the page scrolls without a wave. Switch live rendering on and off twice and check that the page keeps its position.
- Block `scene-worker.js` and reload. The scenes should still respond to rotation using the browser's in-page renderer. Disable WebGL as well to check the still-image controls.
- Open [Contact](http://127.0.0.1:8000/#contact) in a fresh tab. Confirm the form is ready without loading the 3D scenes. Choose **Back to top** and check that the character responds to a tap.
- Swipe up and down from the middle of each model. The page should move without activating the model. Drag horizontally to rotate it. Turn the phone sideways and confirm the scene stays visible and both sets of controls fit.
- Enlarge the text and try the menu, project controls and skill descriptions. Open a project dialog in landscape and check that its close button stays within reach.
- Enable reduced motion while the rocket is moving. Check that the rider disappears, the static rocket and three milestones remain visible, and section links jump immediately. Controls should still work. Turn the setting off to resume motion.
- In a browser performance recording, check for WebGL draws while scrolling on a phone, viewing Contact or viewing the project gallery. The scenes should retain their last frame until visible and idle again.

## Updating Three.js

The local Three.js r180 bundle includes `PointLight` for the laptop. To rebuild it in a temporary folder with `three@0.180.0` and `esbuild@0.28.2` installed, save this as `three-entry.js`.

```js
export {
  Scene, OrthographicCamera, WebGLRenderer, Group, Mesh, MeshStandardMaterial, MeshBasicMaterial,
  PointLight, DirectionalLight, HemisphereLight, PCFSoftShadowMap, CanvasTexture, SRGBColorSpace,
  PlaneGeometry, CylinderGeometry, SphereGeometry, BoxGeometry, TubeGeometry, Shape, ExtrudeGeometry,
  CatmullRomCurve3, Vector3, Color, Float32BufferAttribute
} from 'three';
export { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
```

Run `npx esbuild three-entry.js --bundle --minify --format=esm --legal-comments=inline --outfile=three.js` and replace `assets/vendor/three.js` with the output. Keep the Three.js license alongside it.

## Updating character artwork

To rebuild the lightweight gestures after editing the developer model, run this in the local preview console and replace `assets/gestures.webp` with the download.

```js
const { createRenderer } = await import('./models.js');
const { renderGestures } = await import('./gesture-poses.js');
const renderer = createRenderer();
const link = document.createElement('a');
link.href = renderGestures(renderer).toDataURL('image/webp', 0.755);
link.download = 'gestures.webp';
link.click();
renderer.dispose();
```

After editing the models, open the local preview and run this in the browser console to download a fresh `rider.webp`. Replace the copy in `assets/` with the download.

For `rider-lite.webp`, pass 160 as the second argument to `renderPoses` and use WebP quality 0.86. The smaller developer poses use 760 × 608 pixels and the campus uses 660 × 378 pixels. Each has the same name as the original render with `-lite` before the file extension.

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
