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
        const venda = db.prepare(`
      SELECT v.*, u.nome as vendedor_nome, l.nome as loja_nome, l.endereco_cidade,
             l.cnpj as loja_cnpj, l.endereco_rua, l.endereco_numero, l.endereco_bairro,
             l.telefone as loja_telefone, l.inscricao_estadual
      FROM vendas v
      JOIN usuarios u ON v.vendedor_id = u.id
      JOIN lojas l ON v.loja_id = l.id
      WHERE v.id = ?
    `).get(id) as any;

        if (!venda) return errorResponse('Venda não encontrada', 404);

        // Access control
        if (user.perfil === 'vendedor' && venda.vendedor_id !== user.userId) return errorResponse('Acesso negado', 403);
        if (user.perfil === 'gerente' && venda.loja_id !== user.lojaId) return errorResponse('Acesso negado', 403);

        const itens = db.prepare(`
      SELECT iv.*, p.nome as produto_nome, p.codigo_interno, c.nome as categoria_nome
      FROM itens_venda iv
      JOIN produtos p ON iv.produto_id = p.id
      LEFT JOIN categorias c ON p.categoria_id = c.id
      WHERE iv.venda_id = ?
    `).all(id);

        const nf = db.prepare('SELECT * FROM notas_fiscais WHERE venda_id = ?').get(id);

        return successResponse({ ...venda, itens, nf });
    } catch {
        return errorResponse('Erro ao buscar venda', 500);
    }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const user = requireAuth(req, ['gestor', 'gerente']);
    if (!user) return unauthorizedResponse();
    const { id } = await params;

    try {
        const db = getDb();
        const { motivo } = await req.json();

        if (!motivo || motivo.length < 20) return errorResponse('Motivo deve ter no mínimo 20 caracteres');

        const venda = db.prepare('SELECT * FROM vendas WHERE id = ?').get(id) as any;
        if (!venda) return errorResponse('Venda não encontrada', 404);
        if (venda.status === 'cancelada') return errorResponse('Venda já cancelada');
        if (user.perfil === 'gerente' && venda.loja_id !== user.lojaId) return errorResponse('Acesso negado', 403);

        // Cancel venda
        db.prepare(`UPDATE vendas SET status='cancelada', motivo_cancelamento=?, cancelada_por=?, cancelada_em=datetime('now') WHERE id=?`)
            .run(motivo, user.userId, id);

        // Estorno de estoque
        const itens = db.prepare('SELECT * FROM itens_venda WHERE venda_id = ?').all(id) as any[];
        for (const item of itens) {
            const currentStock = db.prepare('SELECT quantidade_atual FROM estoque WHERE produto_id = ? AND loja_id = ?').get(item.produto_id, venda.loja_id) as any;
            const newQty = (currentStock?.quantidade_atual || 0) + item.quantidade;
            db.prepare("UPDATE estoque SET quantidade_atual = ?, updated_at = datetime('now') WHERE produto_id = ? AND loja_id = ?").run(newQty, item.produto_id, venda.loja_id);
            db.prepare(`INSERT INTO movimentacao_estoque (produto_id, loja_id, tipo, quantidade, quantidade_anterior, quantidade_posterior, motivo, referencia_id, usuario_id, created_at) VALUES (?, ?, 'entrada', ?, ?, ?, 'Estorno de cancelamento de venda', ?, ?, datetime('now'))`)
                .run(item.produto_id, venda.loja_id, item.quantidade, currentStock?.quantidade_atual || 0, newQty, parseInt(id), user.userId);
        }

        // Cancel NF
        db.prepare(`UPDATE notas_fiscais SET status='cancelada', motivo_cancelamento=?, cancelada_por=?, cancelada_em=datetime('now') WHERE venda_id=?`)
            .run(motivo, user.userId, id);

        db.prepare(`INSERT INTO logs_auditoria (usuario_id, loja_id, acao, tabela_afetada, registro_id, dados_novos, ip_address, created_at) VALUES (?, ?, 'Venda cancelada', 'vendas', ?, ?, ?, datetime('now'))`)
            .run(user.userId, venda.loja_id, id, JSON.stringify({ motivo }), req.headers.get('x-forwarded-for') || '127.0.0.1');

        return successResponse({ message: 'Venda cancelada com sucesso' });
    } catch {
        return errorResponse('Erro ao cancelar venda', 500);
    }
}
