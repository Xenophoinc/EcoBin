const components = [
  {
    id: "shell",
    name: "Reinforced shell",
    material: "Multi-ply recycled cardboard",
    icon: "▱",
    group: "structure",
    layer: "EXTERIOR / 01",
    description: "A folded, multi-ply fibreboard body with reinforced edges. The closed-cell core resists everyday knocks while keeping the main enclosure light.",
    purpose: "Supports the lid and inner assembly while keeping the two sorting bays enclosed.",
    connections: "Aluminum support frame, formed-metal brackets, base rails",
    xray: false
  },
  {
    id: "frame",
    name: "Aluminum support frame",
    material: "Anodized aluminum",
    icon: "⌗",
    group: "structure",
    layer: "STRUCTURE / 02",
    description: "A lightweight internal skeleton transfers lid and bin loads away from the cardboard panels.",
    purpose: "Keeps the body square and gives serviceable parts a strong mounting point.",
    connections: "Reinforced shell, hinge brackets, dual recycling compartments",
    xray: true
  },
  {
    id: "compartments",
    name: "Dual recycling bays",
    material: "Washable recycled polymer",
    icon: "▤",
    group: "structure",
    layer: "SORTING / 03",
    description: "Two removable inner tubs sit side by side beneath the lift lid. Their contrasting rims make the sorting zones easy to identify.",
    purpose: "Separates paper and mixed recyclables and lifts out for emptying or cleaning.",
    connections: "Aluminum support frame, reinforced shell, lift lid",
    xray: true
  },
  {
    id: "hinges",
    name: "Metal hinge brackets",
    material: "Formed stainless steel",
    icon: "⊓",
    group: "structure",
    layer: "HARDWARE / 04",
    description: "Paired formed-metal brackets spread hinge forces across the side rails instead of concentrating them in the fibreboard.",
    purpose: "Guides the lid through its opening arc and allows the mechanism to be replaced.",
    connections: "Lid, aluminum support frame, reinforced shell, servo linkage",
    xray: true
  },
  {
    id: "lid",
    name: "Automatic lift lid",
    material: "Reinforced cardboard + metal hinge",
    icon: "⌃",
    group: "structure",
    layer: "ACCESS / 05",
    description: "A stiffened, lightweight panel pivots upward when the proximity sensor detects a nearby hand.",
    purpose: "Covers the sorting bays between uses and opens without hand contact.",
    connections: "Metal hinge brackets, servo motor, ultrasonic sensor",
    xray: false
  },
  {
    id: "ultrasonic",
    name: "Ultrasonic sensor",
    material: "Acoustic transducers + PCB",
    icon: "◎",
    group: "electronics",
    layer: "SENSING / 06",
    description: "A paired acoustic transducer sends a short pulse and listens for its echo to estimate how close a hand is.",
    purpose: "Requests a hands-free lid opening when an object enters the set detection range.",
    connections: "Arduino control board (TRIG / ECHO), 5 V supply",
    xray: true
  },
  {
    id: "servo",
    name: "Lid servo motor",
    material: "DC motor + steel geartrain",
    icon: "↻",
    group: "electronics",
    layer: "ACTUATION / 07",
    description: "A geared positional motor turns a short linkage through a controlled angle to raise and lower the lightweight lid.",
    purpose: "Converts the controller's position command into lid movement.",
    connections: "Arduino control board (PWM), lid linkage, metal hinge brackets",
    xray: true
  },
  {
    id: "arduino",
    name: "Arduino control board",
    material: "FR-4 circuit board + components",
    icon: "▦",
    group: "electronics",
    layer: "CONTROL / 08",
    description: "A small microcontroller board reads the distance sensor, applies a simple threshold and times the lid movement.",
    purpose: "Coordinates sensor input and servo output; the board can be unplugged for repair.",
    connections: "Ultrasonic sensor, servo motor, regulated 5 V supply",
    xray: true
  },
  {
    id: "wiring",
    name: "Signal & power harness",
    material: "Insulated copper wire",
    icon: "⌁",
    group: "electronics",
    layer: "CONNECTIONS / 09",
    description: "A short, colour-coded low-voltage harness routes power and control signals between the sensing and motion components.",
    purpose: "Keeps wiring organized and makes the electronic module easier to disconnect during service.",
    connections: "Arduino control board, ultrasonic sensor, servo motor, 5 V supply",
    xray: true
  }
];

const modelStage = document.querySelector("#model-stage");
const xrayToggle = document.querySelector("#xray-toggle");
const viewState = document.querySelector("#view-state");
const stageNote = document.querySelector("#stage-note");
const structureList = document.querySelector("#structure-list");
const electronicsList = document.querySelector("#electronics-list");
const detailKicker = document.querySelector("#detail-kicker");
const detailTitle = document.querySelector("#detail-title");
const detailIndex = document.querySelector("#detail-index");
const detailDescription = document.querySelector("#detail-description");
const detailPurpose = document.querySelector("#detail-purpose");
const detailConnections = document.querySelector("#detail-connections");
const detailMaterial = document.querySelector("#detail-material");
const model = document.querySelector("#ecobin-model");
let selectedId = null;

function setXray(enabled) {
  modelStage.classList.toggle("xray", enabled);
  xrayToggle.setAttribute("aria-pressed", String(enabled));
  viewState.textContent = enabled ? "X-RAY / INTERNALS" : "EXTERIOR";
  stageNote.innerHTML = enabled
    ? '<span class="note-icon">↗</span> Internal assembly revealed · select any component for details'
    : '<span class="note-icon">↗</span> Select a component on the model or in the parts list';
}

function selectComponent(id, shouldReveal = true) {
  const component = components.find((item) => item.id === id);
  if (!component) return;

  selectedId = id;
  if (shouldReveal && component.xray) setXray(true);

  document.querySelectorAll(".part-item").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.component === id));
  });
  model.querySelectorAll("[data-component]").forEach((part) => {
    part.classList.toggle("is-selected", part.dataset.component === id);
  });

  detailKicker.textContent = component.layer;
  detailTitle.textContent = component.name;
  detailIndex.textContent = String(components.indexOf(component) + 1).padStart(2, "0");
  detailDescription.textContent = component.description;
  detailPurpose.textContent = component.purpose;
  detailConnections.textContent = component.connections;
  detailMaterial.textContent = component.material;
}

function createPartButton(component, index) {
  const button = document.createElement("button");
  button.className = "part-item";
  button.type = "button";
  button.dataset.component = component.id;
  button.setAttribute("aria-pressed", "false");
  button.innerHTML = `
    <span class="item-index">${String(index + 1).padStart(2, "0")}</span>
    <span class="item-icon" aria-hidden="true">${component.icon}</span>
    <span class="item-name">${component.name}</span>
    <span class="item-material">${component.material.split(" ")[0]}</span>
    <span class="item-chevron" aria-hidden="true">›</span>
  `;
  button.addEventListener("click", () => selectComponent(component.id));
  return button;
}

components.forEach((component, index) => {
  const list = component.group === "structure" ? structureList : electronicsList;
  list.append(createPartButton(component, index));
});

xrayToggle.addEventListener("click", () => {
  setXray(xrayToggle.getAttribute("aria-pressed") !== "true");
});

model.addEventListener("click", (event) => {
  const part = event.target.closest("[data-component]");
  if (part) selectComponent(part.dataset.component);
});

model.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" && event.key !== " ") return;
  const part = event.target.closest("[data-component]");
  if (!part) return;
  event.preventDefault();
  selectComponent(part.dataset.component);
});

setXray(false);
