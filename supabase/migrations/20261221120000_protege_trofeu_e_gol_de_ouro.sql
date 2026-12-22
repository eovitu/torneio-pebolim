-- =============================================================================
-- DOIS AJUSTES DE SEGURANÇA
--
-- 1. `conceder_trofeu_artilheiro` apaga e recria o troféu de artilheiro, e
--    qualquer conta logada podia chamá-la, em qualquer torneio e antes do fim.
--    Quem precisa dela é só o gatilho de encerramento do torneio, que roda como
--    dono da função e não depende desta permissão. O mesmo vale para as funções
--    que avançam a chave e concedem o pódio: só outras funções as chamam.
--
-- 2. Encerrar duas vezes uma partida de mata-mata empatada pulava o gol de ouro:
--    a primeira chamada abria o gol de ouro e a segunda finalizava o empate.
--    Só o bloco de GOLDEN_GOAL mudou em relação a 20260827100000. O gol de ouro
--    continua encerrando a partida por `registrar_gol`.
-- =============================================================================

revoke execute on function conceder_trofeu_artilheiro(uuid) from public, anon, authenticated;
revoke execute on function conceder_trofeus(uuid)           from public, anon, authenticated;
revoke execute on function avancar_mata_mata(uuid)          from public, anon, authenticated;
revoke execute on function avancar_eliminacao_dupla(uuid)   from public, anon, authenticated;

create or replace function encerrar_partida(p_match_id uuid) returns matches
language plpgsql security definer set search_path = public as $$
declare m matches%rowtype; agora timestamptz := now(); a integer; b integer; destino match_status;
begin
  select * into m from matches where id = p_match_id for update;
  if m.status not in ('LIVE','PAUSED','GOLDEN_GOAL') then
    raise exception 'transição de partida inválida: % → FINISHED', m.status;
  end if;
  if not is_operador_da_partida(p_match_id, auth.uid()) then
    raise exception 'sem permissão para encerrar esta partida';
  end if;

  select gf_a, gf_b into a, b from placar_partida(p_match_id);

  if m.status = 'GOLDEN_GOAL' then
    if a = b then
      raise exception 'a partida está empatada: no gol de ouro, quem encerra é o próximo gol';
    end if;
    destino := 'FINISHED';
  elsif m.phase_kind in ('KNOCKOUT','DOUBLE_ELIMINATION') and a = b then
    destino := 'GOLDEN_GOAL';
  else
    destino := 'FINISHED';
  end if;

  if destino = 'GOLDEN_GOAL' then
    update matches set status = 'GOLDEN_GOAL', status_antes_pausa = null,
           paused_at = null, updated_at = agora
     where id = p_match_id returning * into m;
    insert into match_events (match_id, type, clock_ms, created_by)
    values (p_match_id, 'GOLDEN_GOAL_STARTED', coalesce(elapsed_ms(m, agora), 0), auth.uid());
  else
    insert into match_events (match_id, type, clock_ms, created_by)
    values (p_match_id, 'MATCH_FINISHED', coalesce(elapsed_ms(m, agora), 0), auth.uid());
    update matches set status = 'FINISHED', finished_at = agora,
           status_antes_pausa = null, paused_at = null, updated_at = agora
     where id = p_match_id returning * into m;

    if m.slot is not null then
      if m.phase_kind = 'DOUBLE_ELIMINATION' then
        perform avancar_eliminacao_dupla(m.phase_id);
      elsif m.phase_kind = 'KNOCKOUT' then
        perform avancar_mata_mata(m.phase_id);
      end if;
    end if;

    -- Era a última partida dos grupos? Então a fase acabou, e o mata-mata começa.
    if m.phase_kind = 'GROUP' then
      perform encerrar_fase_se_completa(m.phase_id);
    end if;
  end if;
  return m;
end $$;
