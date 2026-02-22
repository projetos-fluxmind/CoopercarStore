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
        const status = searchParams.get('status');
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '20');

        let where = 'WHERE 1=1';
        const params: any[] = [];
        if (status) { where += ' AND f.status=?'; params.push(status); }

        const fornecedores = db.prepare(`
      SELECT f.* FROM fornecedores f ${where} ORDER BY f.razao_social LIMIT ? OFFSET ?
    `).all(...params, limit, (page - 1) * limit);

        return successResponse({ fornecedores });
    } catch {
        return errorResponse('Erro ao buscar fornecedores', 500);
    }
}

export async function POST(req: NextRequest) {
    const user = requireAuth(req, ['gestor']);
    if (!user) return unauthorizedResponse();

    try {
        const db = getDb();
        const body = await req.json();
        const { razao_social, nome_fantasia, cnpj, inscricao_estadual, endereco, contato, telefone, email, categorias_fornecidas, observacoes } = body;

        if (!razao_social || !cnpj) return errorResponse('Razão social e CNPJ são obrigatórios');

        const result = db.prepare(`
      INSERT INTO fornecedores (razao_social, nome_fantasia, cnpj, inscricao_estadual, endereco, contato, telefone, email, categorias_fornecidas, observacoes, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ativo')
    `).run(razao_social, nome_fantasia, cnpj, inscricao_estadual, endereco, contato, telefone, email, JSON.stringify(categorias_fornecidas || []), observacoes);

        return successResponse({ id: result.lastInsertRowid }, 201);
    } catch (error: any) {
        if (error.message?.includes('UNIQUE')) return errorResponse('CNPJ já cadastrado');
        return errorResponse('Erro ao cadastrar fornecedor', 500);
    }
}
