export type Rol = 'ADMINISTRADOR' | 'ACOPIO' | 'AUTORIZADOR' | 'INSTRUCTOR' | 'APRENDIZ';

// Ruta de cada panel según el rol
export const RUTA_POR_ROL: Record<Rol, string> = {
  ADMINISTRADOR: '/administrador',
  ACOPIO: '/acopio',
  AUTORIZADOR: '/autorizador',
  INSTRUCTOR: '/instructor',
  APRENDIZ: '/aprendiz',
};

export const NOMBRE_ROL: Record<Rol, string> = {
  ADMINISTRADOR: 'Administrador',
  ACOPIO: 'Acopio',
  AUTORIZADOR: 'Autorizador',
  INSTRUCTOR: 'Instructor',
  APRENDIZ: 'Aprendiz',
};