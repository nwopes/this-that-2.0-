"use client";

import React, { useState } from 'react';
import { Card } from "@/components/ui/card";

interface ImageUploaderProps {
  pollId: string;
  token: string;
  onUploadComplete?: () => void;
}

export default function ImageUploader({ pollId, token, onUploadComplete }: ImageUploaderProps) {
  const [previews, setPreviews] = useState<string[]>([]);
  const [uploads, setUploads] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selectedFiles = Array.from(e.target.files).slice(0, 20);
      setUploads(selectedFiles);
      setError(null);

      // Generate local previews
      const newPreviews = selectedFiles.map(file => URL.createObjectURL(file));
      setPreviews(newPreviews);
    }
  };

  const handleUpload = async () => {
    if (uploads.length === 0) {
      setError('Please select at least one image');
      return;
    }

    setUploading(true);
    setError(null);
    let successCount = 0;

    try {
      for (let i = 0; i < uploads.length; i++) {
        const file = uploads[i];
        const formData = new FormData();
        formData.append('file', file);
        formData.append('pollId', pollId);
        formData.append('token', token);

        const res = await fetch('/api/images', {
          method: 'POST',
          body: formData,
        });

        if (!res.ok) {
          const errorData = await res.json();
          throw new Error(errorData.error || `Failed to upload ${file.name}`);
        }

        successCount++;
        setUploadProgress(Math.round((successCount / uploads.length) * 100));
      }

      setSuccess(true);
      setPreviews([]);
      setUploads([]);
      onUploadComplete?.();

      // Reset success message after 3 seconds
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  return (
    <div className="w-full space-y-4">
      <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100 border-gray-300">
        <div className="flex flex-col items-center justify-center pt-5 pb-6">
          <p className="mb-2 text-sm text-gray-500 font-semibold">Click to upload images</p>
          <p className="text-xs text-gray-400">PNG, JPG or WEBP (Max 20)</p>
        </div>
        <input 
          type="file" 
          className="hidden" 
          multiple 
          accept="image/*" 
          onChange={handleFileChange}
          disabled={uploading}
        />
      </label>

      {previews.length > 0 && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2 mt-4">
            {previews.map((src, i) => (
              <div key={i} className="aspect-square relative rounded-md overflow-hidden border">
                <img src={src} alt="preview" className="object-cover w-full h-full" />
              </div>
            ))}
          </div>

          <button
            onClick={handleUpload}
            disabled={uploading}
            className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
          >
            {uploading ? `Uploading... ${uploadProgress}%` : `Upload ${uploads.length} Image${uploads.length !== 1 ? 's' : ''}`}
          </button>
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="p-4 bg-green-50 border border-green-200 rounded-lg text-green-700">
          ✓ Images uploaded successfully!
        </div>
      )}
    </div>
  );
}