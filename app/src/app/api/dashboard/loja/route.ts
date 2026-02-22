import { NextRequest } from 'next/server';
import { getDb } from '@/lib/database';
import { requireAuth } from '@/lib/auth';
import { successResponse, errorResponse, unauthorizedResponse } from '@/lib/responses';

export async function GET(req: NextRequest) {
    const user = requireAuth(req);
    if (!user) return unauthorizedResponse();

    try {
        const db = getDb();
        const lojaId = user.perfil === 'gestor' ? new URL(req.url).searchParams.get('loja_id') : user.lojaId;

        const hoje = new Date().toISOString().split('T')[0];
        const mesAtual = hoje.substring(0, 7); // YYYY-MM

        // Vendas do dia
        const vendasHoje = db.prepare(`
      SELECT COALESCE(COUNT(*),0) as qtd, COALESCE(SUM(valor_total),0) as valor
      FROM vendas WHERE loja_id=? AND status='concluida' AND date(created_at)=?
    `).get(lojaId, hoje) as any;

        // Vendas do mês
        const vendasMes = db.prepare(`
      SELECT COALESCE(COUNT(*),0) as qtd, COALESCE(SUM(valor_total),0) as valor
      FROM vendas WHERE loja_id=? AND status='concluida' AND strftime('%Y-%m',created_at)=?
    `).get(lojaId, mesAtual) as any;

        // Meta do vendedor (se for vendedor)
        let metaVendedor = { meta: 0, realizado: 0, percentual: 0 };
        if (user.perfil === 'vendedor') {
            const vendedorData = db.prepare('SELECT meta_mensal FROM usuarios WHERE id=?').get(user.userId) as any;
            const realizadoMes = db.prepare(`SELECT COALESCE(SUM(valor_total),0) as valor FROM vendas WHERE vendedor_id=? AND status='concluida' AND strftime('%Y-%m',created_at)=?`).get(user.userId, mesAtual) as any;
            metaVendedor = {
                meta: vendedorData?.meta_mensal || 0,
                realizado: realizadoMes.valor,
                percentual: vendedorData?.meta_mensal > 0 ? Math.min(100, (realizadoMes.valor / vendedorData.meta_mensal) * 100) : 0,
            };
        }

        // Alertas de estoque baixo
        const alertasEstoque = db.prepare(`
      SELECT e.*, p.nome as produto_nome, p.codigo_interno
      FROM estoque e
      JOIN produtos p ON e.produto_id = p.id
      WHERE e.loja_id=? AND e.quantidade_atual <= e.quantidade_minima AND p.status='ativo'
      ORDER BY e.quantidade_atual ASC
    `).all(lojaId);

        // Últimas 10 vendas
        const ultimasVendas = db.prepare(`
      SELECT v.id, v.codigo_venda, v.cliente_nome, v.valor_total, v.created_at,
             u.nome as vendedor_nome,
             (SELECT COUNT(*) FROM itens_venda WHERE venda_id=v.id) as qtd_itens
      FROM vendas v
      JOIN usuarios u ON v.vendedor_id=u.id
      WHERE v.loja_id=? AND v.status='concluida'
      ORDER BY v.created_at DESC LIMIT 10
    `).all(lojaId);

        // Ranking vendedores (para gerente)
        let rankingVendedores = [];
        if (user.perfil === 'gerente' || user.perfil === 'gestor') {
            rankingVendedores = db.prepare(`
        SELECT u.id, u.nome, u.meta_mensal,
               COALESCE(SUM(v.valor_total),0) as valor_total,
               COUNT(v.id) as qtd_vendas,
               CASE WHEN u.meta_mensal > 0 THEN MIN(100, (COALESCE(SUM(v.valor_total),0) / u.meta_mensal) * 100) ELSE 0 END as percentual_meta
        FROM usuarios u
        LEFT JOIN vendas v ON u.id=v.vendedor_id AND v.status='concluida' AND strftime('%Y-%m',v.created_at)=?
        WHERE u.loja_id=? AND u.status='ativo' AND u.perfil IN ('vendedor','gerente')
        GROUP BY u.id
        ORDER BY valor_total DESC
      `).all(mesAtual, lojaId) as any[];
        }

        return successResponse({
            vendasHoje, vendasMes, metaVendedor, alertasEstoque, ultimasVendas, rankingVendedores
        });
    } catch (error) {
        console.error(error);
        return errorResponse('Erro ao carregar dashboard', 500);
    }
}
