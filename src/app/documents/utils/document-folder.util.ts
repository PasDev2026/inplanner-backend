import { BadRequestException } from '@nestjs/common';
import { validateFolderName } from './document-file.util';

export function normalizeFolderName(name: string): string {
  try {
    return validateFolderName(name);
  } catch (error) {
    throw new BadRequestException(
      error instanceof Error ? error.message : 'Nombre de carpeta inválido',
    );
  }
}
