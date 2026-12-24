import { supabase } from '../lib/supabase';
import type { TipoDeDesenho } from './desenhosDaHm079';
import { LICAO_DO_DESENHO, TIPOS_DE_DESENHO, type Entrega, type MedidasDoRosto } from './bancaDaHm079';

/*
 * O que a banca da HM079 lê do banco: a última entrega de cada desenho do
 * módulo 5.
 *
 * Mora fora da tela para a trava que clica entregar os desenhos sem banco, e
 * fora de `bancaDaHm079.ts` para as contas não arrastarem o cliente do
 * Supabase. A entrega é o evento de conclusão da lição — "lição vencida é um
 * evento" —, e a mais recente vale: quem refez o cartaz leva o de agora.
 */

export type Entregas = Partial<Record<TipoDeDesenho, Entrega>>;

/** A última entrega de cada desenho, lida dos eventos de conclusão. */
export async function carregarEntregasDoBanco(userId: string): Promise<Entregas> {
  const { data, error } = await supabase
    .from('activity_events')
    .select('metadata, created_at')
    .eq('user_id', userId)
    .eq('event_type', 'image_create_completed')
    .order('created_at', { ascending: false })
    .limit(60);
  if (error) throw error;
  const porLicao = new Map(TIPOS_DE_DESENHO.map(t => [LICAO_DO_DESENHO[t], t] as const));
  const entregas: Entregas = {};
  for (const e of data ?? []) {
    const m = e.metadata as Record<string, unknown> | null;
    const tipo = typeof m?.lessonCode === 'string' ? porLicao.get(m.lessonCode) : undefined;
    if (!tipo || entregas[tipo]) continue;
    const medidas = m?.medidas as Partial<MedidasDoRosto> | undefined;
    if (typeof m?.svg === 'string' && m.svg) entregas[tipo] = { tipo, svg: m.svg };
    else if (typeof medidas?.cores === 'number' && typeof medidas.caminhos === 'number') {
      entregas[tipo] = { tipo, medidas: { cores: medidas.cores, caminhos: medidas.caminhos } };
    }
  }
  return entregas;
}
