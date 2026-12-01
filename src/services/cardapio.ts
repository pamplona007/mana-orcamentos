export type CategoriaSabor = 'salgada' | 'doce' | 'premium'

/**
 * Marcador usado nos textos dos planos para a contagem de sabores. Ele é
 * substituído em tempo de render pela contagem derivada do cardápio
 * (`contarSabores`), de modo que nenhum número fique escrito à mão.
 */
export const SABORES_PLACEHOLDER = '{{sabores}}'

export type Sabor = {
  nome: string
  categoria: CategoriaSabor
}

export const SABORES: readonly Sabor[] = [
  { nome: 'Calabresa', categoria: 'salgada' },
  { nome: 'Marguerita', categoria: 'salgada' },
  { nome: 'Mussarela', categoria: 'salgada' },
  { nome: 'Dois queijos', categoria: 'salgada' },
  { nome: 'Três queijos', categoria: 'salgada' },
  { nome: 'Portuguesa', categoria: 'salgada' },
  { nome: 'Carne de sol', categoria: 'salgada' },
  { nome: 'Frango', categoria: 'salgada' },
  { nome: 'Frango c/ catupiry', categoria: 'salgada' },
  { nome: 'Frango c/ bacon', categoria: 'salgada' },
  { nome: 'Bacon c/ alho frito', categoria: 'salgada' },
  { nome: 'Bacon c/ alho poró', categoria: 'salgada' },
  { nome: 'Bacon c/ catupiry', categoria: 'salgada' },
  { nome: 'Lombinho canadense', categoria: 'salgada' },
  { nome: 'Lombo c/ catupiry', categoria: 'salgada' },
  { nome: 'Lombo c/ geleia de pimenta', categoria: 'salgada' },
  { nome: 'Carne seca c/ catupiry', categoria: 'salgada' },
  { nome: 'Pepperoni c/ catupiry', categoria: 'salgada' },
  { nome: 'Pepperoni', categoria: 'salgada' },
  { nome: 'Hot pepperoni', categoria: 'salgada' },
  { nome: 'Napolitana', categoria: 'salgada' },
  { nome: 'Chocolate c/ avelã', categoria: 'doce' },
  { nome: 'Chocolate c/ M&Ms', categoria: 'doce' },
  { nome: 'Banana c/ canela', categoria: 'doce' },
  { nome: 'Banana caramelizada', categoria: 'doce' },
  { nome: 'Banoffe', categoria: 'doce' },
  { nome: 'Dueto', categoria: 'doce' },
  { nome: 'Marguerita premium (búfala)', categoria: 'premium' },
  { nome: 'Pepperoni premium (búfala)', categoria: 'premium' },
  { nome: '4 queijos c/ melaço', categoria: 'premium' },
  { nome: 'Brie c/ geleia de pimenta', categoria: 'premium' },
  { nome: 'Mortadela italiana c/ burrata', categoria: 'premium' },
  { nome: 'Rúcula c/ Parma', categoria: 'premium' },
  { nome: 'Caprese c/ azeitonas pretas', categoria: 'premium' },
  { nome: 'Copa lombo c/ Brie', categoria: 'premium' },
] as const

function porCategoria(categoria: CategoriaSabor): readonly string[] {
  return SABORES.filter((sabor) => sabor.categoria === categoria).map(
    (sabor) => sabor.nome,
  )
}

export const SABORES_SALGADOS = porCategoria('salgada')
export const SABORES_DOCES = porCategoria('doce')
export const SABORES_PREMIUM = porCategoria('premium')
