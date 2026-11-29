/**
 * Eventos destacados fijos (no dependen del iCal) para el panel del inicio,
 * el calendario y las tarjetas OG de /calendario?evento=[id].
 */

export const POSADA_EVENT = {
  id: "posada-pandilla-2026",
  title: "Posada de La Pandilla de Jesús",
  date: "2026-12-05",
  time: "6:00 PM",
  displayDate: "5 de diciembre, 2026",
  shortDate: "5 Dic 2026 · 6:00 PM",
  location: "Salón Costa Brava, Av. Candiles 28-A, Col. San José de los Olvera, Corregidora, Qro.",
  shortLocation: "Salón Costa Brava, San José de los Olvera",
  // Street View del salón (20.5549603, -100.4116974)
  mapsUrl: "https://maps.app.goo.gl/aHcsftDbfDyGePUu9",
  description: "¡Celebremos juntos la Navidad como comunidad!\n\nConfirma tu asistencia por WhatsApp al +52 1 442 249 7485:\nhttps://wa.me/5214422497485",
  isPrecepto: false,
  type: "Posada",
  types: ["Posada"],
  // Se deja de mostrar como destacado a partir de este día
  hideAfter: "2026-12-06",
};
