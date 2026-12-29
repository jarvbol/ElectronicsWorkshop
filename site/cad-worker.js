const STEP_IMPORTER = "https://cdn.jsdelivr.net/npm/@sunbox/occt-import-js@0.0.29/dist/occt-import-js.js";
const DXF_IMPORTER = "https://esm.sh/dxf-parser@1.1.2";

self.addEventListener("message", async ({ data }) => {
  try {
    if (data.format === "dxf") {
      const { DxfParser } = await import(DXF_IMPORTER);
      const document = new DxfParser().parseSync(new TextDecoder().decode(data.buffer));
      self.postMessage({ ok: true, entities: document.entities || [] });
      return;
    }

    if (data.format !== "step") throw new Error(`Unsupported CAD format: ${data.format}`);
    const importerModule = await import(STEP_IMPORTER);
    const importer = await importerModule.default();
    const result = await importer.ReadStepFile(new Uint8Array(data.buffer), {
      linearUnit: "millimeter",
      linearDeflectionType: "bounding_box_ratio",
      linearDeflection: 0.001,
      angularDeflection: 0.5,
    });
    if (!result?.success || !result.meshes?.length) throw new Error("STEP file did not contain renderable geometry");

    const vertexCount = result.meshes.reduce((count, mesh) => count + (mesh.attributes?.position?.array?.length || 0) / 3, 0);
    const indexCount = result.meshes.reduce((count, mesh) => count + (mesh.index?.array?.length || (mesh.attributes?.position?.array?.length || 0) / 3), 0);
    const positions = new Float32Array(vertexCount * 3);
    const normals = new Float32Array(vertexCount * 3);
    const indices = vertexCount > 65535 ? new Uint32Array(indexCount) : new Uint16Array(indexCount);
    let positionOffset = 0, vertexOffset = 0, indexOffset = 0;
    for (const mesh of result.meshes) {
      const vertices = mesh.attributes?.position?.array || [];
      const meshIndices = mesh.index?.array || [];
      positions.set(vertices, positionOffset);
      if (mesh.attributes?.normal?.array) normals.set(mesh.attributes.normal.array, positionOffset);
      positionOffset += vertices.length;
      if (meshIndices.length) {
        for (const index of meshIndices) indices[indexOffset++] = index + vertexOffset;
      } else {
        for (let i = 0; i < vertices.length / 3; i++) indices[indexOffset++] = vertexOffset + i;
      }
      vertexOffset += vertices.length / 3;
    }
    self.postMessage({ ok: true, positions, normals, indices }, [positions.buffer, normals.buffer, indices.buffer]);
  } catch (error) {
    self.postMessage({ ok: false, error: error?.message || "CAD parser failed" });
  }
});
