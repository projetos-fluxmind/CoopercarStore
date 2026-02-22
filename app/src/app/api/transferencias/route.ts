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
        const limit = parseInt(searchParams.get('limit') || '20');
        const lojaId = searchParams.get('loja_id');
        const usuarioId = searchParams.get('usuario_id');
        const inicio = searchParams.get('inicio');
        const fim = searchParams.get('fim');

        let where = 'WHERE 1=1';
        const params: any[] = [];
        if (lojaId) { where += ' AND t.loja_origem_id=? OR t.loja_destino_id=?'; params.push(lojaId, lojaId); }
        if (usuarioId) { where += ' AND t.usuario_id=?'; params.push(usuarioId); }
        if (inicio) { where += ' AND date(t.created_at)>=?'; params.push(inicio); }
        if (fim) { where += ' AND date(t.created_at)<=?'; params.push(fim); }

        const transferencias = db.prepare(`
      SELECT t.*, lo.nome as loja_origem, ld.nome as loja_destino, u.nome as usuario_nome,
             (SELECT COUNT(*) FROM itens_transferencia WHERE transferencia_id=t.id) as qtd_itens
      FROM transferencias t
      JOIN lojas lo ON t.loja_origem_id=lo.id
      JOIN lojas ld ON t.loja_destino_id=ld.id
      LEFT JOIN usuarios u ON t.usuario_id=u.id
      ${where}
      ORDER BY t.created_at DESC LIMIT ? OFFSET ?
    `).all(...params, limit, (page - 1) * limit);

        return successResponse({ transferencias });
    } catch {
        return errorResponse('Erro ao buscar transferências', 500);
    }
}

export async function POST(req: NextRequest) {
    const user = requireAuth(req, ['gestor']);
    if (!user) return unauthorizedResponse();

    try {
        const db = getDb();
        const { loja_origem_id, loja_destino_id, itens, observacoes } = await req.json();

        if (!loja_origem_id || !loja_destino_id || !itens?.length) return errorResponse('Dados incompletos');
        if (loja_origem_id === loja_destino_id) return errorResponse('Origem e destino devem ser diferentes');

        // Validate stock for all items
        for (const item of itens) {
            const estoque = db.prepare('SELECT quantidade_atual FROM estoque WHERE produto_id=? AND loja_id=?').get(item.produto_id, loja_origem_id) as any;
            if (!estoque || estoque.quantidade_atual < item.quantidade) {
                const prod = db.prepare('SELECT nome FROM produtos WHERE id=?').get(item.produto_id) as any;
                return errorResponse(`Estoque insuficiente para ${prod?.nome} na loja de origem`);
            }
        }

        const transResult = db.prepare(`
      INSERT INTO transferencias (loja_origem_id, loja_destino_id, usuario_id, observacoes, status, created_at)
      VALUES (?, ?, ?, ?, 'concluida', datetime('now'))
    `).run(loja_origem_id, loja_destino_id, user.userId, observacoes);

        const transId = Number(transResult.lastInsertRowid);

        for (const item of itens) {
            db.prepare('INSERT INTO itens_transferencia (transferencia_id, produto_id, quantidade) VALUES (?, ?, ?)').run(transId, item.produto_id, item.quantidade);

            const estoqueOrigem = db.prepare('SELECT quantidade_atual FROM estoque WHERE produto_id=? AND loja_id=?').get(item.produto_id, loja_origem_id) as any;
            const estoqueDestino = db.prepare('SELECT quantidade_atual FROM estoque WHERE produto_id=? AND loja_id=?').get(item.produto_id, loja_destino_id) as any;

            const novaOrigem = (estoqueOrigem?.quantidade_atual || 0) - item.quantidade;
            const novoDestino = (estoqueDestino?.quantidade_atual || 0) + item.quantidade;

            db.prepare("UPDATE estoque SET quantidade_atual=?, updated_at=datetime('now') WHERE produto_id=? AND loja_id=?").run(novaOrigem, item.produto_id, loja_origem_id);
            db.prepare("INSERT OR IGNORE INTO estoque (produto_id, loja_id, quantidade_atual, quantidade_minima) VALUES (?,?,0,5)").run(item.produto_id, loja_destino_id);
            db.prepare("UPDATE estoque SET quantidade_atual=?, updated_at=datetime('now') WHERE produto_id=? AND loja_id=?").run(novoDestino, item.produto_id, loja_destino_id);

            db.prepare(`INSERT INTO movimentacao_estoque (produto_id, loja_id, tipo, quantidade, quantidade_anterior, quantidade_posterior, motivo, referencia_id, usuario_id, created_at) VALUES (?, ?, 'transferencia_saida', ?, ?, ?, 'Transferência', ?, ?, datetime('now'))`)
                .run(item.produto_id, loja_origem_id, item.quantidade, estoqueOrigem?.quantidade_atual || 0, novaOrigem, transId, user.userId);
            db.prepare(`INSERT INTO movimentacao_estoque (produto_id, loja_id, tipo, quantidade, quantidade_anterior, quantidade_posterior, motivo, referencia_id, usuario_id, created_at) VALUES (?, ?, 'transferencia_entrada', ?, ?, ?, 'Transferência', ?, ?, datetime('now'))`)
                .run(item.produto_id, loja_destino_id, item.quantidade, estoqueDestino?.quantidade_atual || 0, novoDestino, transId, user.userId);
        }

        db.prepare(`INSERT INTO logs_auditoria (usuario_id, acao, tabela_afetada, registro_id, dados_novos, ip_address, created_at) VALUES (?, 'Transferência realizada', 'transferencias', ?, ?, ?, datetime('now'))`)
            .run(user.userId, transId, JSON.stringify({ loja_origem_id, loja_destino_id, itens }), req.headers.get('x-forwarded-for') || '127.0.0.1');

        return successResponse({ id: transId }, 201);
    } catch (error) {
        console.error(error);
        return errorResponse('Erro ao processar transferência', 500);
    }
}
