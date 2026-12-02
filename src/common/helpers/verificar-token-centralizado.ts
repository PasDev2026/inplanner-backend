import { JwtService } from '@nestjs/jwt';
import { jwtPublicKeys } from '../../config/envs';

/**
 * Verifica un token del Centralizado contra cada clave pública aceptada
 * (la actual y, durante una rotación, la nueva). Devuelve el payload de la
 * primera que valide; si ninguna valida, lanza el error de la última.
 */
export async function verificarTokenCentralizado<T extends object>(
  jwtService: JwtService,
  token: string,
  claves: readonly string[] = jwtPublicKeys,
): Promise<T> {
  let ultimoError: unknown = new Error('No hay claves públicas configuradas');
  for (const publicKey of claves) {
    try {
      return await jwtService.verifyAsync<T>(token, {
        publicKey,
        algorithms: ['RS256'],
      });
    } catch (error: unknown) {
      ultimoError = error;
    }
  }
  throw ultimoError;
}
