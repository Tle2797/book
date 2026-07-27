import { randomUUID } from 'crypto';
import { mkdirSync } from 'fs';
import { extname, join, resolve } from 'path';
import { BadRequestException } from '@nestjs/common';
import { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface';
import { diskStorage } from 'multer';

export const MAX_IMAGE_SIZE_BYTES = 2 * 1024 * 1024;

export type ImageFolder = 'books' | 'profiles';

const extensionByMimeType: Readonly<Record<string, string>> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

export function getUploadsRoot(): string {
  const configuredPath =
    process.env.UPLOADS_DIR?.trim() ||
    process.env.RAILWAY_VOLUME_MOUNT_PATH?.trim();

  return configuredPath
    ? resolve(configuredPath)
    : join(process.cwd(), 'uploads');
}

export function ensureUploadDirectories(): string {
  const uploadsRoot = getUploadsRoot();
  mkdirSync(join(uploadsRoot, 'books'), { recursive: true });
  mkdirSync(join(uploadsRoot, 'profiles'), { recursive: true });
  return uploadsRoot;
}

export function createImageUploadOptions(folder: ImageFolder): MulterOptions {
  return {
    storage: diskStorage({
      destination: (_request, _file, callback) => {
        const destination = join(getUploadsRoot(), folder);
        try {
          mkdirSync(destination, { recursive: true });
          callback(null, destination);
        } catch (error: unknown) {
          callback(
            error instanceof Error
              ? error
              : new Error('Unable to create upload directory'),
            destination,
          );
        }
      },
      filename: (_request, file, callback) => {
        const extension =
          extensionByMimeType[file.mimetype] ||
          extname(file.originalname).toLowerCase();
        callback(null, `${randomUUID()}${extension}`);
      },
    }),
    limits: {
      fileSize: MAX_IMAGE_SIZE_BYTES,
      files: 1,
    },
    fileFilter: (_request, file, callback) => {
      if (!(file.mimetype in extensionByMimeType)) {
        callback(
          new BadRequestException(
            'รองรับเฉพาะไฟล์รูป JPEG, PNG หรือ WebP เท่านั้น',
          ),
          false,
        );
        return;
      }
      callback(null, true);
    },
  };
}
