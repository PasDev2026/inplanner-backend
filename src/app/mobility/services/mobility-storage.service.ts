import {
  BadRequestException,
  Injectable,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'node:crypto';
import { extname } from 'node:path';
import { s3, S3_BUCKET } from '../../uploads/s3.client';
import {
  MOBILITY_ALLOWED_FILES,
  MOBILITY_MAX_FILE_SIZE,
} from '../domain/mobility.enums';

const SIGNED_URL_TTL_SECONDS = 15 * 60;

@Injectable()
export class MobilityStorageService {
  validateFile(file: Express.Multer.File): string {
    if (!file) {
      throw new BadRequestException('Archivo requerido');
    }
    if (file.size === 0) {
      throw new BadRequestException('El archivo está vacío');
    }
    if (file.size > MOBILITY_MAX_FILE_SIZE) {
      throw new BadRequestException(
        `El archivo supera el tamaño máximo de ${Math.round(
          MOBILITY_MAX_FILE_SIZE / 1024 / 1024,
        )} MB`,
      );
    }

    const extension = extname(file.originalname).toLowerCase();
    const allowedMimes = MOBILITY_ALLOWED_FILES[extension];
    if (!allowedMimes?.includes(file.mimetype)) {
      throw new UnsupportedMediaTypeException(
        'Solo se permiten imágenes JPG, PNG, WEBP o PDF',
      );
    }

    return extension;
  }

  normalizeFileName(fileName: string): string {
    const normalized = fileName
      .replace(/\p{Cc}/gu, ' ')
      .replace(/[\\/]/g, '-')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 255);

    if (!normalized) {
      throw new BadRequestException('Nombre de archivo inválido');
    }
    return normalized;
  }

  async upload(
    file: Express.Multer.File,
    requestId: string,
  ): Promise<{ storageKey: string }> {
    const extension = this.validateFile(file);
    const storageKey = `inplanner/mobility/${requestId}/${randomUUID()}${extension}`;

    await s3.send(
      new PutObjectCommand({
        Bucket: S3_BUCKET,
        Key: storageKey,
        Body: file.buffer,
        ContentType: file.mimetype,
      }),
    );

    return { storageKey };
  }

  async getSignedUrl(
    storageKey: string,
    fileName: string,
    mimeType: string,
    mode: 'preview' | 'download',
  ): Promise<{ url: string; expiresInSeconds: number }> {
    const url = await getSignedUrl(
      s3,
      new GetObjectCommand({
        Bucket: S3_BUCKET,
        Key: storageKey,
        ResponseContentType: mimeType,
        ResponseContentDisposition: this.buildContentDisposition(
          mode,
          fileName,
        ),
      }),
      { expiresIn: SIGNED_URL_TTL_SECONDS },
    );

    return { url, expiresInSeconds: SIGNED_URL_TTL_SECONDS };
  }

  async delete(storageKey: string): Promise<void> {
    await s3.send(
      new DeleteObjectCommand({
        Bucket: S3_BUCKET,
        Key: storageKey,
      }),
    );
  }

  private buildContentDisposition(
    mode: 'preview' | 'download',
    fileName: string,
  ): string {
    const asciiFallback = fileName
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^\x20-\x7E]/g, '_')
      .replace(/["\\]/g, '_');

    const encoded = encodeURIComponent(fileName);
    const disposition = mode === 'download' ? 'attachment' : 'inline';
    return `${disposition}; filename="${asciiFallback}"; filename*=UTF-8''${encoded}`;
  }
}
