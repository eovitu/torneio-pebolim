/**
 * No mata-mata a partida não pode terminar empatada (§37).
 *
 * Durante o gol de ouro o placar está empatado, e quem encerra a partida é o
 * próximo gol. O botão "Encerrar" não pode aparecer nesse estado.
 */

import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ThemeProvider } from 'styled-components'
import { computeMatchScore } from '@pebolim/domain'
import { theme } from '../design-system/theme'
import Partida from './Partida'

const estado = vi.hoisted(() => ({ status: 'LIVE' }))

vi.mock('../lib/supabase', () => ({ supabase: {} }))
vi.mock('../auth/useAuth', () => ({ useAuth: () => ({ user: { id: 'juiz' } }) }))
vi.mock('../auth/usePapeis', () => ({ usePapeis: () => ({ ehAdmin: false }) }))
vi.mock('../partida/useRelogioServidor', () => ({
  useRelogioServidor: () => ({ agora: () => 0, pronto: true }),
}))
vi.mock('../partida/useRodizio', () => ({ useRodizio: () => ({ sugestao: null }) }))
vi.mock('../components/Navegacao', () => ({ Navegacao: () => null }))
vi.mock('../partida/usePartida', () => ({
  usePartida: () => ({
    carregando: false,
    erro: null,
    recarregar: () => Promise.resolve(),
    sincronizado: true,
    dados: {
      partida: {
        id: 'p1',
        tournament_id: 't1',
        label: 'Semifinal',
        phase_kind: 'KNOCKOUT',
        status: estado.status,
        arbitro_user_id: 'juiz',
        started_at: null,
        paused_at: null,
        finished_at: null,
        accumulated_paused_ms: 0,
      },
      equipeA: { id: 'a', nome: 'Time A' },
      equipeB: { id: 'b', nome: 'Time B' },
      escalacao: [],
      placar: computeMatchScore('a', 'b', []),
      linhasDeEvento: [],
      termino: { condicao: 'TEMPO', golsParaVencer: null },
    },
  }),
}))

function montar(status: string) {
  estado.status = status
  render(
    <ThemeProvider theme={theme}>
      <MemoryRouter>
        <Partida />
      </MemoryRouter>
    </ThemeProvider>,
  )
}

afterEach(cleanup)

describe('botão Encerrar no mata-mata', () => {
  it('aparece com a partida em andamento', () => {
    montar('LIVE')
    expect(screen.getByRole('button', { name: /encerrar/i })).toBeTruthy()
  })

  it('não aparece no gol de ouro com o placar empatado', () => {
    montar('GOLDEN_GOAL')
    expect(screen.getByRole('button', { name: /pausar/i })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /encerrar/i })).toBeNull()
  })
})
