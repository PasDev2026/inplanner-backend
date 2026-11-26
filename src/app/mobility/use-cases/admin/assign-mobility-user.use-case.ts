import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { JwtPayload } from '../../../auth/interfaces/auth-types';
import { MobilityUserRoleEntity } from '../../entities/mobility-user-role.entity';
import { toMobilityUserAdminResponse } from '../../mappers/mobility.mapper';
import { MobilityAccessService } from '../../services/mobility-access.service';
import {
  MOBILITY_COMPANY_REPOSITORY,
  type IMobilityCompanyRepository,
} from '../../repository/mobility-company-repository.interface';
import {
  MOBILITY_USER_REPOSITORY,
  type IMobilityUserRepository,
} from '../../repository/mobility-user-repository.interface';
import type { AssignMobilityUserDto } from '../../dtos/mobility-user.dto';
import type { MobilityUserAdminResponse } from '../../types/mobility-response.types';

@Injectable()
export class AssignMobilityUserUseCase {
  constructor(
    private readonly dataSource: DataSource,
    @Inject(MOBILITY_USER_REPOSITORY)
    private readonly userRepo: IMobilityUserRepository,
    @Inject(MOBILITY_COMPANY_REPOSITORY)
    private readonly companyRepo: IMobilityCompanyRepository,
    private readonly access: MobilityAccessService,
  ) {}

  async execute(
    id: string,
    dto: AssignMobilityUserDto,
    jwt: JwtPayload,
  ): Promise<MobilityUserAdminResponse> {
    this.access.assertSuperAdmin(jwt);

    const user = await this.userRepo.findByIdWithMobility(id);
    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }

    if (dto.jefe_id) {
      if (dto.jefe_id === id) {
        throw new BadRequestException('Un usuario no puede ser su propio jefe');
      }
      const jefe = await this.userRepo.findById(dto.jefe_id);
      if (!jefe) {
        throw new BadRequestException('La jefatura seleccionada no existe');
      }
      if (!jefe.estado) {
        throw new BadRequestException('La jefatura seleccionada está inactiva');
      }
    }

    if (dto.company_id) {
      const company = await this.companyRepo.findById(dto.company_id);
      if (!company) {
        throw new BadRequestException('La empresa seleccionada no existe');
      }
      if (!company.activo) {
        throw new BadRequestException('La empresa seleccionada está inactiva');
      }
    }

    await this.dataSource.transaction(async (manager) => {
      if (dto.jefe_id !== undefined) {
        user.jefe_id = dto.jefe_id;
      }
      if (dto.company_id !== undefined) {
        user.company_id = dto.company_id;
      }
      await manager.save(user);

      if (dto.roles !== undefined) {
        await manager.delete(MobilityUserRoleEntity, { user_id: id });
        const roles = Array.from(new Set(dto.roles));
        for (const rol of roles) {
          const role = manager.create(MobilityUserRoleEntity, {
            user_id: id,
            rol,
            assigned_by_id: jwt.sub,
          });
          await manager.save(role);
        }
      }
    });

    const updated = await this.userRepo.findByIdWithMobility(id);
    if (!updated) {
      throw new NotFoundException('Usuario no encontrado');
    }
    const roles = await this.userRepo.findRoles(id);

    return toMobilityUserAdminResponse(updated, roles);
  }
}
