import { NextRequest } from 'next/server';
import { getDb } from '@/lib/database';
import { requireAuth } from '@/lib/auth';
import { successResponse, errorResponse, unauthorizedResponse } from '@/lib/responses';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const user = requireAuth(req);
    if (!user) return unauthorizedResponse();
    const { id } = await params;

    try {
        const db = getDb();
        const produto = db.prepare(`
      SELECT p.*, c.nome as categoria_nome
      FROM produtos p
      LEFT JOIN categorias c ON p.categoria_id = c.id
      WHERE p.id = ?
    `).get(id) as any;

        if (!produto) return errorResponse('Produto não encontrado', 404);
        return successResponse(produto);
    } catch {
        return errorResponse('Erro ao buscar produto', 500);
    }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const user = requireAuth(req, ['gestor']);
    if (!user) return unauthorizedResponse();
    const { id } = await params;

    try {
        const db = getDb();
        const body = await req.json();
        const { nome, categoria_id, marca, descricao, especificacoes, preco_custo, preco_venda, estoque_minimo_padrao, status } = body;

        if (preco_venda < preco_custo) return errorResponse('Preço de venda não pode ser menor que o preço de custo');

        db.prepare(`
      UPDATE produtos SET nome=?, categoria_id=?, marca=?, descricao=?, especificacoes=?, preco_custo=?, preco_venda=?, estoque_minimo_padrao=?, status=?, updated_at=datetime('now')
      WHERE id=?
    `).run(nome, categoria_id, marca, descricao, JSON.stringify(especificacoes || {}), preco_custo, preco_venda, estoque_minimo_padrao, status, id);

        return successResponse({ message: 'Produto atualizado' });
    } catch {
        return errorResponse('Erro ao atualizar produto', 500);
    }
}
