import { initializeApp, type FirebaseApp } from 'firebase/app'
import { getAuth, type Auth } from 'firebase/auth'
import { getFirestore, type Firestore } from 'firebase/firestore'
import { getStorage, type FirebaseStorage } from 'firebase/storage'

export const FIREBASE_ENV_KEYS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
] as const

export type FirebaseEnvKey = (typeof FIREBASE_ENV_KEYS)[number]

export type FirebaseEnvVars = Partial<Record<FirebaseEnvKey, string>>

export type FirebaseConfig = {
  apiKey: string
  authDomain: string
  projectId: string
  storageBucket: string
  messagingSenderId: string
  appId: string
}

export class FirebaseConfigError extends Error {
  readonly variaveisFaltando: FirebaseEnvKey[]

  constructor(variaveisFaltando: FirebaseEnvKey[]) {
    const lista = variaveisFaltando.join(', ')
    super(
      `Configuração do Firebase incompleta: defina ${lista} no arquivo .env.local. ` +
        'Copie .env.example e preencha com o SDK config do console do Firebase ' +
        '(Project settings → Your apps → SDK setup and configuration).',
    )
    this.name = 'FirebaseConfigError'
    this.variaveisFaltando = variaveisFaltando
  }
}

const CHAVE_PARA_CAMPO: Record<FirebaseEnvKey, keyof FirebaseConfig> = {
  VITE_FIREBASE_API_KEY: 'apiKey',
  VITE_FIREBASE_AUTH_DOMAIN: 'authDomain',
  VITE_FIREBASE_PROJECT_ID: 'projectId',
  VITE_FIREBASE_STORAGE_BUCKET: 'storageBucket',
  VITE_FIREBASE_MESSAGING_SENDER_ID: 'messagingSenderId',
  VITE_FIREBASE_APP_ID: 'appId',
}

export function lerConfigFirebase(
  env: Partial<Record<string, string | undefined>> = import.meta.env,
): FirebaseConfig {
  const faltando: FirebaseEnvKey[] = []
  const config = {} as FirebaseConfig

  for (const chave of FIREBASE_ENV_KEYS) {
    const valor = env[chave]?.trim()
    if (!valor) {
      faltando.push(chave)
      continue
    }
    config[CHAVE_PARA_CAMPO[chave]] = valor
  }

  if (faltando.length > 0) {
    throw new FirebaseConfigError(faltando)
  }

  return config
}

export type FirebaseInstancia = {
  app: FirebaseApp
  auth: Auth
  db: Firestore
  storage: FirebaseStorage
}

let instancia: FirebaseInstancia | null = null

export function inicializarFirebase(
  env?: Partial<Record<string, string | undefined>>,
): FirebaseInstancia {
  if (instancia) return instancia

  const config = lerConfigFirebase(env)
  const app = initializeApp(config)
  instancia = { app, auth: getAuth(app), db: getFirestore(app), storage: getStorage(app) }
  return instancia
}

export function obterFirebase(): FirebaseInstancia {
  return instancia ?? inicializarFirebase()
}

// Acesso preguiçoso: o app e os testes não podem quebrar só por importar este
// módulo antes de o projeto Firebase estar configurado. `firebase.auth`,
// `firebase.db` e `firebase.storage` inicializam (e validam as variáveis) no
// primeiro acesso.
export const firebase = {
  get app(): FirebaseApp {
    return obterFirebase().app
  },
  get auth(): Auth {
    return obterFirebase().auth
  },
  get db(): Firestore {
    return obterFirebase().db
  },
  get storage(): FirebaseStorage {
    return obterFirebase().storage
  },
}
