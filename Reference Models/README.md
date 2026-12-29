# Reference Models

This folder stores device models used as real-world references during engineering work. Add one subfolder per device and register it in `catalog.json`, for example:

```text
Reference Models/
  Orange Pi 5/
    README.md
    orange-pi-5.stl
```

Include a short description, dimensions, units, and source or license information in each device README. Add a catalog entry with its `slug`, `title`, `subtitle`, `readme`, and `models` (each model has a `label` and `file`). Paths are relative to the repository root. STL and STEP files are supported by the viewer; DXF is supported for 2D drawings. Gerber preview is planned for a later pass.
