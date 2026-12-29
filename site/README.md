# Website content guide

The website is a static frontend. Keep its HTML, CSS, JavaScript, and CAD worker in this `site/` folder. GitHub Actions assembles these files with project documentation, photos, and model files, then deploys the result to GitHub Pages whenever `main` is pushed.

## Add a personal project

1. Create a project folder at the repository root. Put its `README.md`, photos, and model files in that folder.
2. Open `site/app.js` and add an object to the `projects` array near the top:

```js
{
  slug: "mini-soldering-station",
  title: "Mini Soldering Station",
  subtitle: "Short card description.",
  readme: "Mini Soldering Station/README.md",
  models: [
    { label: "Enclosure drawing", file: "Mini Soldering Station/files/Soldering_station.dxf" },
    { label: "Printed case", file: "Mini Soldering Station/files/case.stl" },
  ],
}
```

3. Use a unique lowercase `slug` with hyphens. `readme` and model `file` paths are relative to the repository root.
4. Supported previews are STL, STEP/STP, and DXF. Gerber preview is not implemented yet. Model files load when the project page opens or when their tab is selected.
5. README images and links can use paths relative to that README, for example `![Front](./photo/front.jpg)`.

The project list and its model tabs are generated from the `projects` array. Do not add a separate HTML page for each project.

## Add a reference device

1. Create one folder per device under `Reference Models/`, with a `README.md` and its STL or STEP file. Include dimensions, units, source, and license when known.
2. Add a record to `Reference Models/catalog.json`:

```json
{
  "slug": "orange-pi-5-rk3588-pcb",
  "title": "Orange Pi 5 RK3588 PCB",
  "subtitle": "Short card description.",
  "readme": "Reference Models/Orange Pi 5 rk3588/README.md",
  "models": [
    { "label": "PCB · STEP", "file": "Reference Models/Orange Pi 5 rk3588/OPi5_pcb.stp" }
  ]
}
```

Paths in the catalog are relative to the repository root. A device with multiple files gets one `models` entry per file; each becomes a tab.

## Preview locally

From the repository root, run:

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000/site/`. Stop the server with `Ctrl+C`.

## Publish

Commit and push to `main`. The `Deploy GitHub Pages` workflow assembles the static site and its referenced project assets and deploys them automatically. The first deployment needs the repository’s Pages source set to **GitHub Actions** under **Settings → Pages → Build and deployment → Source**.
