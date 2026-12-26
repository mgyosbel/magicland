import type { Grado } from '../../contenido';

/** Unas pocas preguntas de ejemplo para probar `elegir` antes de que el Observatorio tenga su contenido. */
export const GRADOS_MUESTRA: Grado[] = [
  {
    numero: 1,
    descripcion: 'Elige la respuesta correcta.',
    mecanica: 'elegir',
    parametros: {
      modo: 'unica',
      preguntas: [
        {
          enunciado: '¿Qué astro nos da luz durante el día?',
          opciones: [
            { texto: 'El Sol', emoji: '☀️', correcta: true },
            { texto: 'La Luna', emoji: '🌙' },
            { texto: 'Una nube', emoji: '☁️' },
          ],
        },
        {
          enunciado: '¿Dónde vive el pez?',
          opciones: [
            { texto: 'En el agua', emoji: '🌊', correcta: true },
            { texto: 'En un árbol', emoji: '🌳' },
            { texto: 'En una cueva', emoji: '🪨' },
          ],
        },
      ],
    },
  },
  {
    numero: 2,
    descripcion: 'Elige todas las correctas.',
    mecanica: 'elegir',
    parametros: {
      modo: 'multiple',
      preguntas: [
        {
          enunciado: '¿Cuáles son animales con plumas?',
          opciones: [
            { texto: 'Búho', emoji: '🦉', correcta: true },
            { texto: 'Gato', emoji: '🐱' },
            { texto: 'Loro', emoji: '🦜', correcta: true },
            { texto: 'Pez', emoji: '🐟' },
          ],
        },
        {
          enunciado: '¿Cuáles son frías?',
          opciones: [
            { texto: 'Nieve', emoji: '❄️', correcta: true },
            { texto: 'Fuego', emoji: '🔥' },
            { texto: 'Helado', emoji: '🍦', correcta: true },
            { texto: 'Sol', emoji: '☀️' },
          ],
        },
      ],
    },
  },
];
