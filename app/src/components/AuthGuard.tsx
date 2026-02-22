'use client';
import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useToast } from './Toast';

interface User {
    id: number;
    nome: string;
    email: string;
    perfil: 'gestor' | 'gerente' | 'vendedor';
    lojaId: number | null;
    lojaNome?: string;
    lojaCidade?: string;
}

export default function AuthGuard({
    children,
    allowedProfiles
}: {
    children: React.ReactNode,
    allowedProfiles?: string[]
}) {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const router = useRouter();
    const pathname = usePathname();
    const { error } = useToast();

    useEffect(() => {
        const checkAuth = () => {
            const token = localStorage.getItem('coopercar_token');
            const userData = localStorage.getItem('coopercar_user');

            if (!token || !userData) {
                if (pathname.includes('/gestor')) {
                    router.push('/gestor/login');
                } else {
                    router.push('/login');
                }
                return;
            }

            const parsedUser = JSON.parse(userData) as User;

            if (allowedProfiles && !allowedProfiles.includes(parsedUser.perfil)) {
                error('Acesso negado para o seu perfil');
                if (parsedUser.perfil === 'gestor') router.push('/gestor');
                else router.push('/loja');
                return;
            }

            setUser(parsedUser);
            setLoading(false);
        };

        checkAuth();
    }, [router, pathname, allowedProfiles, error]);

    if (loading) {
        return (
            <div className="loading-screen">
                <div className="spinner"></div>
                <p>Verificando acesso...</p>
            </div>
        );
    }

    return <>{children}</>;
}
