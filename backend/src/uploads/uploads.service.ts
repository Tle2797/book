import { BadRequestException, Injectable } from '@nestjs/common';
import { readFile, unlink } from 'fs/promises';
import { basename, resolve, sep } from 'path';
import { getUploadsRoot, ImageFolder } from './upload.constants';

@Injectable()
export class UploadsService {
  async validateAndGetPublicPath(
    file: Express.Multer.File,
    folder: ImageFolder,
  ): Promise<string> {
    const isValid = await this.hasValidImageSignature(file);
    if (!isValid) {
      await this.deleteDiskPath(file.path);
      throw new BadRequestException('เนื้อหาไฟล์ไม่ตรงกับชนิดรูปภาพที่อนุญาต');
    }

    return `/uploads/${folder}/${basename(file.filename)}`;
  }

  async deletePublicFile(publicPath: string | null): Promise<void> {
    if (!publicPath?.startsWith('/uploads/')) {
      return;
    }

    const relativePath = publicPath.slice('/uploads/'.length);
    const uploadsRoot = getUploadsRoot();
    const absolutePath = resolve(uploadsRoot, relativePath);
    const safeRoot = `${resolve(uploadsRoot)}${sep}`;

    if (!absolutePath.startsWith(safeRoot)) {
      return;
    }

    await this.deleteDiskPath(absolutePath);
  }

  async deleteUploadedFile(file: Express.Multer.File): Promise<void> {
    await this.deleteDiskPath(file.path);
  }

  private async hasValidImageSignature(
    file: Express.Multer.File,
  ): Promise<boolean> {
    const content = await readFile(file.path);

    if (file.mimetype === 'image/jpeg') {
      return (
        content.length >= 3 &&
        content[0] === 0xff &&
        content[1] === 0xd8 &&
        content[2] === 0xff
      );
    }

    if (file.mimetype === 'image/png') {
      const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
      return (
        content.length >= signature.length &&
        signature.every((byte, index) => content[index] === byte)
      );
    }

    if (file.mimetype === 'image/webp') {
      return (
        content.length >= 12 &&
        content.subarray(0, 4).toString('ascii') === 'RIFF' &&
        content.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    }

    return false;
  }

  private async deleteDiskPath(path: string): Promise<void> {
    try {
      await unlink(path);
    } catch (error: unknown) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'ENOENT'
      ) {
        return;
      }
      throw error;
    }
  }
}
