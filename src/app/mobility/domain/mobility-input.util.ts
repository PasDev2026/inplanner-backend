import { BadRequestException } from '@nestjs/common';

export function normalizeMobilityName(value: string, field: string): string {
  const normalized = value.replace(/\s+/g, ' ').trim();

  if (normalized.length < 2) {
    throw new BadRequestException(`El ${field} es demasiado corto`);
  }
  if (normalized.length > 150) {
    throw new BadRequestException(
      `El ${field} no debe exceder los 150 caracteres`,
    );
  }

  return normalized;
}

export function normalizeRuc(ruc: string): string {
  const normalized = ruc.replace(/\D/g, '');
  if (!/^(10|15|17|20)\d{9}$/.test(normalized)) {
    throw new BadRequestException(
      'El RUC debe tener 11 dígitos y empezar con 10, 15, 17 o 20',
    );
  }
  return normalized;
}

export function normalizeOptionalText(value?: string | null): string | null {
  const normalized = value?.replace(/\s+/g, ' ').trim();
  return normalized ? normalized : null;
}

export function normalizePaymentCode(value: string): string {
  const normalized = value.trim().toUpperCase();
  if (!/^[A-Z0-9_]+$/.test(normalized) || normalized.length > 30) {
    throw new BadRequestException(
      'El código solo permite mayúsculas, números y guion bajo, máximo 30 caracteres',
    );
  }
  return normalized;
}

export function normalizeCatalogName(value: string, field: string): string {
  const normalized = value.replace(/\s+/g, ' ').trim();
  if (normalized.length < 2 || normalized.length > 100) {
    throw new BadRequestException(
      `El ${field} debe tener entre 2 y 100 caracteres`,
    );
  }
  return normalized;
}
