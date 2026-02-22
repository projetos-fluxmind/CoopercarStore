import { NextRequest } from 'next/server';
import { getDb } from '@/lib/database';
import { requireAuth } from '@/lib/auth';
import { successResponse, errorResponse, unauthorizedResponse } from '@/lib/responses';

export async function POST(req: NextRequest) {
    const user = requireAuth(req, ['gestor', 'gerente']);
    if (!user) return unauthorizedResponse();

    try {
        const db = getDb();
        const { venda_id, motivo } = await req.json();

        if (!venda_id || !motivo) return errorResponse('ID da venda e motivo são obrigatórios');

        // Check if veda exists and is not already canceled
        const venda = db.prepare('SELECT * FROM vendas WHERE id = ?').get(venda_id) as any;
        if (!venda) return errorResponse('Venda não encontrada');
        if (venda.status === 'cancelada') return errorResponse('Esta venda já foi cancelada');

        // Security check for managers
        if (user.perfil === 'gerente' && venda.loja_id !== user.lojaId) {
            return unauthorizedResponse();
        }

        // Get items to restore stock
        const itens = db.prepare('SELECT * FROM itens_venda WHERE venda_id = ?').all() as any[];

        // Start transaction manually since better-sqlite3 handles it via .transaction
        const cancelJob = db.transaction(() => {
            // Update Venda
            db.prepare(`
                UPDATE vendas 
                SET status = 'cancelada', 
                    motivo_cancelamento = ?, 
                    cancelada_por = ?, 
                    cancelada_em = datetime('now') 
                WHERE id = ?
            `).run(motivo, user.userId, venda_id);

            // Update NF
            db.prepare(`
                UPDATE notas_fiscais 
                SET status = 'cancelada', 
                    motivo_cancelamento = ?, 
                    cancelada_por = ?, 
                    cancelada_em = datetime('now') 
                WHERE venda_id = ?
            `).run(motivo, user.userId, venda_id);

            // Restore Stock
            for (const item of itens) {
                const currentEstoque = db.prepare('SELECT quantidade_atual FROM estoque WHERE produto_id = ? AND loja_id = ?')
                    .get(item.produto_id, venda.loja_id) as any;

                const newQty = (currentEstoque?.quantidade_atual || 0) + item.quantidade;

                db.prepare('UPDATE estoque SET quantidade_atual = ?, updated_at = datetime(\'now\') WHERE produto_id = ? AND loja_id = ?')
                    .run(newQty, item.produto_id, venda.loja_id);

                // Log movement
                db.prepare(`
                    INSERT INTO movimentacao_estoque 
                    (produto_id, loja_id, tipo, quantidade, quantidade_anterior, quantidade_posterior, motivo, referencia_id, usuario_id, created_at) 
                    VALUES (?, ?, 'ajuste', ?, ?, ?, ?, ?, ?, datetime('now'))
                `).run(item.produto_id, venda.loja_id, item.quantidade, currentEstoque?.quantidade_atual || 0, newQty, `Estorno Venda ${venda.codigo_venda}`, venda_id, user.userId);
            }

            // Audit
            db.prepare(`INSERT INTO logs_auditoria (usuario_id, loja_id, acao, tabela_afetada, registro_id, dados_novos, ip_address, created_at) VALUES (?, ?, 'Venda Cancelada', 'vendas', ?, ?, ?, datetime('now'))`)
                .run(user.userId, venda.loja_id, venda_id, JSON.stringify({ codigo: venda.codigo_venda, motivo }), req.headers.get('x-forwarded-for') || '127.0.0.1');
        });

        cancelJob();

        return successResponse({ message: 'Venda cancelada com sucesso' });
    } catch (error) {
        console.error('Cancel error:', error);
        return errorResponse('Erro ao cancelar venda', 500);
    }
}
