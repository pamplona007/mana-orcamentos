import { useEffect, useMemo, useState } from 'react'
import { prepararImagensPacotesParaPdf } from '@/services/ilhaImagens'
import type { Config } from '@/types/config'

type ConfigPreparada = {
  chave: string
  config: Config
}

function semImagensConfiguradas(config: Config): Config {
  return {
    ...config,
    pdf: { ...config.pdf, ilha: { ...config.pdf.ilha, imagens: {} } },
  }
}

/**
 * Config usada pelos documentos da Ilha. O primeiro render já sai **sem** as
 * URLs configuradas (arte padrão) e, quando o download/conversão termina, o PDF
 * é re-renderizado com as imagens do cliente em data URL. Assim uma URL
 * quebrada nunca chega ao `fetch` do react-pdf.
 */
export function useConfigParaPdfIlha(config: Config): Config {
  const chave = useMemo(() => JSON.stringify(config.pdf.ilha.imagens), [config.pdf.ilha.imagens])
  const [preparada, setPreparada] = useState<ConfigPreparada>(() => ({
    chave,
    config: semImagensConfiguradas(config),
  }))

  useEffect(() => {
    if (chave === '{}') return
    let ativo = true
    void prepararImagensPacotesParaPdf(config).then((resultado) => {
      if (ativo) setPreparada({ chave, config: resultado })
    })
    return () => {
      ativo = false
    }
  }, [chave, config])

  if (preparada.chave !== chave) return semImagensConfiguradas(config)
  return {
    ...config,
    pdf: {
      ...config.pdf,
      ilha: { ...config.pdf.ilha, imagens: preparada.config.pdf.ilha.imagens },
    },
  }
}
