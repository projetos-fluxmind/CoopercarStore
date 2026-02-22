'use client';
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, Mail, Loader2, ShieldCheck, Database, ArrowRight } from 'lucide-react';
import { useToast } from '@/components/Toast';

export default function GestorLoginPage() {
    const [email, setEmail] = useState('');
    const [senha, setSenha] = useState('');
    const [loading, setLoading] = useState(false);
    const router = useRouter();
    const { success, error } = useToast();

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            const res = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, senha }),
            });

            const data = await res.json();

            if (data.success) {
                if (data.data.user.perfil !== 'gestor') {
                    error('Acesso negado. Esta área é restrita a administradores do sistema.');
                    setLoading(false);
                    return;
                }

                localStorage.setItem('coopercar_token', data.data.token);
                localStorage.setItem('coopercar_user', JSON.stringify(data.data.user));

                success(`Painel Estratégico acessado por ${data.data.user.nome}`);
                router.push('/gestor');
            } else {
                error(data.error || 'Credenciais inválidas');
            }
        } catch (err) {
            error('Erro ao conectar ao servidor central');
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="login-container">
            {/* Background Animations */}
            <div className="login-bg-shapes">
                <div className="login-shape login-shape-1" style={{ background: 'var(--accent)' }}></div>
                <div className="login-shape login-shape-2" style={{ background: 'var(--primary)' }}></div>
            </div>

            <div className="login-card animate-fadeIn">
                <div className="login-logo">
                    <span className="login-logo-text" style={{ background: 'linear-gradient(135deg, #fff 0%, var(--accent) 100%)', WebkitBackgroundClip: 'text' }}>COOPERCAR</span>
                    <p className="page-subtitle">CENTRO DE COMANDO ESTRATÉGICO</p>
                </div>

                <div className="card" style={{ borderTop: '4px solid var(--accent)' }}>
                    <div className="mb-6 text-center">
                        <h2 className="text-xl font-bold">Acesso Administrativo</h2>
                        <p className="text-sm text-muted">Autenticação de alto nível requerida</p>
                    </div>

                    <form onSubmit={handleLogin} className="flex flex-col gap-4">
                        <div className="form-group">
                            <label className="form-label" htmlFor="email">E-mail Gestor</label>
                            <div className="relative">
                                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={18} />
                                <input
                                    id="email"
                                    type="email"
                                    className="form-input"
                                    style={{ paddingLeft: '2.5rem' }}
                                    placeholder="admin@coopercar.com.br"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                />
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="form-label" htmlFor="senha">Chave de Segurança</label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={18} />
                                <input
                                    id="senha"
                                    type="password"
                                    className="form-input"
                                    style={{ paddingLeft: '2.5rem' }}
                                    placeholder="••••••••"
                                    value={senha}
                                    onChange={(e) => setSenha(e.target.value)}
                                    required
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            className="btn btn-primary w-full py-4 mt-2"
                            style={{ background: 'linear-gradient(135deg, var(--accent) 0%, #4a148c 100%)', boxShadow: '0 4px 15px rgba(124, 77, 255, 0.3)' }}
                            disabled={loading}
                        >
                            {loading ? (
                                <Loader2 className="animate-spin" size={20} />
                            ) : (
                                <>
                                    <span>Acessar Dashboard Central</span>
                                    <ArrowRight size={18} />
                                </>
                            )}
                        </button>
                    </form>
                </div>

                <div className="mt-8 text-center flex flex-col gap-4">
                    <div className="flex items-center justify-center gap-2 text-[10px] text-muted font-black uppercase tracking-widest">
                        <ShieldCheck size={14} className="text-accent" />
                        <span>Sessão Encriptada AES-256</span>
                    </div>
                    <div className="flex items-center justify-center gap-2 text-[10px] text-muted font-black uppercase tracking-widest">
                        <Database size={14} />
                        <span>Logs de auditoria habilitados</span>
                    </div>
                </div>
            </div>

            <footer className="absolute bottom-6 text-xs text-muted text-center w-full px-6">
                © 2024 COOPERCAR Network. Restricted Management Area.
            </footer>
        </main>
    );
}
