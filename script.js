const STORAGE_KEY = "agenda";
let contactos = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
let editingId = null;

const form = document.getElementById("contactForm");
const nombreInput = document.getElementById("nombre");
const direccionInput = document.getElementById("direccion");
const telefonoInput = document.getElementById("telefono");
const correoInput = document.getElementById("correo");
const urlFotoInput = document.getElementById("urlFoto");
const submitButton = document.getElementById("submitButton");

const filterNameInput = document.getElementById("filterName");
const filterDireccionInput = document.getElementById("filterDireccion");
const filterTelefonoInput = document.getElementById("filterTelefono");
const filterCorreoInput = document.getElementById("filterCorreo");
const searchAnyInput = document.getElementById("searchAny");
const sortOrderSelect = document.getElementById("sortOrder");

const contactsContainer = document.getElementById("contactsContainer");
const contactCount = document.getElementById("contactCount");
const mensaje = document.getElementById("mensaje");

const clearAgendaButton = document.getElementById("clearAgenda");
const exportJsonButton = document.getElementById("exportJson");

function saveAgenda() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(contactos));
}

function showMessage(text, type = "success") {
  mensaje.textContent = text;
  mensaje.className = `mensaje ${type}`;
  setTimeout(() => {
    mensaje.textContent = "";
    mensaje.className = "mensaje";
  }, 2800);
}

function normalizeText(str) {
  return (str || "").toString().trim().toLowerCase();
}

function renderContacts() {
  let filtered = [...contactos];

  const filterName = normalizeText(filterNameInput.value);
  const filterDireccion = normalizeText(filterDireccionInput.value);
  const filterTelefono = normalizeText(filterTelefonoInput.value);
  const filterCorreo = normalizeText(filterCorreoInput.value);
  const searchAny = normalizeText(searchAnyInput.value);

  if (filterName) {
    filtered = filtered.filter(c => normalizeText(c.nombre).includes(filterName));
  }

  if (filterDireccion) {
    filtered = filtered.filter(c => normalizeText(c.direccion).includes(filterDireccion));
  }

  if (filterTelefono) {
    filtered = filtered.filter(c => normalizeText(c.telefono).includes(filterTelefono));
  }

  if (filterCorreo) {
    filtered = filtered.filter(c => normalizeText(c.correo).includes(filterCorreo));
  }

  if (searchAny) {
    filtered = filtered.filter(c => {
      const haystack = `${c.nombre} ${c.direccion} ${c.telefono} ${c.correo}`;
      return normalizeText(haystack).includes(searchAny);
    });
  }

  if (sortOrderSelect.value === "asc") {
    filtered.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' }));
  } else if (sortOrderSelect.value === "desc") {
    filtered.sort((a, b) => b.nombre.localeCompare(a.nombre, 'es', { sensitivity: 'base' }));
  }

  contactsContainer.innerHTML = "";

  if (!filtered.length) {
    contactsContainer.innerHTML = "<p>No hay contactos con ese criterio.</p>";
  }

  filtered.forEach(contacto => {
    const card = document.createElement("article");
    card.className = "contact-card";

    const imageUrl = contacto.urlFoto && contacto.urlFoto.trim() ? contacto.urlFoto.trim() : "https://via.placeholder.com/400x240?text=Sin+Foto";

    card.innerHTML = `
      <div class="contact-header">
        <img src="${imageUrl}" alt="Foto de ${contacto.nombre}" onerror="this.src='https://via.placeholder.com/400x240?text=Sin+Imagen'" />
      </div>
      <div class="contact-body">
        <p><strong>Nombre:</strong> ${contacto.nombre}</p>
        <p><strong>Dirección:</strong> ${contacto.direccion}</p>
        <p><strong>Teléfono:</strong> ${contacto.telefono}</p>
        <p><strong>Correo:</strong> ${contacto.correo}</p>
        <div class="contact-actions">
          <button type="button" class="edit" data-id="${contacto.id}">Editar</button>
          <button type="button" class="delete" data-id="${contacto.id}">Eliminar</button>
        </div>
      </div>
    `;

    contactsContainer.appendChild(card);
  });

  contactCount.textContent = contactos.length;
}

function resetForm() {
  form.reset();
  editingId = null;
  submitButton.textContent = "Agregar contacto";
}

