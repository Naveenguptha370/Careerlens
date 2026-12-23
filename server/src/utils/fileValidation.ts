import path from 'node:path';

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.docx', '.txt']);
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
]);

export interface FileValidationResult {
  valid: boolean;
  reason?: string;
  extension: string;
}

/**
 * Validate uploaded resume filename, MIME type, and file size against security limits.
 */
export function validateUploadedResumeFile(
  fileName: string,
  mimeType: string,
  sizeBytes: number,
  maxBytes = 5 * 1024 * 1024
): FileValidationResult {
  const ext = path.extname(fileName || '').toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return { valid: false, extension: ext, reason: 'Unsupported file extension. Allowed: .pdf, .docx, .txt' };
  }
  if (!ALLOWED_MIME_TYPES.has((mimeType || '').toLowerCase())) {
    return { valid: false, extension: ext, reason: 'Unsupported MIME type for resume upload.' };
  }
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) {
    return { valid: false, extension: ext, reason: 'Uploaded file is empty.' };
  }
  if (sizeBytes > maxBytes) {
    return { valid: false, extension: ext, reason: `File exceeds maximum size of ${maxBytes} bytes.` };
  }
  return { valid: true, extension: ext };
}
