// Navegación por hash + refresco de la vista actual
export function go(hash) {
  if (location.hash === hash) {
    window.dispatchEvent(new Event('war:refresh'));
  } else {
    location.hash = hash;
  }
}

export function refresh() {
  window.dispatchEvent(new Event('war:refresh'));
}
