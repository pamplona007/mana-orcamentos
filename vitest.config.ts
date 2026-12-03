import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import path from 'node:path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setup.ts'],
    css: true,
    include: ['tests/**/*.{test,spec}.{ts,tsx}'],
    exclude: ['node_modules/**', 'dist/**', 'e2e/**', 'playwright-report/**'],
    restoreMocks: true,
    clearMocks: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary', 'html'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/main.tsx',
        'src/**/*.d.ts',
        // Documentos `@react-pdf/renderer` e o download sob demanda: jsdom não
        // monta o layout do PDF, então a cobertura real é o E2E (ver ARQUITETURA).
        'src/pdf/OrcamentoPDF.tsx',
        'src/pdf/OrcamentoPDFPrint.tsx',
        'src/pdf/OrcamentoIlhaPDF.tsx',
        'src/pdf/OrcamentoIlhaPDFPrint.tsx',
        'src/pdf/baixarPdf.tsx',
        'src/pdf/pages/**',
      ],
      thresholds: {
        'src/utils/**': {
          statements: 85,
          branches: 80,
          functions: 85,
          lines: 85,
        },
        'src/services/**': {
          statements: 80,
          branches: 70,
          functions: 80,
          lines: 80,
        },
        'src/schemas/**': {
          statements: 85,
          branches: 75,
          functions: 80,
          lines: 85,
        },
        'src/contexts/**': {
          statements: 70,
          branches: 60,
          functions: 60,
          lines: 70,
        },
        'src/components/**': {
          statements: 90,
          branches: 75,
          functions: 90,
          lines: 90,
        },
        'src/pages/**': {
          statements: 90,
          branches: 85,
          functions: 90,
          lines: 90,
        },
        'src/pdf/**': {
          statements: 90,
          branches: 85,
          functions: 90,
          lines: 90,
        },
      },
    },
  },
})
