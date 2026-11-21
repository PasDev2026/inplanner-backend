import { Injectable } from '@nestjs/common';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { s3, S3_BUCKET } from '../uploads/s3.client';
import { DOCUMENT_URL_TTL_SECONDS } from './documents.constants';
import {
  buildContentDisposition,
  buildStorageKey,
  getFileExtension,
} from './utils/document-file.util';

@Injectable()
export class DocumentStorageService {
  async upload(
    file: Express.Multer.File,
    userId: string,
  ): Promise<{ storageKey: string; extension: string }> {
    const extension = getFileExtension(file.originalname);
    const storageKey = buildStorageKey(extension);

    await s3.send(
      new PutObjectCommand({
        Bucket: S3_BUCKET,
        Key: storageKey,
        Body: file.buffer,
        ContentType: file.mimetype,
        Metadata: { 'uploaded-by': userId },
      }),
    );

    return { storageKey, extension };
  }

  async getDownloadUrl(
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
        ResponseContentDisposition: buildContentDisposition(mode, fileName),
      }),
      { expiresIn: DOCUMENT_URL_TTL_SECONDS },
    );

    return { url, expiresInSeconds: DOCUMENT_URL_TTL_SECONDS };
  }

  /**
   * Solo se usa para limpiar el objeto si falla la persistencia después de
   * subirlo. El borrado solicitado por usuarios está deshabilitado.
   */
  async delete(storageKey: string): Promise<void> {
    await s3.send(
      new DeleteObjectCommand({
        Bucket: S3_BUCKET,
        Key: storageKey,
      }),
    );
  }
}
