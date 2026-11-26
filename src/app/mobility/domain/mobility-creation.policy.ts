export interface MobilityCreationUser {
  estado: boolean;
  company_id: string | null;
  company: { activo: boolean } | null;
  jefe_id: string | null;
  jefe: { estado: boolean } | null;
}

export interface MobilityCreationOptions {
  /**
   * El superadministrador es la única excepción: puede crear solicitudes
   * sin jefatura. La empresa sigue siendo obligatoria para todos.
   */
  isSuperAdmin?: boolean;
}

/**
 * Regla de negocio: sin empresa activa y jefatura activa, el usuario no
 * puede registrar solicitudes de traslado.
 */
export function getMobilityCreationBlockReason(
  user: MobilityCreationUser,
  options: MobilityCreationOptions = {},
): string | null {
  if (!user.estado) {
    return 'Tu usuario está desactivado. Contacta al administrador.';
  }
  if (!user.company_id || !user.company) {
    return 'No tienes una empresa asignada. Contacta al administrador.';
  }
  if (!user.company.activo) {
    return 'La empresa asignada a tu usuario está inactiva. Contacta al administrador.';
  }

  if (!options.isSuperAdmin) {
    if (!user.jefe_id || !user.jefe) {
      return 'No tienes una jefatura asignada. Contacta al administrador.';
    }
    if (!user.jefe.estado) {
      return 'Tu jefatura está desactivada. Contacta al administrador.';
    }
  }

  return null;
}
