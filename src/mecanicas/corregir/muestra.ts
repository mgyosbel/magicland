import type { Grado } from '../../contenido';

/** Unos pocos carteles para probar `corregir` antes de que el Bosque tenga sus listas en el Grimorio. */
export const GRADOS_MUESTRA: Grado[] = [
  {
    numero: 1,
    descripcion: 'Toca la palabra que no debería llevar mayúscula.',
    mecanica: 'corregir',
    parametros: {
      carteles: [
        { oracion: 'El Búho duerme.', corregir: ['Búho'] },
        { oracion: 'La luna es Blanca.', corregir: ['Blanca'] },
        { oracion: 'Veo una Seta.', corregir: ['Seta'] },
      ],
    },
  },
  {
    numero: 2,
    descripcion: 'Hay dos palabras con mayúscula de más.',
    mecanica: 'corregir',
    parametros: {
      carteles: [
        { oracion: 'El Zorro come Moras.', corregir: ['Zorro', 'Moras'] },
        { oracion: 'Una Luciérnaga vuela de Noche.', corregir: ['Luciérnaga', 'Noche'] },
        { oracion: 'El Mapache lava la Fruta.', corregir: ['Mapache', 'Fruta'] },
      ],
    },
  },
  {
    numero: 3,
    descripcion: 'Cuidado: los nombres propios sí llevan mayúscula.',
    mecanica: 'corregir',
    parametros: {
      carteles: [
        { oracion: 'Lucía ve un Búho en el Árbol.', corregir: ['Búho', 'Árbol'] },
        { oracion: 'Mi Perro se llama Toby.', corregir: ['Perro'] },
      ],
    },
  },
  {
    numero: 4,
    descripcion: 'Tres palabras mal. ¡Encuéntralas todas!',
    mecanica: 'corregir',
    parametros: {
      carteles: [
        { oracion: 'El Zorrito y la Ardilla juegan en el Bosque.', corregir: ['Zorrito', 'Ardilla', 'Bosque'] },
        { oracion: 'Ana lleva un Farol, una Capa y una Varita.', corregir: ['Farol', 'Capa', 'Varita'] },
      ],
    },
  },
];
