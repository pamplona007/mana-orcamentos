import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import path from 'node:path'

// Pacotes que só existem para gerar o PDF (débito #37). Isolá-los num chunk
// próprio evita que a árvore inteira do `@react-pdf/renderer` caia no chunk do
// Preview, mantendo o bundle inicial e o chunk da rota menores.
const PACOTES_PDF = [
  /node_modules[\\/]@react-pdf[\\/]/,
  /node_modules[\\/]pdfkit[\\/]/,
  /node_modules[\\/]fontkit[\\/]/,
  /node_modules[\\/]yoga-layout[\\/]/,
  /node_modules[\\/]linebreak[\\/]/,
  /node_modules[\\/]jay-peg[\\/]/,
  /node_modules[\\/]png-js[\\/]/,
  /node_modules[\\/]brotli[\\/]/,
  /node_modules[\\/]restructure[\\/]/,
  /node_modules[\\/]unicode-properties[\\/]/,
  /node_modules[\\/]unicode-trie[\\/]/,
  /node_modules[\\/]abs-svg-path[\\/]/,
]

// Runtime compartilhado entre a aplicação e o renderer de PDF. O grupo do PDF
// inclui dependências recursivamente (comportamento padrão do Rolldown), então
// sem este grupo o React seria arrastado para o chunk do PDF — e a entrada,
// que precisa do React, acabaria carregando o renderer. Prioridade maior
// garante que o React fique no chunk comum, carregado uma única vez.
const PACOTES_REACT = /node_modules[\\/](react|react-dom|scheduler)[\\/]/

// O Firebase é carregado na entrada (o AuthProvider resolve a sessão antes de
// renderizar a área logada). Ele compartilha utilitários (`@noble`, `fflate`)
// com o renderer de PDF; sem um grupo próprio esses módulos caíam no chunk
// lazy do PDF e a entrada passava a importá-lo estaticamente. Prioridade entre
// o React (20) e o PDF (10) mantém o renderer fora da carga inicial.
const PACOTES_FIREBASE =
  /node_modules[\\/](@firebase|firebase|@grpc|@protobufjs|protobufjs|@noble|fflate|idb)[\\/]/

export const ehPacoteFirebase = (id: string) => PACOTES_FIREBASE.test(id)

export const ehPacotePdf = (id: string) => PACOTES_PDF.some((re) => re.test(id))
export const ehPacoteReact = (id: string) => PACOTES_REACT.test(id)

export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'react-vendor',
              test: ehPacoteReact,
              priority: 20,
            },
            {
              name: 'firebase-vendor',
              test: ehPacoteFirebase,
              priority: 15,
            },
            {
              name: 'pdf-renderer',
              test: ehPacotePdf,
              priority: 10,
            },
          ],
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  server: {
    cors: true,
  },
  preview: {
    cors: true,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': '*',
    },
  },
})
