import { join, resolve } from 'path';
import { getUploadsRoot } from './upload.constants';

describe('getUploadsRoot', () => {
  const originalUploadsDir = process.env.UPLOADS_DIR;
  const originalRailwayMountPath = process.env.RAILWAY_VOLUME_MOUNT_PATH;

  afterEach(() => {
    if (originalUploadsDir === undefined) {
      delete process.env.UPLOADS_DIR;
    } else {
      process.env.UPLOADS_DIR = originalUploadsDir;
    }

    if (originalRailwayMountPath === undefined) {
      delete process.env.RAILWAY_VOLUME_MOUNT_PATH;
    } else {
      process.env.RAILWAY_VOLUME_MOUNT_PATH = originalRailwayMountPath;
    }
  });

  it('uses the local uploads directory when no environment path exists', () => {
    delete process.env.UPLOADS_DIR;
    delete process.env.RAILWAY_VOLUME_MOUNT_PATH;

    expect(getUploadsRoot()).toBe(join(process.cwd(), 'uploads'));
  });

  it('uses the Railway volume mount path automatically', () => {
    delete process.env.UPLOADS_DIR;
    process.env.RAILWAY_VOLUME_MOUNT_PATH = '/app/uploads';

    expect(getUploadsRoot()).toBe(resolve('/app/uploads'));
  });

  it('allows UPLOADS_DIR to explicitly override the Railway path', () => {
    process.env.UPLOADS_DIR = './custom-uploads';
    process.env.RAILWAY_VOLUME_MOUNT_PATH = '/app/uploads';

    expect(getUploadsRoot()).toBe(resolve('./custom-uploads'));
  });
});
