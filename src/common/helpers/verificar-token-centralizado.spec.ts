import { generateKeyPairSync } from 'crypto';
import { JwtService } from '@nestjs/jwt';

jest.mock('../../config/envs', () => ({ jwtPublicKeys: [] }));

import { verificarTokenCentralizado } from './verificar-token-centralizado';

const par = () =>
  generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });

const vieja = par();
const nueva = par();
const ajena = par();
const jwt = new JwtService();
const firmar = (privateKey: string) =>
  jwt.sign({ sub: 'u1' }, { privateKey, algorithm: 'RS256', expiresIn: '2m' });

describe('verificarTokenCentralizado', () => {
  it('durante la rotación acepta tokens firmados con la clave vieja y con la nueva', async () => {
    const claves = [vieja.publicKey, nueva.publicKey];
    await expect(
      verificarTokenCentralizado<{ sub: string }>(
        jwt,
        firmar(vieja.privateKey),
        claves,
      ),
    ).resolves.toMatchObject({ sub: 'u1' });
    await expect(
      verificarTokenCentralizado<{ sub: string }>(
        jwt,
        firmar(nueva.privateKey),
        claves,
      ),
    ).resolves.toMatchObject({ sub: 'u1' });
  });

  it('rechaza tokens firmados con una clave que no está aceptada', async () => {
    await expect(
      verificarTokenCentralizado(jwt, firmar(ajena.privateKey), [
        vieja.publicKey,
        nueva.publicKey,
      ]),
    ).rejects.toThrow();
  });

  it('sin la clave next, solo acepta la actual', async () => {
    await expect(
      verificarTokenCentralizado(jwt, firmar(nueva.privateKey), [
        vieja.publicKey,
      ]),
    ).rejects.toThrow();
  });
});
