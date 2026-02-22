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
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '50');
        const tipo = searchParams.get('tipo');
        const lojaId = searchParams.get('loja_id');
        const usuarioId = searchParams.get('usuario_id');
        const inicio = searchParams.get('inicio');
        const fim = searchParams.get('fim');

        let where = 'WHERE 1=1';
        const params: any[] = [];
        if (lojaId) { where += ' AND l.loja_id=?'; params.push(lojaId); }
        if (tipo) { where += ' AND l.acao LIKE ?'; params.push(`%${tipo}%`); }
        if (usuarioId) { where += ' AND l.usuario_id=?'; params.push(usuarioId); }
        if (inicio) { where += ' AND date(l.created_at)>=?'; params.push(inicio); }
        if (fim) { where += ' AND date(l.created_at)<=?'; params.push(fim); }

        const logs = db.prepare(`
      SELECT l.*, u.nome as usuario_nome, lo.nome as loja_nome
      FROM logs_auditoria l
      LEFT JOIN usuarios u ON l.usuario_id=u.id
      LEFT JOIN lojas lo ON l.loja_id=lo.id
      ${where}
      ORDER BY l.created_at DESC LIMIT ? OFFSET ?
    `).all(...params, limit, (page - 1) * limit);

        const total = (db.prepare(`SELECT COUNT(*) as cnt FROM logs_auditoria l ${where}`).get(...params) as any).cnt;
        return successResponse({ logs, total, page, limit });
    } catch {
        return errorResponse('Erro ao buscar logs', 500);
    }
}