function validateData({ nombre, direccion, telefono, correo }) {
  if (!nombre.trim() || !direccion.trim() || !telefono.trim() || !correo.trim()) {
    showMessage("Todos los campos son obligatorios (excepto URL de foto).", "error");
    return false;
  }

  if (!/^[0-9]+$/.test(telefono.trim())) {
    showMessage("El teléfono debe contener solo números.", "error");
    return false;
  }

  const emailRegExp = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegExp.test(correo.trim())) {
    showMessage("Ingrese un correo válido.", "error");
    return false;
  }

  return true;
}

function checkDuplicated(telefono, correo, id = null) {
  const telefonoExiste = contactos.some(c => c.telefono === telefono && c.id !== id);
  const correoExiste = contactos.some(c => c.correo.toLowerCase() === correo.toLowerCase() && c.id !== id);

  if (telefonoExiste || correoExiste) {
    let msg = "";
    if (telefonoExiste) msg += "Ya existe un contacto con ese teléfono. ";
    if (correoExiste) msg += "Ya existe un contacto con ese correo.";
    showMessage(msg.trim(), "error");
    return true;
  }
  return false;
}

form.addEventListener("submit", e => {
  e.preventDefault();

  const nuevoContacto = {
    id: editingId || Date.now().toString(),
    nombre: nombreInput.value.trim(),
    direccion: direccionInput.value.trim(),
    telefono: telefonoInput.value.trim(),
    correo: correoInput.value.trim(),
    urlFoto: urlFotoInput.value.trim(),
  };

  if (!validateData(nuevoContacto)) return;

  if (checkDuplicated(nuevoContacto.telefono, nuevoContacto.correo, editingId)) return;

  if (editingId) {
    contactos = contactos.map(c => (c.id === editingId ? nuevoContacto : c));
    showMessage("Contacto actualizado correctamente.", "success");
  } else {
    contactos.push(nuevoContacto);
    showMessage("Contacto agregado correctamente.", "success");
  }

  saveAgenda();
  renderContacts();
  resetForm();
});

form.addEventListener("reset", () => {
  setTimeout(resetForm, 0);
});

contactsContainer.addEventListener("click", e => {
  const target = e.target;
  if (target.matches(".contact-actions .edit")) {
    const id = target.dataset.id;
    const contacto = contactos.find(c => c.id === id);
    if (!contacto) return;

    nombreInput.value = contacto.nombre;
    direccionInput.value = contacto.direccion;
    telefonoInput.value = contacto.telefono;
    correoInput.value = contacto.correo;
    urlFotoInput.value = contacto.urlFoto;

    editingId = id;
    submitButton.textContent = "Guardar cambios";
    showMessage("Editando contacto. Cambia los datos y presiona Guardar.", "success");

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (target.matches(".contact-actions .delete")) {
    const id = target.dataset.id;
    const contacto = contactos.find(c => c.id === id);
    if (!contacto) return;

    if (confirm(`¿Eliminar contacto ${contacto.nombre}?`)) {
      contactos = contactos.filter(c => c.id !== id);
      saveAgenda();
      renderContacts();
      showMessage("Contacto eliminado.", "success");
      if (editingId === id) resetForm();
    }
  }
});

filterNameInput.addEventListener("input", renderContacts);
filterDireccionInput.addEventListener("input", renderContacts);
filterTelefonoInput.addEventListener("input", renderContacts);
filterCorreoInput.addEventListener("input", renderContacts);
searchAnyInput.addEventListener("input", renderContacts);
sortOrderSelect.addEventListener("change", renderContacts);

clearAgendaButton.addEventListener("click", () => {
  if (confirm("¿Seguro que deseas eliminar todos los contactos?")) {
    contactos = [];
    saveAgenda();
    renderContacts();
    showMessage("Agenda eliminada exitosamente.", "success");
    resetForm();
  }
});

exportJsonButton.addEventListener("click", () => {
  if (!contactos.length) {
    showMessage("No hay contactos para exportar.", "error");
    return;
  }

  const datoStr = JSON.stringify(contactos, null, 2);
  const blob = new Blob([datoStr], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "agenda_contactos.json";
  link.click();

  setTimeout(() => URL.revokeObjectURL(url), 1500);
  showMessage("Exportado con éxito como JSON.", "success");
});

renderContacts();
