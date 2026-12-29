const projects = [
  {
    slug: "mini-soldering-station",
    title: "Mini Soldering Station",
    subtitle: "A compact Hanlei T12 build with a custom acrylic enclosure.",
    readme: "Mini Soldering Station/README.md",
    models: [
      { label: "Enclosure drawing", file: "Mini Soldering Station/files/Soldering_station.dxf" },
    ],
  },
  {
    slug: "laboratory-power-supply",
    title: "Laboratory Power Supply",
    subtitle: "Adjustable 3–19.8 V bench supply with a 3D-printed enclosure.",
    readme: "Laboratory power supply 3-19.8V/README.md",
    models: [
      { label: "Enclosure", file: "Laboratory power supply 3-19.8V/files/box_lps.stl" },
      { label: "Cover", file: "Laboratory power supply 3-19.8V/files/cover_lps.stl" },
    ],
  },
];

let referenceModels = [];
fetch(repoUrl("Reference Models/catalog.json"))
  .then((response) => { if (!response.ok) throw new Error("Reference model catalog unavailable"); return response.json(); })
  .then((catalog) => { referenceModels = catalog; renderRoute(); })
  .catch(() => { referenceModels = []; });
const app = document.querySelector("#app");
let activeViewer = null;
let homeScrollY = 0;
let lastRouteWasDetail = false;
let pendingHomeSection = null;

