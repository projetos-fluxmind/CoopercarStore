import { NextRequest } from 'next/server';
import { getDb } from '@/lib/database';
import { requireAuth } from '@/lib/auth';
import { successResponse, errorResponse, unauthorizedResponse } from '@/lib/responses';
import bcrypt from 'bcryptjs';

export async function GET(req: NextRequest) {
    const user = requireAuth(req, ['gestor', 'gerente']);
    if (!user) return unauthorizedResponse();

    try {
        const db = getDb();
        const { searchParams } = new URL(req.url);
        const lojaId = user.perfil === 'gerente' ? user.lojaId : searchParams.get('loja_id');
        const status = searchParams.get('status');
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '20');
        const mesAtual = new Date().toISOString().substring(0, 7);

        let where = "WHERE u.perfil != 'gestor'";
        const params: any[] = [];
        if (lojaId) { where += ' AND u.loja_id = ?'; params.push(lojaId); }
        if (status) { where += ' AND u.status = ?'; params.push(status); }

        const vendedores = db.prepare(`
      SELECT u.*, l.nome as loja_nome, l.endereco_cidade,
             COALESCE(vm.valor_mes, 0) as valor_mes,
             COALESCE(vm.qtd_mes, 0) as qtd_mes,
             CASE WHEN u.meta_mensal > 0 THEN MIN(100, COALESCE(vm.valor_mes,0)/u.meta_mensal*100) ELSE 0 END as pct_meta
      FROM usuarios u
      LEFT JOIN lojas l ON u.loja_id = l.id
      LEFT JOIN (
        SELECT vendedor_id, SUM(valor_total) as valor_mes, COUNT(*) as qtd_mes
        FROM vendas WHERE status='concluida' AND strftime('%Y-%m',created_at)=?
        GROUP BY vendedor_id
      ) vm ON u.id = vm.vendedor_id
      ${where}
      ORDER BY valor_mes DESC
      LIMIT ? OFFSET ?
    `).all(mesAtual, ...params, limit, (page - 1) * limit);

        const total = (db.prepare(`SELECT COUNT(*) as cnt FROM usuarios u ${where}`).get(...params) as any).cnt;
        return successResponse({ vendedores, total, page, limit });
    } catch {
        return errorResponse('Erro ao buscar vendedores', 500);
    }
}

export async function POST(req: NextRequest) {
    const user = requireAuth(req, ['gestor']);
    if (!user) return unauthorizedResponse();

    try {
        const db = getDb();
        const body = await req.json();
        const { nome, cpf, email, senha, telefone, perfil, loja_id, meta_mensal } = body;

        if (!nome || !email || !senha || !perfil) return errorResponse('Campos obrigatórios faltando');
        if (!['gestor', 'gerente', 'vendedor'].includes(perfil)) return errorResponse('Perfil inválido');

        const hash = bcrypt.hashSync(senha, 10);
        const result = db.prepare(`
      INSERT INTO usuarios (nome, cpf, email, senha_hash, telefone, perfil, loja_id, meta_mensal, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'ativo')
    `).run(nome, cpf, email, hash, telefone, perfil, loja_id || null, meta_mensal || 0);

        db.prepare(`INSERT INTO logs_auditoria (usuario_id, loja_id, acao, tabela_afetada, registro_id, dados_novos, ip_address, created_at) VALUES (?, ?, 'Usuário cadastrado', 'usuarios', ?, ?, ?, datetime('now'))`)
            .run(user.userId, user.lojaId, result.lastInsertRowid, JSON.stringify({ nome, email, perfil }), req.headers.get('x-forwarded-for') || '127.0.0.1');

        return successResponse({ id: result.lastInsertRowid }, 201);
    } catch (error: any) {
        if (error.message?.includes('UNIQUE')) return errorResponse('E-mail já cadastrado');
        return errorResponse('Erro ao cadastrar usuário', 500);
    }
}
