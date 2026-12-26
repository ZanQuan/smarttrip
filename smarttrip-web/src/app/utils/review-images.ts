export const MAX_REVIEW_IMAGES = 3;
const MAX_CHARS = 250_000; // mỗi ảnh; 3 ảnh vẫn dưới giới hạn 1 MB của một document

// thu nhỏ và nén ảnh thành chuỗi data URL để lưu thẳng vào Firestore
export async function compressImage(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Chỉ chọn được file ảnh.');
  const bitmap = await createImageBitmap(file);
  let side = 1000;
  try {
    while (side >= 300) {
      const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const url = canvas.toDataURL('image/jpeg', 0.75);
      if (url.length <= MAX_CHARS) return url;
      side -= 200;
    }
  } finally {
    bitmap.close();
  }
  throw new Error('Ảnh quá lớn, hãy chọn ảnh khác.');
}