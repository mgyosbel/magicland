import type { Grado } from '../../contenido';

const AGUA = { nombre: 'agua', articulo: 'el', emoji: '💧' };
const HIELO = { nombre: 'hielo', articulo: 'el', emoji: '🧊' };
const VAPOR = { nombre: 'vapor', articulo: 'el', emoji: '☁️' };
const NIEVE = { nombre: 'nieve', articulo: 'la', emoji: '❄️' };

/** Unos pocos casos para probar `frio-calor` (?prueba=frio-calor) antes de que el Observatorio tenga los suyos en el Grimorio. */
export const GRADOS_MUESTRA: Grado[] = [
  {
    numero: 1,
    descripcion: 'Usa el frío ❄️ o el calor 🔥 para cambiar el estado.',
    mecanica: 'frio-calor',
    parametros: {
      modo: 'convertir',
      casos: [
        { desde: AGUA, hacia: HIELO, accion: 'frio' },
        { desde: HIELO, hacia: AGUA, accion: 'calor' },
        { desde: NIEVE, hacia: AGUA, accion: 'calor' },
        { desde: AGUA, hacia: VAPOR, accion: 'calor' },
        { desde: VAPOR, hacia: AGUA, accion: 'frio' },
      ],
    },
  },
  {
    numero: 2,
    descripcion: '¿Qué pasará? Elige el resultado.',
    mecanica: 'frio-calor',
    parametros: {
      modo: 'predecir',
      casos: [
        { desde: HIELO, hacia: AGUA, accion: 'calor' },
        { desde: AGUA, hacia: HIELO, accion: 'frio' },
        { desde: AGUA, hacia: VAPOR, accion: 'calor' },
        { desde: NIEVE, hacia: AGUA, accion: 'calor' },
      ],
    },
  },
];
