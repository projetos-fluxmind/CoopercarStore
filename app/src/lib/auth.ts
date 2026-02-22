import jwt from 'jsonwebtoken';
import { NextRequest } from 'next/server';

const JWT_SECRET = process.env.JWT_SECRET || 'coopercar-secret-2024-pneus-ecia';
const JWT_EXPIRES = '8h';

export interface TokenPayload {
    userId: number;
    email: string;
    perfil: 'gestor' | 'gerente' | 'vendedor';
    lojaId: number | null;
    lojaNome?: string;
    lojaCidade?: string;
    nome: string;
}

export function signToken(payload: TokenPayload): string {
    return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES });
}

export function verifyToken(token: string): TokenPayload | null {
    try {
        return jwt.verify(token, JWT_SECRET) as TokenPayload;
    } catch {
        return null;
    }
}

export function getTokenFromRequest(req: NextRequest): TokenPayload | null {
    const authHeader = req.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) return null;
    const token = authHeader.slice(7);
    return verifyToken(token);
}

export function requireAuth(req: NextRequest, allowedProfiles?: string[]): TokenPayload | null {
    const payload = getTokenFromRequest(req);
    if (!payload) return null;
    if (allowedProfiles && !allowedProfiles.includes(payload.perfil)) return null;
    return payload;
}
