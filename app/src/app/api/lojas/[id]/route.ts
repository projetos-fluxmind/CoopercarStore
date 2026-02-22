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
        const loja = db.prepare(`
      SELECT l.*, u.nome as gerente_nome
      FROM lojas l LEFT JOIN usuarios u ON l.gerente_id=u.id WHERE l.id=?
    `).get(id) as any;
        if (!loja) return errorResponse('Loja não encontrada', 404);

        const vendedores = db.prepare("SELECT id, nome, perfil, status, meta_mensal FROM usuarios WHERE loja_id=? AND perfil!='gestor'").all(id);
        const mesAtual = new Date().toISOString().substring(0, 7);
        const vendasMes = db.prepare("SELECT COALESCE(SUM(valor_total),0) as valor, COUNT(*) as qtd FROM vendas WHERE loja_id=? AND status='concluida' AND strftime('%Y-%m',created_at)=?").get(id, mesAtual) as any;
        const estoqueResumo = db.prepare(`
      SELECT c.nome as categoria, SUM(e.quantidade_atual) as total_qtd
      FROM estoque e JOIN produtos p ON e.produto_id=p.id JOIN categorias c ON p.categoria_id=c.id
      WHERE e.loja_id=? GROUP BY c.id
    `).all(id);

        return successResponse({ ...loja, vendedores, vendasMes, estoqueResumo });
    } catch {
        return errorResponse('Erro ao buscar loja', 500);
    }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const user = requireAuth(req, ['gestor']);
    if (!user) return unauthorizedResponse();
    const { id } = await params;

    try {
        const db = getDb();
        const body = await req.json();
        const { nome, cnpj, inscricao_estadual, endereco_cep, endereco_rua, endereco_numero, endereco_complemento, endereco_bairro, endereco_cidade, endereco_estado, telefone, email, gerente_id, status } = body;

        db.prepare(`
      UPDATE lojas SET nome=?, cnpj=?, inscricao_estadual=?, endereco_cep=?, endereco_rua=?, endereco_numero=?, endereco_complemento=?, endereco_bairro=?, endereco_cidade=?, endereco_estado=?, telefone=?, email=?, gerente_id=?, status=?, updated_at=datetime('now')
      WHERE id=?
    `).run(nome, cnpj, inscricao_estadual, endereco_cep, endereco_rua, endereco_numero, endereco_complemento, endereco_bairro, endereco_cidade, endereco_estado, telefone, email, gerente_id || null, status, id);

        return successResponse({ message: 'Loja atualizada' });
    } catch {
        return errorResponse('Erro ao atualizar loja', 500);
    }
}
