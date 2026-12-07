# Brain Explorer

An interactive, educational 3D model of the human brain. Rotate, zoom and pan; select regions to see where they are and what they do; and step through simplified animations of **sensory input, movement, memory formation, emotion and attention**.

It is a plain static site: no build step, no server, no database, no external 3D assets. The brain is generated in the browser. Three.js is bundled in `vendor/`, so nothing is loaded from a CDN.

> Educational model only. Shapes are stylised and the process animations are schematic; real brain activity is far more complex. Not for medical use.

## Features

**Anatomy**
- 41 selectable regions: the four lobes, cerebellum, brainstem, hippocampus, amygdala, thalamus, hypothalamus, basal ganglia, corpus callosum, the **pineal gland**, plus cortex areas (primary motor, somatosensory, Broca's, Wernicke's, auditory, primary visual)
- **Major gyri** (12): superior, middle and inferior frontal, precentral, postcentral, supramarginal, angular, superior, middle and inferior temporal, cingulate and parahippocampal. Switch on "Show major gyri on the cortex" in View options. The cingulate and parahippocampal gyri lie on the inner surface, so they are drawn as bands you see with "See inside" or by selecting them
- **Sensory pathway structures** (inside the brain): optic nerve, optic chiasma, optic tract, lateral geniculate nucleus; olfactory bulb and tract, piriform cortex; cochlear nuclei, superior olivary complex, inferior colliculus, medial geniculate nucleus
- Click the model, click a label, hover for a name tooltip, search, or use the list; each region has location, functions, a "Did you know?" fact and links to the processes it takes part in

**Processes** (4-step animated sequences with play/pause, back/next, glowing pathways with direction arrows)
Sensory input, Movement, Memory formation, Emotion, Attention, Language, Vision, Pain, Reward and habits, Stress response, Sleep and wake (now including the pineal gland and melatonin), plus three detailed pathways: **Visual pathway** (retina, optic nerve, chiasma with partial crossing, optic tract, LGN, optic radiation, V1), **Olfactory pathway** (nose, bulb, tract, piriform cortex, amygdala and hippocampus, orbitofrontal cortex; skips the thalamus first) and **Auditory pathway** (cochlea, cochlear nuclei, superior olive, inferior colliculus, MGN, auditory cortex, Wernicke's area)

**Learning tools**
- Guided tour through 12 structures
- 10-question quiz ("which region is highlighted?" and "which region does this?")
- Shareable links: the URL records the selected region or process step, e.g. `#r=hippocampus` or `#p=memory&s=3`

**View controls**
Labels, See inside, Auto-rotate, Reset camera, Whole brain, Save image (PNG), light/dark theme (follows your system by default), camera presets (left, right, top, bottom, front, back), cortex opacity slider, functional-area overlay, and left/right hemisphere toggles

**Quality**
Responsive layout, keyboard support, visible focus, screen-reader announcements, reduced-motion support, and a readable fallback panel if WebGL is unavailable

### Keyboard
Tab to the 3D view, then: arrows rotate, `+` / `-` zoom, Shift + arrows pan, `R` resets the camera. `Esc` returns to the whole brain from anywhere. Everything else is reachable with Tab and Enter/Space.

### Share links
`index.html#r=amygdala` opens with a region selected; `index.html#p=emotion&s=2` opens a process at step 2.

## Project layout

```
index.html          page (relative URLs only)
css/styles.css
js/main.js          UI and state
js/viewer.js        Three.js scene, camera, labels, pathways
js/brainModel.js    procedural brain geometry
js/data.js          region and process content (edit text here)
js/noise.js         simplex noise
vendor/             Three.js r170 (MIT) + OrbitControls + BufferGeometryUtils
.nojekyll           tells GitHub Pages to serve files as-is
.github/workflows/pages.yml   optional Actions deployment
```

## Run locally

ES modules do not load from `file://`, so use any static server from this folder:

```bash
python3 -m http.server 8000      # then open http://localhost:8000
# or: npx serve .
```

To mimic a GitHub Pages project URL, serve the folder's *parent* and open `/brain-explorer/`.

## Publish on GitHub Pages

1. Create a new GitHub repository (e.g. `brain-explorer`) and push these files to the `main` branch, with `index.html` at the repository root:
   ```bash
   git init
   git add .
   git commit -m "Brain Explorer"
   git branch -M main
   git remote add origin https://github.com/<your-user>/brain-explorer.git
   git push -u origin main
   ```
2. In the repository go to **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**, choose branch **main** and folder **/ (root)**, then **Save**.
4. After a minute the site is live at `https://<your-user>.github.io/brain-explorer/`.

*Alternative:* set **Source** to **GitHub Actions**; the included workflow `.github/workflows/pages.yml` deploys on every push to `main`.

All asset URLs are relative (`./vendor/...`, `./js/...`), so the site works under the `/brain-explorer/` project path. If you rename the repo, nothing needs changing.

## Customising

- Text, colours, facts, tour order and processes: `js/data.js` (add a process by adding an object with steps and `[from, to]` pathways)
- Pathway options: `route: ['opticnerve', 'chiasma', 'optictract']` makes a pathway follow those nerves and tracts, `cross: true` switches sides after the chiasma (or ends on the opposite side), `via: [[x, y, z]]` adds waypoints, `lift` raises the line
- Gyri boundaries: `gyrusOf()` in `js/brainModel.js`; nerve, tract and nucleus positions are in `buildBrain()`
- Brain shape (fold density, lobe boundaries): constants at the top of `js/brainModel.js` and the noise frequencies in `buildHemisphere`
- Mesh detail: `buildBrain({ detail })` in `js/viewer.js` (56 desktop, 40 touch devices)

## Credits
Three.js (MIT, see `vendor/LICENSE-three.txt`). Simplex noise algorithm by Stefan Gustavson (public domain).


## Cortex data and credits

The cerebral cortex is a real human brain surface, not a generated shape. It is the group-average (S1200, MSMAll) pial surface of the Human Connectome Project in fsLR 32k space, with separate left and right hemispheres. Lobes, major gyri and functional areas are labelled from the Glasser et al. (2016) HCP-MMP1.0 parcellation (see `js/cortexData.js`, generated from the data distributed in the `hcp_utils` Python package).

- Data were provided by the Human Connectome Project, WU-Minn Consortium (Principal Investigators: David Van Essen and Kamil Ugurbil; 1U54MH091657) funded by the 16 NIH Institutes and Centers that support the NIH Blueprint for Neuroscience Research, and by the McDonnell Center for Systems Neuroscience at Washington University.
- Glasser, M.F. et al. (2016). A multi-modal parcellation of human cerebral cortex. Nature 536, 171-178.
- The folds are slightly exaggerated using the surface's own sulcal depth, because the group average is smoother than a single brain.
- The cerebellum, brainstem, deep structures and sensory pathway structures are simplified models placed using standard (MNI) anatomical coordinates.