function pathFor(section, slug) { return `#/${section}/${slug}`; }
function setNav(section) {
  document.querySelectorAll("[data-nav]").forEach((link) => {
    const active = link.dataset.nav === section;
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}
function card(item, section) {
  const modelCount = item.models.length;
  return `<a class="card" href="${pathFor(section, item.slug)}">
    <div class="card-top"><span class="tag">${section === "projects" ? "Project" : "Reference model"}</span><span class="arrow" aria-hidden="true">↗</span></div>
    <h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.subtitle || "Device model and engineering notes.")}</p>
    <div class="card-foot"><span>${modelCount ? `${modelCount} ${modelCount === 1 ? "file" : "files"}` : "Project notes"}</span><span class="dot"></span><span>Open entry</span></div>
  </a>`;
}
function homePage() {
  setNav("");
  app.innerHTML = `<section class="page">
    <div class="hero"><div><div class="eyebrow">Personal engineering archive</div><h1>Making useful things,<br>one detail at a time.</h1><p class="lede">A collection of electronic devices, experiments and reference models from my workshop. From first idea to finished enclosure.</p></div><div class="hero-art" aria-hidden="true"><div class="orb"><span class="orb-dot"></span></div></div></div>
    <section id="projects"><div class="section-heading"><h2>My projects</h2><p>Designed, assembled and tested in the workshop</p></div>
    <div class="card-grid">${projects.map((item) => card(item, "projects")).join("")}</div></section>
    <section id="reference-models"><div class="section-heading" style="margin-top:62px"><h2>Reference models</h2><p>Useful device geometry for fit and enclosure work</p></div>
    ${referenceModels.length ? `<div class="card-grid">${referenceModels.map((item) => card(item, "reference-models")).join("")}</div>` : `<div class="empty"><div class="empty-icon" aria-hidden="true">⌁</div><h2>Device library is ready to grow</h2><p>Add a device folder under <strong>Reference Models/</strong> with its model file and README, then register it in <strong>catalog.json</strong>.</p></div>`}
    </section></section>`;
}
function detailPage(section, item) {
  setNav(section);
  window.scrollTo({ top: 0, behavior: "auto" });
  const modelTabs = item.models.map((model, i) => `<button class="viewer-tab" type="button" role="tab" aria-selected="${i === 0}" data-model-index="${i}">${escapeHtml(model.label)}</button>`).join("");
  app.innerHTML = `<section class="page"><a class="back-link" href="#/">← Back to overview</a>
    <header class="detail-head"><h1>${escapeHtml(item.title)}</h1><p class="lede">${escapeHtml(item.subtitle || "Reference geometry and device notes.")}</p></header>
    <div class="detail-layout">
      <section class="panel" aria-label="Model viewer"><div class="panel-header"><span class="panel-title">Models and drawings</span><span class="panel-meta">Loads on open · one file at a time</span></div>
        ${item.models.length ? `<div class="viewer-tabs" role="tablist" aria-label="Choose a model">${modelTabs}</div><div class="viewer-stage" id="viewer-stage" role="tabpanel" aria-label="Interactive model viewer"><div class="viewer-placeholder"><strong>${escapeHtml(item.models[0].label)}</strong><span>Loading model…</span></div></div><div class="viewer-controls"><span id="viewer-hint">${item.models[0].file.toLowerCase().endsWith(".dxf") ? "Drag to pan · Scroll to zoom" : "Drag to rotate · Scroll to zoom"}</span><span>Model units: <kbd>mm</kbd></span></div>` : `<div class="empty" style="border:0;border-radius:0"><div class="empty-icon" aria-hidden="true">◫</div><h2>No model files in this project</h2><p>Photos and project documentation are available in the notes panel.</p></div>`}
      </section>
      <section class="panel"><div class="panel-header"><span class="panel-title">Project notes</span><span class="panel-meta">README.md</span></div><article class="readme" id="readme" aria-live="polite"><p>Loading project notes…</p></article></section>
    </div>
  </section>`;
  loadReadme(item);
  if (item.models.length) {
    const tabs = [...app.querySelectorAll("[data-model-index]")];
    tabs.forEach((tab) => tab.addEventListener("click", () => {
      tabs.forEach((other) => other.setAttribute("aria-selected", String(other === tab)));
      const selectedModel = item.models[Number(tab.dataset.modelIndex)];
      document.querySelector("#viewer-hint").textContent = selectedModel.file.toLowerCase().endsWith(".dxf") ? "Drag to pan · Scroll to zoom" : "Drag to rotate · Scroll to zoom";
      activeViewer?.show(Number(tab.dataset.modelIndex));
    }));
    activeViewer = new ModelViewer(document.querySelector("#viewer-stage"), item.models);
    activeViewer.show(0);
  }
}
async function loadReadme(item) {
  const target = document.querySelector("#readme");
  try {
    const response = await fetch(repoUrl(item.readme));
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    target.innerHTML = markdownToHtml(await response.text(), item.readme);
  } catch (error) {
    target.innerHTML = `<p class="error">Could not load the README. ${escapeHtml(error.message)}</p>`;
  }
}
function markdownToHtml(source, sourcePath) {
  const base = sourcePath.slice(0, sourcePath.lastIndexOf("/") + 1);
  const lines = source.replace(/\r/g, "").split("\n");
  const out = [];
  let list = null, table = false, code = false;
  const closeList = () => { if (list) { out.push(`</${list}>`); list = null; } };
  const inline = (text) => {
    let value = escapeHtml(text);
    value = value.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, alt, url) => `<img alt="${alt}" src="${resolveAsset(base, url)}">`);
    value = value.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => `<a href="${resolveAsset(base, url)}"${/^https?:/.test(url) ? ' target="_blank" rel="noreferrer"' : ""}>${label}</a>`);
    value = value.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/\*([^*]+)\*/g, "<em>$1</em>").replace(/`([^`]+)`/g, "<code>$1</code>");
    return value;
  };
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i], line = raw.trim();
    if (line.startsWith("````") || line.startsWith("```")) { closeList(); out.push(code ? "</code></pre>" : "<pre><code>"); code = !code; continue; }
    if (code) { out.push(`${escapeHtml(raw)}\n`); continue; }
    if (/^\s*\|/.test(raw) && lines[i + 1]?.includes("---")) { closeList(); table = true; out.push("<table><thead><tr>" + cells(raw).map((c) => `<th>${inline(c)}</th>`).join("") + "</tr></thead><tbody>"); i++; continue; }
    if (table && /^\s*\|/.test(raw)) { out.push("<tr>" + cells(raw).map((c) => `<td>${inline(c)}</td>`).join("") + "</tr>"); continue; }
    if (table) { out.push("</tbody></table>"); table = false; }
    if (!line || line === "---") { closeList(); continue; }
    const heading = line.match(/^(#{1,6})\s+(.+)/);
    if (heading) { closeList(); const level = heading[1].length; out.push(`<h${level}>${inline(heading[2])}</h${level}>`); continue; }
    if (/^>\s?/.test(line)) { closeList(); out.push(`<blockquote>${inline(line.replace(/^>\s?/, ""))}</blockquote>`); continue; }
    const bullet = line.match(/^[-*+]\s+(.+)/), numbered = line.match(/^\d+\.\s+(.+)/);
    if (bullet || numbered) { const kind = bullet ? "ul" : "ol"; if (list !== kind) { closeList(); list = kind; out.push(`<${list}>`); } out.push(`<li>${inline((bullet || numbered)[1])}</li>`); continue; }
    closeList(); out.push(`<p>${inline(line)}</p>`);
  }
  closeList(); if (table) out.push("</tbody></table>"); if (code) out.push("</code></pre>"); return out.join("\n");
}
function cells(line) { return line.trim().replace(/^\||\|$/g, "").split("|").map((cell) => cell.trim()); }
function resolveAsset(base, url) { if (/^(https?:|data:|#)/i.test(url)) return url; return repoUrl(base + url.replace(/^\.\//, "")); }
function repoUrl(path) {
  const projectRootPrefix = location.pathname.includes("/site/") ? "../" : "./";
  return encodeURI(`${projectRootPrefix}${path}`);
}
function escapeHtml(value) { return String(value).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]); }

class ModelViewer {
  constructor(stage, models) {
    this.stage = stage;
    this.models = models;
    this.cache = new Map();
    this.threePromise = null;
    this.activeMesh = null;
    this.disposed = false;
    this.drag = null;
    this.rotation = { x: -0.45, y: 0.65 };
    this.zoom = 1;
    this.loadToken = 0;
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(stage);
    stage.addEventListener("pointerdown", (event) => { this.drag = { x: event.clientX, y: event.clientY }; stage.setPointerCapture(event.pointerId); });
    stage.addEventListener("pointermove", (event) => {
      if (!this.drag) return;
      const deltaX = event.clientX - this.drag.x, deltaY = event.clientY - this.drag.y;
      if (this.activeIsDxf && this.dxfSvg) {
        this.dxfView.x -= deltaX * this.dxfView.width / Math.max(stage.clientWidth, 1);
        this.dxfView.y -= deltaY * this.dxfView.height / Math.max(stage.clientHeight, 1);
        this.updateDxfView();
      } else {
        this.rotation.y += deltaX * 0.009;
        this.rotation.x += deltaY * 0.009;
      }
      this.drag = { x: event.clientX, y: event.clientY };
    });
    stage.addEventListener("pointerup", () => { this.drag = null; });
    stage.addEventListener("wheel", (event) => {
      event.preventDefault();
      this.zoom = Math.max(.25, Math.min(8, this.zoom * (event.deltaY > 0 ? .9 : 1.1)));
      if (this.activeIsDxf && this.dxfSvg) {
        const oldWidth = this.dxfView.width, oldHeight = this.dxfView.height;
        this.dxfView.width /= event.deltaY > 0 ? .9 : 1.1;
        this.dxfView.height /= event.deltaY > 0 ? .9 : 1.1;
        this.dxfView.x += (oldWidth - this.dxfView.width) / 2;
        this.dxfView.y += (oldHeight - this.dxfView.height) / 2;
        this.updateDxfView();
      }
      else if (this.camera) this.camera.position.z = this.baseDistance / this.zoom;
    }, { passive: false });
  }
  async show(index) {
    this.abortController?.abort();
    this.worker?.terminate();
    this.worker = null;
    const abortController = new AbortController();
    this.abortController = abortController;
    const token = ++this.loadToken;
    const model = this.models[index];
    if (!model) return;
    this.stage.innerHTML = `<div class="loading">Loading ${escapeHtml(model.label)}…</div>`;
    try {
      const extension = model.file.split(".").pop().toLowerCase();
      if (!this.threePromise) this.threePromise = import("three");
      const THREE = await this.threePromise;
      if (this.disposed || token !== this.loadToken) return;
      if (!this.renderer) this.initRenderer(THREE);
      let geometry = this.cache.get(index);
      if (!geometry) {
        const response = await fetch(repoUrl(model.file), { signal: abortController.signal });
        if (!response.ok) throw new Error(`Could not load model (${response.status})`);
        const buffer = await response.arrayBuffer();
        if (extension === "stl") {
          const { STLLoader } = await import("three/addons/loaders/STLLoader.js");
          geometry = new STLLoader().parse(buffer);
        } else if (extension === "stp" || extension === "step") {
          const result = await this.parseInWorker("step", buffer, abortController.signal);
          if (!result?.positions?.length) throw new Error("STEP file did not contain renderable geometry");
          geometry = makeTransferredGeometry(THREE, result);
        } else if (extension === "dxf") {
          const result = await this.parseInWorker("dxf", buffer, abortController.signal);
          geometry = makeDxfGeometry(THREE, result.entities || []);
          if (!geometry.attributes.position?.count) throw new Error("DXF file contains no supported 2D entities");
        } else {
          throw new Error(`Preview for .${extension} files is not available yet`);
        }
        if (extension === "stl") geometry.computeVertexNormals();
        geometry.computeBoundingBox();
        geometry.center();
        if (this.disposed) { geometry.dispose(); return; }
        this.cache.set(index, geometry);
      }
      if (this.disposed || token !== this.loadToken) return;
      const isDxf = extension === "dxf";
      if (isDxf) {
        this.zoom = 1;
        this.activeIsDxf = true;
        if (this.frame) cancelAnimationFrame(this.frame);
        this.frame = null;
        if (this.activeMesh) { this.scene.remove(this.activeMesh); this.activeMesh.material.dispose(); this.activeMesh = null; }
        this.showDxf(geometry);
        return;
      }
      this.activeIsDxf = false;
      this.dxfSvg = null;
      this.startRenderLoop();
      if (this.activeMesh) { this.scene.remove(this.activeMesh); this.activeMesh.material.dispose(); }
      this.rotation = { x: -0.45, y: 0.65 };
      this.zoom = 1;
      const material = new THREE.MeshStandardMaterial({ color: 0x9b7bc7, metalness: .18, roughness: .42, side: THREE.DoubleSide });
      this.activeMesh = new THREE.Mesh(geometry, material);
      this.scene.add(this.activeMesh);
      this.fitCamera(THREE, geometry, isDxf);
      this.stage.replaceChildren(this.renderer.domElement);
      this.resize();
    } catch (error) {
      if (!this.disposed && token === this.loadToken) this.stage.innerHTML = `<div class="viewer-placeholder"><strong class="error">Model unavailable</strong><span>${escapeHtml(error.message)}. Check the file path and format.</span></div>`;
    }
  }
  showDxf(geometry) {
    const positions = geometry.attributes.position.array;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    const path = [];
    for (let i = 0; i + 5 < positions.length; i += 6) {
      const x1 = positions[i], y1 = -positions[i + 1], x2 = positions[i + 3], y2 = -positions[i + 4];
      minX = Math.min(minX, x1, x2); maxX = Math.max(maxX, x1, x2);
      minY = Math.min(minY, y1, y2); maxY = Math.max(maxY, y1, y2);
      path.push(`M${x1} ${y1}L${x2} ${y2}`);
    }
    if (!Number.isFinite(minX)) throw new Error("DXF file contains no visible linework");
    const pad = Math.max(maxX - minX, maxY - minY, 1) * 0.04;
    this.dxfView = { x: minX - pad, y: minY - pad, width: maxX - minX + pad * 2, height: maxY - minY + pad * 2 };
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "dxf-drawing");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "Complete 2D DXF drawing. Drag to pan and scroll to zoom.");
    const drawing = document.createElementNS("http://www.w3.org/2000/svg", "path");
    drawing.setAttribute("d", path.join(""));
    drawing.setAttribute("fill", "none");
    drawing.setAttribute("stroke", "#b59adb");
    drawing.setAttribute("stroke-width", "1.15");
    drawing.setAttribute("vector-effect", "non-scaling-stroke");
    drawing.setAttribute("stroke-linecap", "round");
    drawing.setAttribute("stroke-linejoin", "round");
    svg.append(drawing);
    this.dxfSvg = svg;
    this.stage.replaceChildren(svg);
    this.updateDxfView();
  }
  updateDxfView() {
    if (this.dxfSvg && this.dxfView) this.dxfSvg.setAttribute("viewBox", `${this.dxfView.x} ${this.dxfView.y} ${this.dxfView.width} ${this.dxfView.height}`);
  }
  parseInWorker(format, buffer, signal) {
    return new Promise((resolve, reject) => {
      const worker = new Worker(new URL("./cad-worker.js", import.meta.url), { type: "module" });
      this.worker = worker;
      const finish = (callback, value) => {
        signal.removeEventListener("abort", onAbort);
        worker.terminate();
        if (this.worker === worker) this.worker = null;
        callback(value);
      };
      const onAbort = () => finish(reject, new DOMException("Model loading cancelled", "AbortError"));
      signal.addEventListener("abort", onAbort, { once: true });
      worker.onmessage = ({ data }) => {
        if (data.ok) finish(resolve, data);
        else finish(reject, new Error(data.error || "CAD parser failed"));
      };
      worker.onerror = (event) => finish(reject, new Error(event.message || "CAD worker failed"));
      worker.postMessage({ format, buffer }, [buffer]);
    });
  }
  initRenderer(THREE) {
    this.THREE = THREE;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(38, 1, .01, 100000);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.scene.add(new THREE.HemisphereLight(0xded5ee, 0x342c3d, 2.1));
    const key = new THREE.DirectionalLight(0xffffff, 3); key.position.set(4, 7, 6); this.scene.add(key);
    const fill = new THREE.DirectionalLight(0x9b7bc7, 1.2); fill.position.set(-5, -2, -4); this.scene.add(fill);
    this.stage.replaceChildren(this.renderer.domElement);
    this.renderer.domElement.setAttribute("aria-label", "Interactive 3D model. Drag to rotate and scroll to zoom.");
    this.startRenderLoop();
  }
  startRenderLoop() {
    if (!this.renderer || this.disposed || this.activeIsDxf || this.frame) return;
    const render = () => {
      if (this.disposed || this.activeIsDxf) { this.frame = null; return; }
      if (this.activeMesh) this.activeMesh.rotation.set(this.rotation.x, this.rotation.y, 0);
      this.renderer.render(this.scene, this.camera);
      this.frame = requestAnimationFrame(render);
    };
    render();
  }
  resize() {
    if (!this.renderer || this.disposed) return;
    const width = this.stage.clientWidth, height = this.stage.clientHeight;
    if (!width || !height) return;
    this.renderer.setSize(width, height, false);
    if (this.activeMesh) this.fitCamera(this.THREE, this.activeMesh.geometry, this.activeIsDxf);
    else { this.camera.aspect = width / height; this.camera.updateProjectionMatrix(); }
  }
  fitCamera(THREE, geometry, isDxf) {
    const bounds = geometry.boundingBox.getSize(new THREE.Vector3());
    const width = Math.max(this.stage.clientWidth, 1), height = Math.max(this.stage.clientHeight, 1);
    const aspect = Math.max(width / height, 0.1);
    if (isDxf) {
      const viewHeight = Math.max(bounds.y, bounds.x / aspect, 1) * 1.16;
      const camera = new THREE.OrthographicCamera(-viewHeight * aspect / 2, viewHeight * aspect / 2, viewHeight / 2, -viewHeight / 2, 0.1, 10000);
      camera.position.set(0, 0, 100);
      camera.zoom = this.zoom;
      this.camera = camera;
      camera.updateProjectionMatrix();
      return;
    }
    let camera = this.camera;
    if (!camera?.isPerspectiveCamera) camera = new THREE.PerspectiveCamera(38, aspect, 0.01, 100000);
    camera.aspect = aspect;
    const halfFov = THREE.MathUtils.degToRad(camera.fov / 2);
    this.baseDistance = Math.max((bounds.length() * 0.65) / Math.sin(halfFov), 20);
    camera.position.set(0, 0, this.baseDistance / this.zoom);
    this.camera = camera;
    camera.updateProjectionMatrix();
  }
  dispose() {
    this.disposed = true;
    this.loadToken++;
    this.abortController?.abort();
    this.worker?.terminate();
    this.worker = null;
    this.resizeObserver.disconnect();
    if (this.frame) cancelAnimationFrame(this.frame);
    for (const geometry of this.cache.values()) geometry.dispose();
    this.cache.clear();
    this.dxfSvg = null;
    if (this.activeMesh) { this.activeMesh.material.dispose(); this.scene.remove(this.activeMesh); }
    this.renderer?.dispose();
    this.renderer?.domElement.remove();
  }
}

