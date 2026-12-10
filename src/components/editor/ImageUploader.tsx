"use client";

import { useRef, useState } from "react";
import {
  ImagePlus,
  Trash2,
  LoaderCircle,
} from "lucide-react";

import { toast } from "sonner";
import { processImage } from "@/lib/image-utils";

interface Props {
  label: string;
  value?: string;
  onChange: (value: string) => void;
}

export default function ImageUploader({
  label,
  value,
  onChange,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(false);

  async function handleUpload(file?: File) {
    if (!file) return;

    setLoading(true);

    try {
      const image = await processImage(file);

      onChange(image);

      toast.success("Image uploaded successfully.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Image upload failed."
      );
    } finally {
      setLoading(false);

      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  }

  return (
    <div className="space-y-3">
      <p className="text-sm font-semibold text-violet-950">
        {label}
      </p>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(event) =>
          handleUpload(event.target.files?.[0])
        }
      />

      {value ? (
        <div className="relative overflow-hidden rounded-2xl border border-violet-100">
          <div
            role="img"
            aria-label={label}
            style={{
              backgroundImage: `url("${value}")`,
            }}
            className="h-52 bg-cover bg-center"
          />

          <button
            type="button"
            aria-label={`Remove ${label}`}
            onClick={() => onChange("")}
            className="absolute right-3 top-3 rounded-full bg-white p-3 text-red-600 shadow"
          >
            <Trash2 size={18} />
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => inputRef.current?.click()}
            className="absolute bottom-3 right-3 rounded-lg bg-white px-4 py-2 text-xs font-semibold"
          >
            Replace image
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={loading}
          onClick={() => inputRef.current?.click()}
          className="flex w-full flex-col items-center rounded-2xl border-2 border-dashed border-violet-200 bg-violet-50/50 p-10 text-center hover:border-violet-500"
        >
          {loading ? (
            <LoaderCircle
              size={30}
              className="animate-spin text-violet-600"
            />
          ) : (
            <ImagePlus
              size={34}
              className="text-violet-500"
            />
          )}

          <p className="mt-4 text-sm font-semibold text-violet-950">
            {loading
              ? "Processing image..."
              : "Click to upload image"}
          </p>

          <p className="mt-2 text-xs text-gray-500">
            JPG, PNG or WebP · Maximum 5 MB
          </p>
        </button>
      )}
    </div>
  );
}