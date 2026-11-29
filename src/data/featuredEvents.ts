/**
 * Eventos destacados fijos (no dependen del iCal) para el panel del inicio,
 * el calendario y las tarjetas OG de /calendario?evento=[id].
 */

export const POSADA_EVENT = {
  id: "posada-pandilla-2026",
  title: "Posada de La Pandilla de Jesús",
  date: "2026-12-05",
  time: "4:00 PM - 10:15 PM",
  displayDate: "5 de diciembre, 2026",
  shortDate: "5 Dic 2026 · 4:00 PM",
  location: "Parroquia de la Sagrada Familia, Blvd Jardines de la Hacienda 710, Querétaro, Qro.",
  description: "Celebremos juntos como comunidad la llegada de la Navidad.\n\nPara más informes contáctanos por WhatsApp al +52 1 442 249 7485:\nhttps://wa.me/5214422497485",
  isPrecepto: false,
  type: "Posada",
  types: ["Posada"],
  // Se deja de mostrar como destacado a partir de este día
  hideAfter: "2026-12-06",
};
