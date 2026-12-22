import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { TituloDaPagina } from './TituloDaPagina'

describe('TituloDaPagina', () => {
  it.each([
    ['/', 'Torneio de Pebolim: placar ao vivo, tabela e artilharia'],
    ['/rules', 'Regras oficiais do pebolim | Torneio Pebolim'],
    ['/matches/123', 'Partida | Torneio Pebolim'],
    ['/admin/users', 'Administração | Torneio Pebolim'],
    ['/nao-existe', 'Página não encontrada | Torneio Pebolim'],
  ])('em %s mostra "%s"', (rota, titulo) => {
    render(
      <MemoryRouter initialEntries={[rota]}>
        <TituloDaPagina />
      </MemoryRouter>,
    )

    expect(document.title).toBe(titulo)
  })
})
