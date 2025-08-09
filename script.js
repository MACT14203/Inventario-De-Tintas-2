const productos = [
  { nombre: "DR730", imagen: "https://i.imgur.com/CEzsZWx.png", info: "Ofi. 6 / Ofi. 7 / CITE" },
  { nombre: "DR630", imagen: "https://i.imgur.com/CBChW7T.png", info: "Ofi. 6 / CITE" }
];
let inventario = JSON.parse(localStorage.getItem("inventario")) || {};
let historial = JSON.parse(localStorage.getItem("historial")) || [];
let numeroWhatsApp = localStorage.getItem("numeroWhatsApp") || "";

const grid = document.getElementById("product-grid");

productos.forEach(prod => {
  if (!(prod.nombre in inventario)) inventario[prod.nombre] = 0;
  const card = document.createElement("div");
  card.className = "product-card";
  card.dataset.nombre = prod.nombre;
  card.onclick = () => abrirModalAjuste(prod.nombre);
  card.innerHTML = \`
    <img src="\${prod.imagen}" alt="\${prod.nombre}">
    <div class="inventory-count" id="count-\${prod.nombre}">\${inventario[prod.nombre]}</div>
    <div class="info-icon" onclick="mostrarInfo(event, '\${prod.info}')">i</div>
    <div class="product-name">\${prod.nombre}</div>
  \`;
  grid.appendChild(card);
});

function mostrarInfo(e, texto) {
  e.stopPropagation();
  document.getElementById("infoText").innerText = texto || "Sin información";
  document.getElementById("infoModal").classList.remove("hidden");
}
function closeInfoModal() { document.getElementById("infoModal").classList.add("hidden"); }

let productoActual = "";
let inventarioTemp = 0;
let inventarioOriginal = 0;

function abrirModalAjuste(nombre) {
  productoActual = nombre;
  inventarioOriginal = inventario[productoActual] || 0;
  inventarioTemp = inventarioOriginal;
  document.getElementById("adjustTitle").innerText = \`Ajustar: \${nombre}\`;
  document.getElementById("currentAdjust").innerText = inventarioTemp;
  document.getElementById("adjustReason").value = "";
  document.getElementById("adjustReason").classList.add("hidden");
  document.getElementById("adjustModal").classList.remove("hidden");
}
function closeAdjustModal() { document.getElementById("adjustModal").classList.add("hidden"); }

function adjustInventory(delta) {
  inventarioTemp += delta;
  if (inventarioTemp < 0) inventarioTemp = 0;
  document.getElementById("currentAdjust").innerText = inventarioTemp;
  const razonField = document.getElementById("adjustReason");
  if (inventarioTemp < inventarioOriginal) razonField.classList.remove("hidden");
  else razonField.classList.add("hidden");
}

function confirmAdjustment() {
  const razon = document.getElementById("adjustReason").value.trim();
  const cantidadAntes = inventarioOriginal;
  const cantidadNueva = inventarioTemp;
  if (cantidadNueva === cantidadAntes) { alert("Sin cambios."); return; }
  if (cantidadNueva < cantidadAntes && razon === "") { alert("Indica dónde se usó."); return; }
  const tipo = cantidadNueva > cantidadAntes ? "sumar" : "restar";
  const cantidad = Math.abs(cantidadNueva - cantidadAntes);
  const fecha = new Date().toLocaleString();
  inventario[productoActual] = cantidadNueva;
  historial.push({ producto: productoActual, tipo, cantidad, razon, fecha });
  guardarDatos();
  actualizarInventarioVisual(productoActual);
  closeAdjustModal();
}
function actualizarInventarioVisual(nombre) {
  const el = document.getElementById(\`count-\${nombre}\`);
  if (el) el.innerText = inventario[nombre];
}
function guardarDatos() {
  localStorage.setItem("inventario", JSON.stringify(inventario));
  localStorage.setItem("historial", JSON.stringify(historial));
  renderHistorial();
}
function savePhoneNumber() {
  const number = document.getElementById("phoneNumber").value.trim();
  if (!number) return alert("Número no válido");
  localStorage.setItem("numeroWhatsApp", number);
  numeroWhatsApp = number;
}
document.getElementById("phoneNumber").value = numeroWhatsApp;

function downloadResumen() {
  let resumen = generarResumen();
  const blob = new Blob([resumen], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "resumen_inventario.txt";
  a.click();
}
function generarResumen() {
  let resumen = "=== INVENTARIO ACTUAL ===\n";
  for (let p of productos) resumen += \`\${p.nombre}: \${inventario[p.nombre]}\n\`;
  resumen += "\n=== ANOTACIONES ===\n";
  resumen += document.getElementById("notes").value + "\n";
  resumen += "\n=== HISTORIAL ===\n";
  historial.slice().reverse().forEach(h => {
    resumen += \`[\${h.fecha}] \${h.tipo.toUpperCase()} - \${h.producto} (\${h.cantidad})\`;
    if (h.razon) resumen += \` => \${h.razon}\`;
    resumen += "\n";
  });
  return resumen;
}
function sendWhatsApp() {
  if (!numeroWhatsApp) return alert("Guarda un número de WhatsApp primero.");
  const mensaje = encodeURIComponent(generarResumen());
  const url = \`https://wa.me/\${numeroWhatsApp}?text=\${mensaje}\`;
  window.open(url, '_blank');
}

function renderHistorial() {
  const section = document.querySelector(".history-section") || document.createElement("section");
  section.className = "history-section";
  section.innerHTML = "<h2>Historial</h2><ul class='history-list'></ul>";
  document.body.appendChild(section);
  const ul = section.querySelector(".history-list");
  ul.innerHTML = "";
  historial.slice().reverse().forEach((h, index) => {
    const realIndex = historial.length - 1 - index;
    const li = document.createElement("li");
    li.innerHTML = \`
      <span>[\${h.fecha}] <strong>\${h.tipo.toUpperCase()}</strong> - \${h.producto} (\${h.cantidad})<br>\${h.razon || ""}</span>
      <button onclick="borrarEntrada(\${realIndex})">❌</button>
    \`;
    ul.appendChild(li);
  });
}
function borrarEntrada(index) {
  if (!confirm("¿Eliminar esta entrada?")) return;
  historial.splice(index, 1);
  guardarDatos();
}

renderHistorial();