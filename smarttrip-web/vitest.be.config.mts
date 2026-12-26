import { defineConfig } from 'vitest/config';

// Cấu hình riêng cho test Back-end, không ảnh hưởng tới `ng test`
export default defineConfig({
  test: {
    include: ['tests/be/**/*.test.ts'],
    environment: 'node',
    fileParallelism: false, // các file dùng chung Emulator nên chạy lần lượt
    testTimeout: 20000,
    hookTimeout: 30000,
  },
});
