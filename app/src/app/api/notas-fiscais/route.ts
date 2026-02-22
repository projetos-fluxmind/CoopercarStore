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
        const lojaId = searchParams.get('loja_id');
        const status = searchParams.get('status');
        const search = searchParams.get('search');

        let where = 'WHERE 1=1';
        const params: any[] = [];

        if (user.perfil !== 'gestor') {
            where += ' AND nf.loja_id = ?';
            params.push(user.lojaId);
        } else if (lojaId) {
            where += ' AND nf.loja_id = ?';
            params.push(lojaId);
        }

        if (status) {
            where += ' AND nf.status = ?';
            params.push(status);
        }

        if (search) {
            where += ' AND (nf.numero_nf LIKE ? OR nf.chave_acesso LIKE ?)';
            params.push(`%${search}%`, `%${search}%`);
        }

        const nfs = db.prepare(`
            SELECT nf.*, l.nome as loja_nome, v.codigo_venda, v.cliente_nome
            FROM notas_fiscais nf
            JOIN lojas l ON nf.loja_id = l.id
            JOIN vendas v ON nf.venda_id = v.id
            ${where}
            ORDER BY nf.created_at DESC
        `).all(...params);

        return successResponse(nfs);
    } catch (error) {
        console.error(error);
        return errorResponse('Erro ao buscar notas fiscais', 500);
    }
}
