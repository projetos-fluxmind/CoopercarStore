import { NextRequest } from 'next/server';
import { getDb } from '@/lib/database';
import { requireAuth } from '@/lib/auth';
import { successResponse, errorResponse, unauthorizedResponse } from '@/lib/responses';
import bcrypt from 'bcryptjs';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const user = requireAuth(req, ['gestor', 'gerente']);
    if (!user) return unauthorizedResponse();
    const { id } = await params;

    try {
        const db = getDb();
        const vendedor = db.prepare(`
      SELECT u.*, l.nome as loja_nome, l.endereco_cidade
      FROM usuarios u LEFT JOIN lojas l ON u.loja_id=l.id WHERE u.id=?
    `).get(id) as any;
        if (!vendedor) return errorResponse('Usuário não encontrado', 404);

        const mesAtual = new Date().toISOString().substring(0, 7);
        const stats = db.prepare(`SELECT COALESCE(SUM(valor_total),0) as total, COUNT(*) as qtd FROM vendas WHERE vendedor_id=? AND status='concluida' AND strftime('%Y-%m',created_at)=?`).get(id, mesAtual) as any;

        // 6 months evolution
        const evolucao6m = db.prepare(`
      SELECT strftime('%Y-%m',created_at) as mes, COALESCE(SUM(valor_total),0) as valor, COUNT(*) as qtd
      FROM vendas WHERE vendedor_id=? AND status='concluida' AND created_at >= datetime('now','-6 months')
      GROUP BY mes ORDER BY mes
    `).all(id);

        // Top 5 products
        const top5 = db.prepare(`
      SELECT p.nome, SUM(iv.quantidade) as qtd, SUM(iv.subtotal) as valor
      FROM itens_venda iv JOIN produtos p ON iv.produto_id=p.id JOIN vendas v ON iv.venda_id=v.id
      WHERE v.vendedor_id=? AND v.status='concluida'
      GROUP BY p.id ORDER BY qtd DESC LIMIT 5
    `).all(id);

        return successResponse({ ...vendedor, senha_hash: undefined, stats, evolucao6m, top5 });
    } catch {
        return errorResponse('Erro ao buscar usuário', 500);
    }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const user = requireAuth(req, ['gestor']);
    if (!user) return unauthorizedResponse();
    const { id } = await params;

    try {
        const db = getDb();
        const body = await req.json();
        const { nome, cpf, telefone, perfil, loja_id, meta_mensal, status, senha } = body;

        if (senha) {
            const hash = bcrypt.hashSync(senha, 10);
            db.prepare("UPDATE usuarios SET senha_hash=? WHERE id=?").run(hash, id);
        }

        db.prepare(`UPDATE usuarios SET nome=?, cpf=?, telefone=?, perfil=?, loja_id=?, meta_mensal=?, status=?, updated_at=datetime('now') WHERE id=?`)
            .run(nome, cpf, telefone, perfil, loja_id || null, meta_mensal || 0, status, id);

        return successResponse({ message: 'Usuário atualizado' });
    } catch {
        return errorResponse('Erro ao atualizar usuário', 500);
    }
}
