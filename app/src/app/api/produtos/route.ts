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
        const categoriaId = searchParams.get('categoria_id');
        const status = searchParams.get('status');
        const search = searchParams.get('search');
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '20');
        const offset = (page - 1) * limit;

        let query = `
      SELECT p.*, c.nome as categoria_nome, c.icone as categoria_icone, c.cor as categoria_cor,
             COALESCE(e.quantidade_atual, 0) as quantidade_atual,
             COALESCE(e.quantidade_minima, p.estoque_minimo_padrao) as quantidade_minima,
             CASE 
               WHEN COALESCE(e.quantidade_atual, 0) = 0 THEN 'esgotado'
               WHEN COALESCE(e.quantidade_atual, 0) <= COALESCE(e.quantidade_minima, p.estoque_minimo_padrao) THEN 'baixo'
               ELSE 'ok'
             END as estoque_status
      FROM produtos p
      LEFT JOIN categorias c ON p.categoria_id = c.id
      LEFT JOIN estoque e ON p.id = e.produto_id AND e.loja_id = ?
      WHERE p.status = 'ativo'
    `;

        const effectiveLojaId = user.perfil !== 'gestor' ? user.lojaId : (lojaId ? parseInt(lojaId) : null);
        const params: any[] = [effectiveLojaId || 0];

        if (categoriaId) {
            query += ' AND p.categoria_id = ?';
            params.push(categoriaId);
        }

        if (search) {
            query += ' AND (p.nome LIKE ? OR p.codigo_interno LIKE ? OR p.marca LIKE ?)';
            params.push(`%${search}%`, `%${search}%`, `%${search}%`);
        }

        if (status && status !== 'todos') {
            if (status === 'esgotado') {
                query += ' AND COALESCE(e.quantidade_atual, 0) = 0';
            } else if (status === 'baixo') {
                query += ' AND COALESCE(e.quantidade_atual, 0) > 0 AND COALESCE(e.quantidade_atual, 0) <= COALESCE(e.quantidade_minima, p.estoque_minimo_padrao)';
            } else if (status === 'ok') {
                query += ' AND COALESCE(e.quantidade_atual, 0) > COALESCE(e.quantidade_minima, p.estoque_minimo_padrao)';
            }
        }

        query += ' ORDER BY p.nome LIMIT ? OFFSET ?';
        params.push(limit, offset);

        const produtos = db.prepare(query).all(...params);
        const total = (db.prepare(query.replace('SELECT p.*, c.nome as categoria_nome, c.icone as categoria_icone, c.cor as categoria_cor, COALESCE(e.quantidade_atual, 0) as quantidade_atual, COALESCE(e.quantidade_minima, p.estoque_minimo_padrao) as quantidade_minima, CASE WHEN COALESCE(e.quantidade_atual, 0) = 0 THEN \'esgotado\' WHEN COALESCE(e.quantidade_atual, 0) <= COALESCE(e.quantidade_minima, p.estoque_minimo_padrao) THEN \'baixo\' ELSE \'ok\' END as estoque_status', 'SELECT COUNT(*)')).get(...params.slice(0, -2)) as any)?.['COUNT(*)'] || 0;

        return successResponse({ produtos, total, page, limit });
    } catch (error) {
        console.error(error);
        return errorResponse('Erro ao buscar produtos', 500);
    }
}

export async function POST(req: NextRequest) {
    const user = requireAuth(req, ['gestor']);
    if (!user) return unauthorizedResponse();

    try {
        const db = getDb();
        const body = await req.json();
        const { nome, codigo_interno, categoria_id, marca, descricao, especificacoes, preco_custo, preco_venda, estoque_minimo_padrao, codigo_barras } = body;

        if (!nome || !categoria_id || !marca) return errorResponse('Nome, categoria e marca são obrigatórios');
        if (preco_venda < preco_custo) return errorResponse('Preço de venda não pode ser menor que o preço de custo');

        // Auto-generate code if not provided
        const codigo = codigo_interno || `PROD${Date.now()}`;

        const result = db.prepare(`
      INSERT INTO produtos (nome, codigo_interno, codigo_barras, categoria_id, marca, descricao, especificacoes, preco_custo, preco_venda, estoque_minimo_padrao, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ativo')
    `).run(nome, codigo, codigo_barras, categoria_id, marca, descricao, JSON.stringify(especificacoes || {}), preco_custo, preco_venda, estoque_minimo_padrao || 5);

        // Create stock records for all lojas
        const lojas = db.prepare('SELECT id FROM lojas WHERE status = ?').all('ativa') as any[];
        for (const loja of lojas) {
            db.prepare('INSERT OR IGNORE INTO estoque (produto_id, loja_id, quantidade_atual, quantidade_minima) VALUES (?, ?, 0, ?)').run(result.lastInsertRowid, loja.id, estoque_minimo_padrao || 5);
        }

        db.prepare(`INSERT INTO logs_auditoria (usuario_id, acao, tabela_afetada, registro_id, dados_novos, ip_address, created_at) VALUES (?, 'Produto cadastrado', 'produtos', ?, ?, ?, datetime('now'))`)
            .run(user.userId, result.lastInsertRowid, JSON.stringify(body), req.headers.get('x-forwarded-for') || '127.0.0.1');

        return successResponse({ id: result.lastInsertRowid }, 201);
    } catch (error: any) {
        if (error.message?.includes('UNIQUE')) return errorResponse('Código interno já existe');
        return errorResponse('Erro ao cadastrar produto', 500);
    }
}
