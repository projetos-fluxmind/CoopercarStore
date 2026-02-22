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
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '50');
        const lojaId = searchParams.get('loja_id');
        const tipo = searchParams.get('tipo');
        const produtoId = searchParams.get('produto_id');
        const inicio = searchParams.get('inicio');
        const fim = searchParams.get('fim');

        let where = 'WHERE 1=1';
        const params: any[] = [];

        if (user.perfil !== 'gestor' && user.lojaId) { where += ' AND m.loja_id=?'; params.push(user.lojaId); }
        else if (lojaId) { where += ' AND m.loja_id=?'; params.push(lojaId); }
        if (tipo) { where += ' AND m.tipo=?'; params.push(tipo); }
        if (produtoId) { where += ' AND m.produto_id=?'; params.push(produtoId); }
        if (inicio) { where += ' AND date(m.created_at)>=?'; params.push(inicio); }
        if (fim) { where += ' AND date(m.created_at)<=?'; params.push(fim); }

        const movimentos = db.prepare(`
      SELECT m.*, p.nome as produto_nome, p.codigo_interno, l.nome as loja_nome, u.nome as usuario_nome
      FROM movimentacao_estoque m
      JOIN produtos p ON m.produto_id=p.id
      JOIN lojas l ON m.loja_id=l.id
      LEFT JOIN usuarios u ON m.usuario_id=u.id
      ${where}
      ORDER BY m.created_at DESC
      LIMIT ? OFFSET ?
    `).all(...params, limit, (page - 1) * limit);

        const total = (db.prepare(`SELECT COUNT(*) as cnt FROM movimentacao_estoque m ${where}`).get(...params) as any).cnt;
        return successResponse({ movimentos, total, page, limit });
    } catch {
        return errorResponse('Erro ao buscar movimentações', 500);
    }
}
