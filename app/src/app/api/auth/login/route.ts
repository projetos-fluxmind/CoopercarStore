import { NextRequest } from 'next/server';
import bcrypt from 'bcryptjs';
import { getDb } from '@/lib/database';
import { signToken } from '@/lib/auth';
import { successResponse, errorResponse } from '@/lib/responses';

export async function POST(req: NextRequest) {
    try {
        const { email, senha } = await req.json();
        if (!email || !senha) return errorResponse('Email e senha são obrigatórios');

        const db = getDb();
        const user = db.prepare(`
      SELECT u.*, l.nome as loja_nome, l.endereco_cidade as loja_cidade
      FROM usuarios u
      LEFT JOIN lojas l ON u.loja_id = l.id
      WHERE u.email = ?
    `).get(email) as any;

        if (!user) return errorResponse('Credenciais inválidas', 401);
        if (user.status === 'inativo') return errorResponse('Usuário desativado. Contate o gestor.', 403);

        const validPassword = bcrypt.compareSync(senha, user.senha_hash);
        if (!validPassword) return errorResponse('Credenciais inválidas', 401);

        const token = signToken({
            userId: user.id,
            email: user.email,
            perfil: user.perfil,
            lojaId: user.loja_id,
            lojaNome: user.loja_nome,
            lojaCidade: user.loja_cidade,
            nome: user.nome,
        });

        // Log audit
        db.prepare(`
      INSERT INTO logs_auditoria (usuario_id, loja_id, acao, tabela_afetada, ip_address, created_at)
      VALUES (?, ?, 'Login realizado', 'usuarios', ?, datetime('now'))
    `).run(user.id, user.loja_id, req.headers.get('x-forwarded-for') || '127.0.0.1');

        return successResponse({
            token,
            user: {
                id: user.id,
                nome: user.nome,
                email: user.email,
                perfil: user.perfil,
                lojaId: user.loja_id,
                lojaNome: user.loja_nome,
                lojaCidade: user.loja_cidade,
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        return errorResponse('Erro interno do servidor', 500);
    }
}
