import { NextRequest } from 'next/server';
import { getDb } from '@/lib/database';
import { requireAuth } from '@/lib/auth';
import { successResponse, errorResponse, unauthorizedResponse } from '@/lib/responses';

function generateCodigoVenda(lojaCode: string, date: Date, seq: number): string {
    const anoMes = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}`;
    return `${lojaCode}-${anoMes}-${String(seq).padStart(4, '0')}`;
}

function generateChaveAcesso(): string {
    return Array.from({ length: 44 }, () => Math.floor(Math.random() * 10)).join('');
}

export async function GET(req: NextRequest) {
    const user = requireAuth(req);
    if (!user) return unauthorizedResponse();

    try {
        const db = getDb();
        const { searchParams } = new URL(req.url);
        const lojaId = searchParams.get('loja_id');
        const vendedorId = searchParams.get('vendedor_id');
        const dataInicio = searchParams.get('data_inicio');
        const dataFim = searchParams.get('data_fim');
        const formaPag = searchParams.get('forma_pagamento');
        const status = searchParams.get('status');
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '20');
        const offset = (page - 1) * limit;

        let where = 'WHERE 1=1';
        const params: any[] = [];

        // Access control
        if (user.perfil === 'vendedor') {
            where += ' AND v.vendedor_id = ?';
            params.push(user.userId);
        } else if (user.perfil === 'gerente') {
            where += ' AND v.loja_id = ?';
            params.push(user.lojaId);
        } else if (user.perfil === 'gestor') {
            if (lojaId) { where += ' AND v.loja_id = ?'; params.push(lojaId); }
            if (vendedorId) { where += ' AND v.vendedor_id = ?'; params.push(vendedorId); }
        }

        if (dataInicio) { where += ' AND date(v.created_at) >= ?'; params.push(dataInicio); }
        if (dataFim) { where += ' AND date(v.created_at) <= ?'; params.push(dataFim); }
        if (formaPag) { where += ' AND v.forma_pagamento = ?'; params.push(formaPag); }
        if (status) { where += ' AND v.status = ?'; params.push(status); }

        const query = `
      SELECT v.*, u.nome as vendedor_nome, l.nome as loja_nome, l.endereco_cidade,
             (SELECT COUNT(*) FROM itens_venda WHERE venda_id = v.id) as qtd_itens
      FROM vendas v
      JOIN usuarios u ON v.vendedor_id = u.id
      JOIN lojas l ON v.loja_id = l.id
      ${where}
      ORDER BY v.created_at DESC
      LIMIT ? OFFSET ?
    `;
        const vendas = db.prepare(query).all(...params, limit, offset);
        const totalResult = db.prepare(`SELECT COUNT(*) as total, COALESCE(SUM(valor_total),0) as soma FROM vendas v ${where}`).get(...params) as any;

        return successResponse({
            vendas,
            total: totalResult.total,
            soma: totalResult.soma,
            page,
            limit
        });
    } catch (error) {
        console.error(error);
        return errorResponse('Erro ao buscar vendas', 500);
    }
}

export async function POST(req: NextRequest) {
    const user = requireAuth(req, ['gestor', 'gerente', 'vendedor']);
    if (!user) return unauthorizedResponse();

    const db = getDb();
    const body = await req.json();

    try {
        const {
            cliente_nome, cliente_cpf_cnpj, cliente_telefone, cliente_email,
            itens, desconto_valor, desconto_percentual, forma_pagamento, parcelas,
            valor_recebido, observacoes
        } = body;

        if (!cliente_nome || !itens?.length || !forma_pagamento) {
            return errorResponse('Dados incompletos');
        }

        // Validate stock
        for (const item of itens) {
            const estoque = db.prepare('SELECT quantidade_atual FROM estoque WHERE produto_id = ? AND loja_id = ?')
                .get(item.produto_id, user.lojaId) as any;
            if (!estoque || estoque.quantidade_atual < item.quantidade) {
                const prod = db.prepare('SELECT nome FROM produtos WHERE id = ?').get(item.produto_id) as any;
                return errorResponse(`Estoque insuficiente para ${prod?.nome}. Disponível: ${estoque?.quantidade_atual || 0}`);
            }
        }

        // Calculate totals
        let subtotal = 0;
        const enrichedItems: any[] = [];
        for (const item of itens) {
            const prod = db.prepare('SELECT preco_venda, nome FROM produtos WHERE id = ?').get(item.produto_id) as any;
            const itemTotal = prod.preco_venda * item.quantidade;
            subtotal += itemTotal;
            enrichedItems.push({ ...item, preco_unitario: prod.preco_venda, subtotal: itemTotal });
        }

        const discVal = desconto_valor || (subtotal * ((desconto_percentual || 0) / 100));
        const total = subtotal - discVal;
        const troco = forma_pagamento === 'Dinheiro' && valor_recebido ? valor_recebido - total : 0;

        // Get loja code
        const loja = db.prepare('SELECT nome FROM lojas WHERE id = ?').get(user.lojaId) as any;
        const codigoMap: { [key: string]: string } = {};
        // Simple code: first 3 letters of city or name
        const lojaCode = loja?.nome?.substring(0, 3).toUpperCase() || 'LOJ';

        // Get next NF number for loja
        const lastNF = db.prepare('SELECT MAX(CAST(numero_nf AS INTEGER)) as max_nf FROM notas_fiscais WHERE loja_id = ?').get(user.lojaId) as any;
        const nfNum = String((lastNF?.max_nf || 0) + 1).padStart(6, '0');

        // Get next venda sequence
        const now = new Date();
        const anoMes = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
        const lastSeq = db.prepare(`SELECT COUNT(*) as cnt FROM vendas WHERE loja_id = ? AND strftime('%Y%m', created_at) = ?`).get(user.lojaId, anoMes) as any;
        const codigoVenda = `${lojaCode}-${anoMes}-${String((lastSeq?.cnt || 0) + 1).padStart(4, '0')}`;

        // Insert venda
        const vendaResult = db.prepare(`
      INSERT INTO vendas (codigo_venda, loja_id, vendedor_id, cliente_nome, cliente_cpf_cnpj, cliente_telefone, cliente_email,
        subtotal, desconto_valor, desconto_percentual, valor_total, forma_pagamento, parcelas, valor_recebido, troco, observacoes, numero_nf, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'concluida', datetime('now'))
    `).run(codigoVenda, user.lojaId, user.userId, cliente_nome, cliente_cpf_cnpj, cliente_telefone, cliente_email,
            subtotal, discVal, desconto_percentual || 0, total, forma_pagamento, parcelas || 1, valor_recebido, troco, observacoes, nfNum);

        const vendaId = Number(vendaResult.lastInsertRowid);

        // Insert items and decrement stock
        for (const item of enrichedItems) {
            db.prepare('INSERT INTO itens_venda (venda_id, produto_id, quantidade, preco_unitario, subtotal) VALUES (?, ?, ?, ?, ?)')
                .run(vendaId, item.produto_id, item.quantidade, item.preco_unitario, item.subtotal);

            const currentStock = db.prepare('SELECT quantidade_atual FROM estoque WHERE produto_id = ? AND loja_id = ?')
                .get(item.produto_id, user.lojaId) as any;

            const newQty = (currentStock?.quantidade_atual || 0) - item.quantidade;
            db.prepare('UPDATE estoque SET quantidade_atual = ?, updated_at = datetime(\'now\') WHERE produto_id = ? AND loja_id = ?')
                .run(newQty, item.produto_id, user.lojaId);

            db.prepare(`INSERT INTO movimentacao_estoque (produto_id, loja_id, tipo, quantidade, quantidade_anterior, quantidade_posterior, motivo, referencia_id, usuario_id, created_at) VALUES (?, ?, 'saida', ?, ?, ?, 'Venda', ?, ?, datetime('now'))`)
                .run(item.produto_id, user.lojaId, item.quantidade, currentStock?.quantidade_atual || 0, newQty, vendaId, user.userId);
        }

        // Insert NF
        const chave = generateChaveAcesso();
        db.prepare(`INSERT INTO notas_fiscais (venda_id, loja_id, numero_nf, serie, chave_acesso, valor_total, status, created_at) VALUES (?, ?, ?, '001', ?, ?, 'emitida', datetime('now'))`)
            .run(vendaId, user.lojaId, nfNum, chave, total);

        // Audit log
        db.prepare(`INSERT INTO logs_auditoria (usuario_id, loja_id, acao, tabela_afetada, registro_id, dados_novos, ip_address, created_at) VALUES (?, ?, 'Venda realizada', 'vendas', ?, ?, ?, datetime('now'))`)
            .run(user.userId, user.lojaId, vendaId, JSON.stringify({ codigo: codigoVenda, total, nf: nfNum }), req.headers.get('x-forwarded-for') || '127.0.0.1');

        return successResponse({ vendaId, codigoVenda, nfNum, total, troco }, 201);
    } catch (error) {
        console.error('Venda error:', error);
        return errorResponse('Erro ao processar venda', 500);
    }
}
