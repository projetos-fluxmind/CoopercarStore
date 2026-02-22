import { NextRequest } from 'next/server';
import { getDb } from '@/lib/database';
import { requireAuth } from '@/lib/auth';
import { successResponse, errorResponse, unauthorizedResponse } from '@/lib/responses';

export async function GET(req: NextRequest) {
  const user = requireAuth(req, ['gestor']);
  if (!user) return unauthorizedResponse();

  try {
    const db = getDb();
    const { searchParams } = new URL(req.url);
    const periodo = searchParams.get('periodo') || 'mes';

    let dateFilter = '';
    const now = new Date();
    if (periodo === 'hoje') dateFilter = `AND date(v.created_at) = date('now')`;
    else if (periodo === 'semana') dateFilter = `AND v.created_at >= datetime('now', '-7 days')`;
    else if (periodo === 'mes') dateFilter = `AND strftime('%Y-%m', v.created_at) = strftime('%Y-%m', 'now')`;
    else if (periodo === 'trimestre') dateFilter = `AND v.created_at >= datetime('now', '-90 days')`;
    else if (periodo === 'ano') dateFilter = `AND strftime('%Y', v.created_at) = strftime('%Y', 'now')`;
    else {
      const inicio = searchParams.get('inicio');
      const fim = searchParams.get('fim');
      if (inicio && fim) dateFilter = `AND date(v.created_at) BETWEEN '${inicio}' AND '${fim}'`;
    }

    // Cards summary
    const fatTotal = db.prepare(`SELECT COALESCE(SUM(valor_total),0) as total, COUNT(*) as qtd FROM vendas v WHERE status='concluida' ${dateFilter}`).get() as any;
    const fatMesAnterior = db.prepare(`SELECT COALESCE(SUM(valor_total),0) as total FROM vendas WHERE status='concluida' AND strftime('%Y-%m', created_at) = strftime('%Y-%m', 'now', '-1 month')`).get() as any;
    const ticketMedio = fatTotal.qtd > 0 ? fatTotal.total / fatTotal.qtd : 0;
    const ticketAnterior = db.prepare(`SELECT COALESCE(AVG(valor_total),0) as avg FROM vendas WHERE status='concluida' AND strftime('%Y-%m', created_at) = strftime('%Y-%m', 'now', '-1 month')`).get() as any;

    const lojasAtivas = db.prepare("SELECT COUNT(*) as cnt FROM lojas WHERE status='ativa'").get() as any;
    const vendedoresAtivos = db.prepare("SELECT COUNT(*) as cnt FROM usuarios WHERE status='ativo' AND perfil IN ('vendedor','gerente')").get() as any;

    const estoqueCritico = db.prepare(`SELECT COUNT(*) as cnt FROM estoque WHERE quantidade_atual <= quantidade_minima`).get() as any;

    const mesAnteriorTotal = fatMesAnterior.total || 0;
    const variacaoFat = mesAnteriorTotal > 0 ? ((fatTotal.total - mesAnteriorTotal) / mesAnteriorTotal) * 100 : 0;
    const variacaoTicket = ticketAnterior.avg > 0 ? ((ticketMedio - ticketAnterior.avg) / ticketAnterior.avg) * 100 : 0;

    // Faturamento por loja
    const fatPorLoja = db.prepare(`
            SELECT l.nome as loja,
                   COALESCE(SUM(v.valor_total),0) as total
            FROM lojas l
            LEFT JOIN vendas v ON l.id = v.loja_id AND v.status='concluida' ${dateFilter}
            WHERE l.status='ativa'
            GROUP BY l.id
            ORDER BY total DESC
        `).all();

    // Vendas por categoria
    const vendasPorCategoria = db.prepare(`
            SELECT c.nome as categoria, 
                   COALESCE(SUM(iv.subtotal),0) as total
            FROM categorias c
            LEFT JOIN produtos p ON p.categoria_id = c.id
            LEFT JOIN itens_venda iv ON iv.produto_id = p.id
            LEFT JOIN vendas v ON iv.venda_id = v.id AND v.status='concluida' ${dateFilter}
            GROUP BY c.id
            ORDER BY total DESC
        `).all();

    // Evolução (simplificado para o gráfico de linha)
    const evolucaoFaturamento = db.prepare(`
            SELECT strftime('%m/%Y', v.created_at) as mes,
                   COALESCE(SUM(v.valor_total),0) as total
            FROM vendas v
            WHERE v.status='concluida' AND v.created_at >= datetime('now', '-12 months')
            GROUP BY mes
            ORDER BY v.created_at ASC
        `).all();

    // Top Vendedores
    const topVendedores = db.prepare(`
            SELECT u.nome as vendedor, l.nome as loja,
                   COUNT(v.id) as qtd,
                   (COALESCE(SUM(v.valor_total),0) / NULLIF(u.meta_mensal, 0)) * 100 as percentual_meta,
                   COALESCE(SUM(v.valor_total),0) as valor
            FROM usuarios u
            JOIN vendas v ON u.id = v.vendedor_id AND v.status='concluida' ${dateFilter}
            JOIN lojas l ON u.loja_id = l.id
            GROUP BY u.id
            ORDER BY valor DESC
            LIMIT 5
        `).all();

    // Top Produtos
    const topProdutos = db.prepare(`
            SELECT p.nome, c.nome as categoria,
                   SUM(iv.quantidade) as qtd,
                   SUM(iv.subtotal) as valor
            FROM itens_venda iv
            JOIN produtos p ON iv.produto_id = p.id
            JOIN categorias c ON p.categoria_id = c.id
            JOIN vendas v ON iv.venda_id = v.id AND v.status='concluida' ${dateFilter}
            GROUP BY p.id
            ORDER BY qtd DESC
            LIMIT 5
        `).all();

    // Alertas
    const alertas = db.prepare(`
            SELECT 'Estoque baixo: ' || p.nome || ' (' || l.nome || ')' as mensagem,
                   datetime('now') as data,
                   'baixo_estoque' as tipo
            FROM estoque e
            JOIN produtos p ON e.produto_id = p.id
            JOIN lojas l ON e.loja_id = l.id
            WHERE e.quantidade_atual <= e.quantidade_minima
            ORDER BY e.quantidade_atual ASC
            LIMIT 5
        `).all();

    return successResponse({
      kpis: [
        { label: 'Faturamento Total', valor: fatTotal.total, variacao: variacaoFat, monetario: true },
        { label: 'Volume de Vendas', valor: fatTotal.qtd, variacao: 0, monetario: false },
        { label: 'Unidades Ativas', valor: lojasAtivas.cnt, variacao: 0, monetario: false },
        { label: 'Equipe Ativa', valor: vendedoresAtivos.cnt, variacao: 0, monetario: false },
        { label: 'Ticket Médio', valor: ticketMedio, variacao: variacaoTicket, monetario: true }
      ],
      faturamentoPorLoja: fatPorLoja,
      vendasPorCategoria,
      evolucaoFaturamento,
      topVendedores: topVendedores.map((v: any) => ({ ...v, percentual_meta: v.percentual_meta || 0 })),
      topProdutos,
      alertas
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    return errorResponse('Erro ao carregar dashboard', 500);
  }
}
