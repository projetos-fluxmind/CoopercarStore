import { NextRequest } from 'next/server';
import { getDb } from '@/lib/database';
import { requireAuth } from '@/lib/auth';
import { successResponse, errorResponse, unauthorizedResponse } from '@/lib/responses';

export async function GET(req: NextRequest) {
    const user = requireAuth(req);
    if (!user) return unauthorizedResponse();

    try {
        const db = getDb();
        const cats = db.prepare('SELECT * FROM categorias ORDER BY nome').all();
        return successResponse(cats);
    } catch {
        return errorResponse('Erro', 500);
    }
}
