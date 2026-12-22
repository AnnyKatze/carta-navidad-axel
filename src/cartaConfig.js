/**
 * CONFIGURACIÓN DE LA CARTA
 * ------------------------------------------------------------------
 * Aquí puedes modificar la contraseña, la carta y la música.
 */
export const cartaConfig = {
  // 1. Contraseña para abrir la carta (6 dígitos)
  contrasena: '060726',

  // Pista opcional (déjala vacía "" si no quieres mostrar pista)
  pistaContrasena: '',

  // 2. Datos de la pantalla de inicio (bloqueo con teclado numérico)
  destinatario: 'Axel',
  tituloSobre: 'Ingresar contraseña uwu',
  fechaEtiqueta: 'Navidad 2026',

  // 3. Carta final como imagen completa (sin modificarle nada)
  usarImagenCartaFinal: true,
  imagenCartaFinal: './carta-final.jpg',

  // Contenido editable alternativo (solo si desactivas usarImagenCartaFinal)
  tituloCarta: 'Para Axel c:',
  saludo: '',
  textoCarta: '',
  despedida: 'Con cariño',
  remitente: 'ANNY.',
  posdata: '',

  // 4. Configuración de música para cada pantalla
  musica: {
    activa: true,
    inicio: {
      titulo: 'Arctic Monkeys - Do I Wanna Know?',
      youtubeId: 'bpOSxM0rNPM',
      archivoLocal: '', // Opcional: ej. "/musica/do-i-wanna-know.mp3"
      inicioSegundos: 27, // 0:27
      finSegundos: 273, // 4:33
    },
    carta: {
      titulo: 'Highland - Solo Tu',
      youtubeId: 'u8XmnoqSmyw',
      archivoLocal: '', // Opcional: ej. "/musica/solo-tu.mp3"
      inicioSegundos: 12, // 0:12
      finSegundos: 222, // 3:42
    },
  },

  // 5. Opciones visuales
  mostrarNieve: false,

  // Ponlo en `false` cuando ya termines de editar y vayas a enviar la página
  mostrarBotonEditor: false,
};
