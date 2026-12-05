// ================================================================
//  TUS DATOS Y TUS PROYECTOS
//  Este es el único archivo que tienes que tocar para actualizar
//  el portafolio. Guarda y vuelve a publicar.
// ================================================================

window.PERFIL = {
  nombre: "Ulises Doyle",
  titulo: "Desarrollador web full stack",
  frase: "Creo landing pages y webs rápidas, modernas y perfectas en el móvil, desde el diseño hasta el servidor.",
  // Pega aquí el enlace a tu perfil o a tu gig de Fiverr:
  fiverr: "https://www.fiverr.com/",
};

// ----------------------------------------------------------------
//  PROYECTOS
//  Para añadir uno nuevo, copia un bloque { ... }, pégalo ARRIBA
//  del todo (así sale el primero) y cambia los datos.
//
//  - imagen: opcional. Si no pones imagen, se muestra una vista
//    previa en directo de la propia web.
//  - muestra: true si es un proyecto de muestra (no un cliente real).
// ----------------------------------------------------------------

window.PROYECTOS = [
  {
    titulo: "Bar Ribera",
    tipo: "Web para restaurante",
    descripcion: "Web para un bar de tapas y brasa: carta con fotos, menú del día, horario, opiniones y botón de reserva fijo en el móvil.",
    url: "https://bar-ribera-demo.netlify.app",
    imagen: "",
    tecnologias: ["HTML", "CSS", "JavaScript", "SVG"],
    muestra: true,
  },
  {
    titulo: "Patitas",
    tipo: "Landing page",
    descripcion: "Landing para un servicio de paseo y guardería de perros, con reservas por formulario, precios y opiniones.",
    url: "https://patitas-paseos-demo.netlify.app",
    imagen: "",
    tecnologias: ["HTML", "CSS", "JavaScript", "Netlify Forms"],
    muestra: true,
  },
];
