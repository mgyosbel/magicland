const ARTICULO_EL = /^el\s+/i;

/** «de» + nombre, contrayendo «de el» en «del». */
export const de = (nombre: string): string => (ARTICULO_EL.test(nombre) ? `del ${nombre.replace(ARTICULO_EL, '')}` : `de ${nombre}`);

/** «a» + nombre, contrayendo «a el» en «al». */
export const a = (nombre: string): string => (ARTICULO_EL.test(nombre) ? `al ${nombre.replace(ARTICULO_EL, '')}` : `a ${nombre}`);