function makeTransferredGeometry(THREE, result) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(result.positions, 3));
  geometry.setAttribute("normal", new THREE.BufferAttribute(result.normals, 3));
  geometry.setIndex(new THREE.BufferAttribute(result.indices, 1));
  if (!result.normals.some((value) => value !== 0)) geometry.computeVertexNormals();
  return geometry;
}

function makeDxfGeometry(THREE, entities) {
  const points = [];
  const addLine = (a, b) => points.push(a.x || 0, a.y || 0, a.z || 0, b.x || 0, b.y || 0, b.z || 0);
  const addPolylineSegment = (a, b) => {
    const bulge = a.bulge || 0;
    if (Math.abs(bulge) < 1e-8) { addLine(a, b); return; }
    const dx = b.x - a.x, dy = b.y - a.y;
    const chord = Math.hypot(dx, dy), sweep = 4 * Math.atan(bulge);
    if (!chord) return;
    const centerOffset = chord * (1 - bulge * bulge) / (4 * bulge);
    const center = { x: (a.x + b.x) / 2 - dy / chord * centerOffset, y: (a.y + b.y) / 2 + dx / chord * centerOffset };
    const radius = Math.hypot(a.x - center.x, a.y - center.y);
    const start = Math.atan2(a.y - center.y, a.x - center.x);
    const count = Math.max(4, Math.ceil(Math.abs(sweep) * 24));
    let previous = a;
    for (let i = 1; i <= count; i++) {
      const angle = start + sweep * i / count;
      const next = i === count ? b : { x: center.x + Math.cos(angle) * radius, y: center.y + Math.sin(angle) * radius, z: a.z || 0 };
      addLine(previous, next);
      previous = next;
    }
  };
  const addPolyline = (vertices, closed = false) => {
    for (let i = 1; i < vertices.length; i++) addPolylineSegment(vertices[i - 1], vertices[i]);
    if (closed && vertices.length > 2) addPolylineSegment(vertices.at(-1), vertices[0]);
  };
  for (const entity of entities) {
    const type = String(entity.type || "").toUpperCase();
    if (type === "LINE") {
      if (entity.start && entity.end) addLine(entity.start, entity.end);
      else if (entity.vertices?.length >= 2) addLine(entity.vertices[0], entity.vertices[1]);
    }
    else if (type === "CIRCLE" && entity.center && entity.radius) {
      const vertices = Array.from({ length: 97 }, (_, i) => ({ x: entity.center.x + Math.cos(i * Math.PI * 2 / 96) * entity.radius, y: entity.center.y + Math.sin(i * Math.PI * 2 / 96) * entity.radius, z: entity.center.z || 0 }));
      addPolyline(vertices, true);
    } else if (type === "ARC" && entity.center && entity.radius) {
      let start = entity.startAngle || 0, end = entity.endAngle || 0;
      if (end < start) end += Math.PI * 2;
      const count = Math.max(8, Math.ceil((end - start) * 24));
      const vertices = Array.from({ length: count + 1 }, (_, i) => { const angle = start + (end - start) * i / count; return { x: entity.center.x + Math.cos(angle) * entity.radius, y: entity.center.y + Math.sin(angle) * entity.radius, z: entity.center.z || 0 }; });
      addPolyline(vertices);
    } else if ((type === "LWPOLYLINE" || type === "POLYLINE") && entity.vertices) addPolyline(entity.vertices, Boolean(entity.shape || entity.closed));
    else if (type === "SPLINE" && entity.controlPoints) addPolyline(entity.controlPoints, Boolean(entity.closed));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  return geometry;
}

function renderRoute() {
  activeViewer?.dispose();
  activeViewer = null;
  const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  if (!parts.length) {
    const restorePosition = lastRouteWasDetail;
    lastRouteWasDetail = false;
    const sectionToScroll = pendingHomeSection;
    pendingHomeSection = null;
    homePage();
    if (sectionToScroll) {
      requestAnimationFrame(() => document.getElementById(sectionToScroll)?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } else if (restorePosition) requestAnimationFrame(() => window.scrollTo({ top: homeScrollY, behavior: "auto" }));
    return;
  }
  const [section, slug] = parts;
  if (section === "projects" || section === "reference-models") {
    if (!slug) return homePage();
    const items = section === "projects" ? projects : referenceModels;
    const item = items.find((entry) => entry.slug === slug);
    if (item) { homeScrollY = window.scrollY; lastRouteWasDetail = true; return detailPage(section, item); }
  }
  homePage();
}
app.addEventListener("click", (event) => {
  const cardLink = event.target.closest("a.card");
  if (cardLink) homeScrollY = window.scrollY;
});
document.querySelectorAll("[data-nav]").forEach((link) => link.addEventListener("click", (event) => {
  event.preventDefault();
  const section = link.getAttribute("href").slice(1);
  const isOnDetail = location.hash.startsWith("#/projects/") || location.hash.startsWith("#/reference-models/");
  if (isOnDetail) {
    pendingHomeSection = section;
    location.hash = "#/";
    return;
  }
  document.getElementById(section)?.scrollIntoView({ behavior: "smooth", block: "start" });
}));
window.addEventListener("hashchange", renderRoute);
renderRoute();
