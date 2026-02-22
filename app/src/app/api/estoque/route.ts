import { NextRequest } from 'next/server';
import { getDb } from '@/lib/database';
import { requireAuth } from '@/lib/auth';
import { successResponse, errorResponse, unauthorizedResponse } from '@/lib/responses';

export async function GET(req: NextRequest) {
    const user = requireAuth(req);
    if (!user) return unauthorizedResponse();

    try {
        const db = getDb();
        const { searchParams } = new URL(req.url);
        const view = searchParams.get('view') || 'produto'; // produto, loja, geral
        const lojaId = searchParams.get('loja_id');
        const produtoId = searchParams.get('produto_id');
        const categoriaId = searchParams.get('categoria_id');
        const status = searchParams.get('status');

        const effectiveLojaId = user.perfil !== 'gestor' ? user.lojaId : lojaId;

        if (view === 'produto' && produtoId) {
            const estoque = db.prepare(`
        SELECT e.*, l.nome as loja_nome, l.endereco_cidade, p.nome as produto_nome
        FROM estoque e JOIN lojas l ON e.loja_id=l.id JOIN produtos p ON e.produto_id=p.id
        WHERE e.produto_id=? AND l.status='ativa'
        ORDER BY l.nome
      `).all(produtoId);
            return successResponse(estoque);
        }

        let where = 'WHERE p.status=\'ativo\' AND l.status=\'ativa\'';
        const params: any[] = [];

        if (effectiveLojaId) { where += ' AND e.loja_id=?'; params.push(effectiveLojaId); }
        if (categoriaId) { where += ' AND p.categoria_id=?'; params.push(categoriaId); }

        if (status === 'esgotado') where += ' AND e.quantidade_atual = 0';
        else if (status === 'baixo') where += ' AND e.quantidade_atual > 0 AND e.quantidade_atual <= e.quantidade_minima';
        else if (status === 'ok') where += ' AND e.quantidade_atual > e.quantidade_minima';

        if (view === 'geral') {
            const search = searchParams.get('search');
            let prodQuery = `
                SELECT p.id, p.nome, p.codigo_interno as codigo, c.nome as categoria
                FROM produtos p JOIN categorias c ON p.categoria_id=c.id
                WHERE p.status='ativo'
            `;
            const prodParams: any[] = [];
            if (search) {
                prodQuery += " AND (p.nome LIKE ? OR p.codigo_interno LIKE ?)";
                prodParams.push(`%${search}%`, `%${search}%`);
            }
            prodQuery += " ORDER BY p.nome";

            const produtos = db.prepare(prodQuery).all(...prodParams) as any[];
            const lojas = db.prepare("SELECT id, nome FROM lojas WHERE status='ativa'").all() as any[];
            const estoqueAll = db.prepare("SELECT produto_id, loja_id, quantidade_atual FROM estoque").all() as any[];

            const joinedProdutos = produtos.map(p => {
                const pLojas: { [key: number]: number } = {};
                estoqueAll.filter(e => e.produto_id === p.id).forEach(e => {
                    pLojas[e.loja_id] = e.quantidade_atual;
                });
                return { ...p, lojas: pLojas };
            });

            return successResponse({ produtos: joinedProdutos, lojas });
        }

        const estoque = db.prepare(`
      SELECT e.*, p.nome as produto_nome, p.codigo_interno, p.preco_venda, p.preco_custo,
             c.nome as categoria_nome, c.icone, c.cor,
             l.nome as loja_nome, l.endereco_cidade,
             CASE WHEN e.quantidade_atual=0 THEN 'esgotado' WHEN e.quantidade_atual<=e.quantidade_minima THEN 'baixo' ELSE 'ok' END as estoque_status
      FROM estoque e
      JOIN produtos p ON e.produto_id=p.id
      JOIN categorias c ON p.categoria_id=c.id
      JOIN lojas l ON e.loja_id=l.id
      ${where}
      ORDER BY p.nome
    `).all(...params);

        return successResponse(estoque);
    } catch (error) {
        console.error(error);
        return errorResponse('Erro ao buscar estoque', 500);
    }
}

export async function POST(req: NextRequest) {
    const user = requireAuth(req, ['gestor']);
    if (!user) return unauthorizedResponse();

    try {
        const db = getDb();
        const body = await req.json();
        const { tipo, loja_id, produto_id, quantidade, motivo } = body;

        if (!tipo || !loja_id || !produto_id || !quantidade || !motivo) return errorResponse('Dados incompletos');

        const estoqueAtual = db.prepare('SELECT quantidade_atual FROM estoque WHERE produto_id=? AND loja_id=?').get(produto_id, loja_id) as any;
        const qtdAtual = estoqueAtual?.quantidade_atual || 0;

        let novaQtd = qtdAtual;
        if (tipo === 'ajuste') novaQtd = quantidade;
        else if (tipo === 'entrada') novaQtd = qtdAtual + quantidade;
        else if (tipo === 'saida') {
            if (qtdAtual < quantidade) return errorResponse('Quantidade insuficiente');
            novaQtd = qtdAtual - quantidade;
        }

        db.prepare("UPDATE estoque SET quantidade_atual=?, updated_at=datetime('now') WHERE produto_id=? AND loja_id=?").run(novaQtd, produto_id, loja_id);
        db.prepare(`INSERT INTO movimentacao_estoque (produto_id, loja_id, tipo, quantidade, quantidade_anterior, quantidade_posterior, motivo, usuario_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`)
            .run(produto_id, loja_id, tipo, Math.abs(novaQtd - qtdAtual), qtdAtual, novaQtd, motivo, user.userId);

        db.prepare(`INSERT INTO logs_auditoria (usuario_id, loja_id, acao, tabela_afetada, dados_novos, ip_address, created_at) VALUES (?, ?, 'Ajuste de estoque', 'estoque', ?, ?, datetime('now'))`)
            .run(user.userId, loja_id, JSON.stringify({ produto_id, qtdAnterior: qtdAtual, qtdNova: novaQtd, motivo }), req.headers.get('x-forwarded-for') || '127.0.0.1');

        return successResponse({ message: 'Estoque ajustado', qtdAnterior: qtdAtual, qtdNova: novaQtd });
    } catch {
        return errorResponse('Erro ao ajustar estoque', 500);
    }
}
