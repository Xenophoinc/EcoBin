# EcoBin 2.0

An interactive 3D engineering simulator for a smart recycling bin built from reinforced cardboard and reusable metal parts.

## Run locally

Open `index.html` in a browser, or serve this directory with any static web server:

```sh
python3 -m http.server 8000
```

## Explore the model

- Drag or touch-drag to rotate the 3D assembly; scroll or pinch to zoom.
- Use **X-ray** to reveal the frame, electronics, wiring, sorting gate and recycling bays.
- Select any inventory row or visible 3D component to inspect purpose, operation, connections, power, material and position.
- Open **Function tester** to simulate hand detection, lid servo motion, sorting and capacity updates.
- Open the wiring schematic and component inventory from the lower control cards.

Three.js and OrbitControls are vendored locally, so the application remains a deployable static site on GitHub Pages.
