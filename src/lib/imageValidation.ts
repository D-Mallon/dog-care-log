export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export function validateImageFile(file: File): string | null {
  if (!file.type.startsWith("image/")) {
    return "Choose an image file.";
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return "Choose an image smaller than 5 MB.";
  }
  return null;
}
