import type { Grado } from '../../contenido';

/** Unos pocos Retos para probar `clasificar` antes de que el Bosque tenga sus listas en el Grimorio. */
export const GRADOS_MUESTRA: Grado[] = [
  {
    numero: 1,
    descripcion: '¿Cuántas sílabas tiene?',
    mecanica: 'clasificar',
    parametros: {
      columnas: ['2 sílabas', '3 sílabas', '4 sílabas'],
      pista: 'palmadas',
      retos: [
        { texto: 'luna', columna: '2 sílabas', silabas: 'lu-na' },
        { texto: 'mariposa', columna: '4 sílabas', silabas: 'ma-ri-po-sa' },
        { texto: 'zapato', columna: '3 sílabas', silabas: 'za-pa-to' },
        { texto: 'casa', columna: '2 sílabas', silabas: 'ca-sa' },
      ],
    },
  },
  {
    numero: 2,
    descripcion: '¿Aguda, grave o esdrújula?',
    mecanica: 'clasificar',
    parametros: {
      columnas: ['Aguda', 'Grave', 'Esdrújula'],
      pista: 'tonica',
      resaltarTonica: true,
      retos: [
        { texto: 'camión', columna: 'Aguda', silabas: 'ca-mión', tonica: 1 },
        { texto: 'árbol', columna: 'Grave', silabas: 'ár-bol', tonica: 0 },
        { texto: 'búho', columna: 'Grave', silabas: 'bú-ho', tonica: 0 },
        { texto: 'murciélago', columna: 'Esdrújula', silabas: 'mur-cié-la-go', tonica: 1 },
      ],
    },
  },
  {
    numero: 3,
    descripcion: '¿Diptongo o hiato?',
    mecanica: 'clasificar',
    parametros: {
      columnas: ['Diptongo', 'Hiato'],
      pista: 'vocales',
      retos: [
        { texto: 'huevo', columna: 'Diptongo' },
        { texto: 'koala', columna: 'Hiato' },
        { texto: 'cuento', columna: 'Diptongo' },
        { texto: 'leer', columna: 'Hiato' },
      ],
    },
  },
  {
    numero: 4,
    descripcion: '¿Antes, ahora o después?',
    mecanica: 'clasificar',
    parametros: {
      columnas: ['Antes', 'Ahora', 'Después'],
      pista: 'verbo',
      retos: [
        { texto: 'Ayer jugué en el bosque.', columna: 'Antes', verbo: 'jugué' },
        { texto: 'El búho canta en la rama.', columna: 'Ahora', verbo: 'canta' },
        { texto: 'Mañana iré al río.', columna: 'Después', verbo: 'iré' },
        { texto: 'La luciérnaga brilla.', columna: 'Ahora', verbo: 'brilla' },
      ],
    },
  },
];
