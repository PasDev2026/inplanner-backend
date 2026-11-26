import { Injectable } from '@nestjs/common';
import type { JwtPayload } from '../../../auth/interfaces/auth-types';
import { CentralizadoHttpClient } from '../../../../libs/centralizado-http/centralizado-http.client';
import type { CentralizadoEnvelope } from '../../../auth/interfaces/auth-types';
import { normalizeRuc } from '../../domain/mobility-input.util';
import { MobilityAccessService } from '../../services/mobility-access.service';
import type { RucLookupResponse } from '../../types/mobility-response.types';

@Injectable()
export class LookupRucUseCase {
  constructor(
    private readonly centralizado: CentralizadoHttpClient,
    private readonly access: MobilityAccessService,
  ) {}

  async execute(
    ruc: string,
    bearerToken: string,
    jwt: JwtPayload,
  ): Promise<RucLookupResponse> {
    this.access.assertSuperAdmin(jwt);

    const normalized = normalizeRuc(ruc);
    const response = await this.centralizado.get<
      CentralizadoEnvelope<RucLookupResponse> | RucLookupResponse
    >(`/query/ruc/sunat/${encodeURIComponent(normalized)}`, { bearerToken });

    return 'data' in response ? response.data : response;
  }
}
