/**
 * Ajusta o título da aba a cada troca de rota.
 *
 * Sem isto, todas as telas ficam com o título do index.html: o histórico do
 * navegador e os resultados de busca mostram várias páginas com o mesmo nome.
 */

import { useEffect } from 'react'
import { matchPath, useLocation } from 'react-router-dom'

const TITULO_INICIAL = 'Torneio de Pebolim: placar ao vivo, tabela e artilharia'

const TITULOS: readonly (readonly [string, string])[] = [
  ['/home', 'Central do campeonato'],
  ['/login', 'Entrar'],
  ['/register', 'Criar conta'],
  ['/tournaments', 'Torneios'],
  ['/tournaments/:id', 'Torneio'],
  ['/teams', 'Times'],
  ['/teams/:id', 'Time'],
  ['/clubs/:id', 'Clube'],
  ['/matches', 'Partidas'],
  ['/matches/:id', 'Partida'],
  ['/players/:id', 'Jogador'],
  ['/profile', 'Meu perfil'],
  ['/rules', 'Regras oficiais do pebolim'],
  ['/admin/*', 'Administração'],
]

export function TituloDaPagina() {
  const { pathname } = useLocation()

  useEffect(() => {
    if (pathname === '/') {
      document.title = TITULO_INICIAL
      return
    }
    const titulo = TITULOS.find(([rota]) => matchPath(rota, pathname))?.[1]
    document.title = `${titulo ?? 'Página não encontrada'} | Torneio Pebolim`
  }, [pathname])

  return null
}
