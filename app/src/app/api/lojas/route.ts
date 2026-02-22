import { NextRequest } from 'next/server';
import { getDb } from '@/lib/database';
import { requireAuth } from '@/lib/auth';
import { successResponse, errorResponse, unauthorizedResponse } from '@/lib/responses';

// GET all lojas or specific
export async function GET(req: NextRequest) {
    const user = requireAuth(req);
    if (!user) return unauthorizedResponse();

    try {
        const db = getDb();
        const lojas = db.prepare(`
      SELECT l.*, u.nome as gerente_nome
      FROM lojas l
      LEFT JOIN usuarios u ON l.gerente_id = u.id
      ${user.perfil !== 'gestor' ? 'WHERE l.status = \'ativa\'' : ''}
      ORDER BY l.nome
    `).all();

        return successResponse(lojas);
    } catch {
        return errorResponse('Erro ao buscar lojas', 500);
    }
}

export async function POST(req: NextRequest) {
    const user = requireAuth(req, ['gestor']);
    if (!user) return unauthorizedResponse();

    try {
        const db = getDb();
        const body = await req.json();
        const { nome, cnpj, inscricao_estadual, endereco_cep, endereco_rua, endereco_numero, endereco_complemento, endereco_bairro, endereco_cidade, endereco_estado, telefone, email, gerente_id } = body;

        if (!nome || !cnpj || !endereco_cidade || !endereco_estado) return errorResponse('Campos obrigatórios faltando');

        const result = db.prepare(`
      INSERT INTO lojas (nome, cnpj, inscricao_estadual, endereco_cep, endereco_rua, endereco_numero, endereco_complemento, endereco_bairro, endereco_cidade, endereco_estado, telefone, email, gerente_id, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ativa')
    `).run(nome, cnpj, inscricao_estadual, endereco_cep, endereco_rua, endereco_numero, endereco_complemento, endereco_bairro, endereco_cidade, endereco_estado, telefone, email, gerente_id || null);

        // Create estoque for all products
        const produtos = db.prepare("SELECT id, estoque_minimo_padrao FROM produtos WHERE status='ativo'").all() as any[];
        for (const p of produtos) {
            db.prepare('INSERT OR IGNORE INTO estoque (produto_id, loja_id, quantidade_atual, quantidade_minima) VALUES (?, ?, 0, ?)').run(p.id, result.lastInsertRowid, p.estoque_minimo_padrao);
        }

        db.prepare(`INSERT INTO logs_auditoria (usuario_id, acao, tabela_afetada, registro_id, dados_novos, ip_address, created_at) VALUES (?, 'Loja cadastrada', 'lojas', ?, ?, ?, datetime('now'))`)
            .run(user.userId, result.lastInsertRowid, JSON.stringify(body), req.headers.get('x-forwarded-for') || '127.0.0.1');

        return successResponse({ id: result.lastInsertRowid }, 201);
    } catch (error: any) {
        if (error.message?.includes('UNIQUE')) return errorResponse('CNPJ já cadastrado');
        return errorResponse('Erro ao cadastrar loja', 500);
    }
}
