"use client";

import { ImagePlus, Trash2, Upload } from "lucide-react";
import { ChangeEvent, useRef, useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { getMediaUrl } from "@/lib/media-url";

const MAX_FILE_SIZE = 2 * 1024 * 1024;
const acceptedTypes = ["image/jpeg", "image/png", "image/webp"];

interface ImageUploaderProps {
  label: string;
  currentImage: string | null;
  aspectClass?: string;
  onUpload: (file: File) => Promise<string | null>;
  onRemove: () => Promise<void>;
}

export function ImageUploader({
  label,
  currentImage,
  aspectClass = "aspect-[3/4]",
  onUpload,
  onRemove,
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [imagePath, setImagePath] = useState(currentImage);
  const [isUploading, setIsUploading] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [showRemoveDialog, setShowRemoveDialog] = useState(false);
  const imageUrl = getMediaUrl(imagePath);

  const selectFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }

    if (!acceptedTypes.includes(file.type)) {
      toast.error("รองรับเฉพาะไฟล์ JPEG, PNG หรือ WebP");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      toast.error("ขนาดไฟล์ต้องไม่เกิน 2 MB");
      return;
    }

    setIsUploading(true);
    try {
      const newPath = await onUpload(file);
      setImagePath(newPath);
      toast.success(`อัปโหลด${label}เรียบร้อยแล้ว`);
    } catch {
      // Parent service displays the API message.
    } finally {
      setIsUploading(false);
    }
  };

  const removeImage = async () => {
    setIsRemoving(true);
    try {
      await onRemove();
      setImagePath(null);
      setShowRemoveDialog(false);
      toast.success(`ลบ${label}เรียบร้อยแล้ว`);
    } catch {
      // Parent service displays the API message.
    } finally {
      setIsRemoving(false);
    }
  };

  return (
    <>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-slate-950">{label}</h2>
        <p className="mt-1 text-xs text-slate-500">
          รองรับ JPEG, PNG และ WebP ขนาดไม่เกิน 2 MB
        </p>

        <div
          className={`mt-4 flex w-full max-w-64 items-center justify-center overflow-hidden rounded-xl border border-dashed border-slate-300 bg-slate-50 bg-cover bg-center ${aspectClass}`}
          style={imageUrl ? { backgroundImage: `url("${imageUrl}")` } : undefined}
          role={imageUrl ? "img" : undefined}
          aria-label={imageUrl ? label : undefined}
        >
          {!imageUrl ? (
            <div className="px-4 text-center text-slate-400">
              <ImagePlus className="mx-auto" aria-hidden="true" size={38} />
              <p className="mt-2 text-xs">ยังไม่มีรูป</p>
            </div>
          ) : null}
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) => void selectFile(event)}
          className="hidden"
        />

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={isUploading || isRemoving}
            onClick={() => inputRef.current?.click()}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            <Upload aria-hidden="true" size={16} />
            {isUploading
              ? "กำลังอัปโหลด..."
              : imagePath
                ? "เปลี่ยนรูป"
                : "เลือกรูป"}
          </button>
          {imagePath ? (
            <button
              type="button"
              disabled={isUploading || isRemoving}
              onClick={() => setShowRemoveDialog(true)}
              className="flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-60"
            >
              <Trash2 aria-hidden="true" size={16} />
              ลบรูป
            </button>
          ) : null}
        </div>
      </section>

      <ConfirmDialog
        open={showRemoveDialog}
        title={`ยืนยันการลบ${label}`}
        description={`ต้องการลบ${label}นี้ใช่หรือไม่?`}
        confirmLabel="ลบรูป"
        isLoading={isRemoving}
        onClose={() => setShowRemoveDialog(false)}
        onConfirm={() => void removeImage()}
      />
    </>
  );
}
