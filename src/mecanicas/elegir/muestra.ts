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
            { texto: 'El Sol', correcta: true },
            { texto: 'La Luna' },
            { texto: 'Una nube' },
          ],
        },
        {
          enunciado: '¿Dónde vive el pez?',
          opciones: [
            { texto: 'En el agua', correcta: true },
            { texto: 'En un árbol' },
            { texto: 'En una cueva' },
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
            { texto: 'Búho', correcta: true },
            { texto: 'Gato' },
            { texto: 'Loro', correcta: true },
            { texto: 'Pez' },
          ],
        },
        {
          enunciado: '¿Cuáles son frías?',
          opciones: [
            { texto: 'Nieve', correcta: true },
            { texto: 'Fuego' },
            { texto: 'Helado', correcta: true },
            { texto: 'Sol' },
          ],
        },
      ],
    },
  },
  {
    numero: 3,
    descripcion: 'Inglés: enunciado mixto y opciones en inglés.',
    mecanica: 'elegir',
    parametros: {
      modo: 'unica',
      preguntas: [
        {
          enunciado: [{ texto: '¿Cómo se dice', idioma: 'es' }, { texto: 'gato', idioma: 'es' }, { texto: 'in English?', idioma: 'en' }],
          opciones: [
            { texto: 'cat', idioma: 'en', correcta: true },
            { texto: 'dog', idioma: 'en' },
            { texto: 'bird', idioma: 'en' },
          ],
        },
        {
          enunciado: [{ texto: '¿Qué significa', idioma: 'es' }, { texto: 'Hello?', idioma: 'en' }],
          opciones: [{ texto: 'Hola', correcta: true }, { texto: 'Adiós' }, { texto: 'Gracias' }],
        },
      ],
    },
  },
];
