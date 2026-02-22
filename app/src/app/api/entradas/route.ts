import { NextRequest } from 'next/server';
import { getDb } from '@/lib/database';
import { requireAuth } from '@/lib/auth';
import { successResponse, errorResponse, unauthorizedResponse } from '@/lib/responses';

export async function POST(req: NextRequest) {
    const user = requireAuth(req, ['gestor']);
    if (!user) return unauthorizedResponse();

    try {
        const db = getDb();
        const body = await req.json();
        const { fornecedor_id, loja_id, numero_nf_fornecedor, itens, observacoes } = body;

        if (!loja_id || !itens?.length) return errorResponse('Dados incompletos');

        let valorTotal = 0;
        const entradaResult = db.prepare(`
      INSERT INTO entradas_mercadoria (fornecedor_id, loja_id, numero_nf_fornecedor, valor_total, usuario_id, observacoes, created_at)
      VALUES (?, ?, ?, 0, ?, ?, datetime('now'))
    `).run(fornecedor_id || null, loja_id, numero_nf_fornecedor, user.userId, observacoes);

        const entradaId = Number(entradaResult.lastInsertRowid);

        for (const item of itens) {
            const subtotal = item.quantidade * item.preco_custo_unitario;
            valorTotal += subtotal;

            db.prepare('INSERT INTO itens_entrada (entrada_id, produto_id, quantidade, preco_custo_unitario, subtotal) VALUES (?, ?, ?, ?, ?)')
                .run(entradaId, item.produto_id, item.quantidade, item.preco_custo_unitario, subtotal);

            const currentStock = db.prepare('SELECT quantidade_atual FROM estoque WHERE produto_id=? AND loja_id=?').get(item.produto_id, loja_id) as any;
            const novaQtd = (currentStock?.quantidade_atual || 0) + item.quantidade;

            db.prepare("INSERT OR IGNORE INTO estoque (produto_id, loja_id, quantidade_atual, quantidade_minima) VALUES (?,?,0,5)").run(item.produto_id, loja_id);
            db.prepare("UPDATE estoque SET quantidade_atual=?, updated_at=datetime('now') WHERE produto_id=? AND loja_id=?").run(novaQtd, item.produto_id, loja_id);

            db.prepare(`INSERT INTO movimentacao_estoque (produto_id, loja_id, tipo, quantidade, quantidade_anterior, quantidade_posterior, motivo, referencia_id, usuario_id, created_at) VALUES (?, ?, 'entrada', ?, ?, ?, 'Compra de fornecedor', ?, ?, datetime('now'))`)
                .run(item.produto_id, loja_id, item.quantidade, currentStock?.quantidade_atual || 0, novaQtd, entradaId, user.userId);
        }

        db.prepare('UPDATE entradas_mercadoria SET valor_total=? WHERE id=?').run(valorTotal, entradaId);

        db.prepare(`INSERT INTO logs_auditoria (usuario_id, loja_id, acao, tabela_afetada, registro_id, dados_novos, ip_address, created_at) VALUES (?, ?, 'Entrada de mercadoria', 'entradas_mercadoria', ?, ?, ?, datetime('now'))`)
            .run(user.userId, loja_id, entradaId, JSON.stringify({ fornecedor_id, itens_count: itens.length, valorTotal }), req.headers.get('x-forwarded-for') || '127.0.0.1');

        return successResponse({ id: entradaId, valorTotal }, 201);
    } catch (error) {
        console.error(error);
        return errorResponse('Erro ao registrar entrada', 500);
    }
}

export async function GET(req: NextRequest) {
    const user = requireAuth(req, ['gestor']);
    if (!user) return unauthorizedResponse();

    try {
        const db = getDb();
        const entradas = db.prepare(`
      SELECT em.*, f.razao_social as fornecedor_nome, l.nome as loja_nome, l.endereco_cidade, u.nome as usuario_nome
      FROM entradas_mercadoria em
      LEFT JOIN fornecedores f ON em.fornecedor_id=f.id
      JOIN lojas l ON em.loja_id=l.id
      LEFT JOIN usuarios u ON em.usuario_id=u.id
      ORDER BY em.created_at DESC LIMIT 50
    `).all();
        return successResponse(entradas);
    } catch {
        return errorResponse('Erro ao buscar entradas', 500);
    }
}
