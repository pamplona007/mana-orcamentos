import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  initializeApp: vi.fn(),
  getAuth: vi.fn(),
  getFirestore: vi.fn(),
  getStorage: vi.fn(),
}))

vi.mock('firebase/app', () => ({ initializeApp: mocks.initializeApp }))
vi.mock('firebase/auth', () => ({ getAuth: mocks.getAuth }))
vi.mock('firebase/firestore', () => ({ getFirestore: mocks.getFirestore }))
vi.mock('firebase/storage', () => ({ getStorage: mocks.getStorage }))

const envValido = {
  VITE_FIREBASE_API_KEY: 'api-key-teste',
  VITE_FIREBASE_AUTH_DOMAIN: 'mana.firebaseapp.com',
  VITE_FIREBASE_PROJECT_ID: 'mana-orcamentos',
  VITE_FIREBASE_STORAGE_BUCKET: 'mana-orcamentos.appspot.com',
  VITE_FIREBASE_MESSAGING_SENDER_ID: '123456789',
  VITE_FIREBASE_APP_ID: '1:123456789:web:abcdef',
}

async function importarModulo() {
  return import('@/lib/firebase')
}

beforeEach(() => {
  vi.resetModules()
  mocks.initializeApp.mockReturnValue({ name: 'app' })
  mocks.getAuth.mockReturnValue({ name: 'auth' })
  mocks.getFirestore.mockReturnValue({ name: 'db' })
  mocks.getStorage.mockReturnValue({ name: 'storage' })
})

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('lerConfigFirebase', () => {
  it('mapeia as variáveis VITE_FIREBASE_* para a config do SDK', async () => {
    const { lerConfigFirebase } = await importarModulo()

    expect(lerConfigFirebase(envValido)).toEqual({
      apiKey: 'api-key-teste',
      authDomain: 'mana.firebaseapp.com',
      projectId: 'mana-orcamentos',
      storageBucket: 'mana-orcamentos.appspot.com',
      messagingSenderId: '123456789',
      appId: '1:123456789:web:abcdef',
    })
  })

  it('remove espaços em volta dos valores', async () => {
    const { lerConfigFirebase } = await importarModulo()

    const config = lerConfigFirebase({
      ...envValido,
      VITE_FIREBASE_PROJECT_ID: '  mana-orcamentos  ',
    })

    expect(config.projectId).toBe('mana-orcamentos')
  })

  it('lança FirebaseConfigError em pt-BR listando todas as variáveis que faltam', async () => {
    const { FirebaseConfigError, lerConfigFirebase } = await importarModulo()

    expect(() => lerConfigFirebase({ VITE_FIREBASE_API_KEY: 'x' })).toThrow(FirebaseConfigError)

    try {
      lerConfigFirebase({})
      expect.unreachable('deveria ter lançado FirebaseConfigError')
    } catch (erro) {
      expect(erro).toBeInstanceOf(FirebaseConfigError)
      const erroConfig = erro as InstanceType<typeof FirebaseConfigError>
      expect(erroConfig.name).toBe('FirebaseConfigError')
      expect(erroConfig.variaveisFaltando).toHaveLength(6)
      expect(erroConfig.message).toContain('Configuração do Firebase incompleta')
      expect(erroConfig.message).toContain('VITE_FIREBASE_API_KEY')
      expect(erroConfig.message).toContain('VITE_FIREBASE_APP_ID')
      expect(erroConfig.message).toContain('.env.local')
    }
  })

  it('trata valor só com espaços como ausente', async () => {
    const { lerConfigFirebase } = await importarModulo()

    expect(() =>
      lerConfigFirebase({ ...envValido, VITE_FIREBASE_APP_ID: '   ' }),
    ).toThrow(/VITE_FIREBASE_APP_ID/)
  })

  it('usa import.meta.env por padrão', async () => {
    for (const [chave, valor] of Object.entries(envValido)) {
      vi.stubEnv(chave, valor)
    }
    const { lerConfigFirebase } = await importarModulo()

    expect(lerConfigFirebase().projectId).toBe('mana-orcamentos')
  })
})

describe('inicializarFirebase', () => {
  it('inicializa app, auth, firestore e storage com a config validada', async () => {
    const { inicializarFirebase } = await importarModulo()

    const instancia = inicializarFirebase(envValido)

    expect(mocks.initializeApp).toHaveBeenCalledWith({
      apiKey: 'api-key-teste',
      authDomain: 'mana.firebaseapp.com',
      projectId: 'mana-orcamentos',
      storageBucket: 'mana-orcamentos.appspot.com',
      messagingSenderId: '123456789',
      appId: '1:123456789:web:abcdef',
    })
    expect(mocks.getAuth).toHaveBeenCalledWith({ name: 'app' })
    expect(mocks.getFirestore).toHaveBeenCalledWith({ name: 'app' })
    expect(mocks.getStorage).toHaveBeenCalledWith({ name: 'app' })
    expect(instancia).toEqual({
      app: { name: 'app' },
      auth: { name: 'auth' },
      db: { name: 'db' },
      storage: { name: 'storage' },
    })
  })

  it('reaproveita a instância (singleton) em chamadas seguintes', async () => {
    const { inicializarFirebase } = await importarModulo()

    const primeira = inicializarFirebase(envValido)
    const segunda = inicializarFirebase({})

    expect(segunda).toBe(primeira)
    expect(mocks.initializeApp).toHaveBeenCalledTimes(1)
  })

  it('não inicializa ao importar e valida só no primeiro acesso', async () => {
    const modulo = await importarModulo()

    expect(mocks.initializeApp).not.toHaveBeenCalled()

    for (const [chave, valor] of Object.entries(envValido)) {
      vi.stubEnv(chave, valor)
    }

    expect(modulo.firebase.auth).toEqual({ name: 'auth' })
    expect(mocks.initializeApp).toHaveBeenCalledTimes(1)
    expect(modulo.firebase.db).toEqual({ name: 'db' })
    expect(modulo.firebase.storage).toEqual({ name: 'storage' })
  })

  it('falha com erro amigável ao acessar sem as variáveis de ambiente', async () => {
    // O Vite carrega o `.env.local` do desenvolvedor no `import.meta.env`;
    // zerar as chaves garante o cenário "projeto ainda não configurado".
    for (const chave of Object.keys(envValido)) {
      vi.stubEnv(chave, '')
    }
    const modulo = await importarModulo()

    expect(() => modulo.firebase.db).toThrow(/Configuração do Firebase incompleta/)
    expect(mocks.initializeApp).not.toHaveBeenCalled()
  })
})
