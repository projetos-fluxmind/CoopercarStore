'use client';
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, Mail, Loader2, ShieldCheck, ArrowRight } from 'lucide-react';
import { useToast } from '@/components/Toast';

export default function LoginPage() {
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
                localStorage.setItem('coopercar_token', data.data.token);
                localStorage.setItem('coopercar_user', JSON.stringify(data.data.user));

                success(`Bem-vindo, ${data.data.user.nome}!`);

                if (data.data.user.perfil === 'gestor') {
                    router.push('/gestor');
                } else {
                    router.push('/loja');
                }
            } else {
                error(data.error || 'Credenciais inválidas. Verifique seu e-mail e senha.');
            }
        } catch (err) {
            error('Erro ao conectar ao servidor. Tente novamente mais tarde.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="min-h-screen flex bg-[#0f172a]">
            {/* Left Panel - Hero Information */}
            <div className="hidden lg:flex flex-col justify-between w-1/2 p-12 bg-gradient-to-br from-[#1e1e2d] to-[#0f172a] border-r border-white/5 relative overflow-hidden">
                <div className="absolute top-[-20%] left-[-10%] w-[80%] h-[80%] bg-primary/20 rounded-full blur-[120px] pointer-events-none"></div>
                <div className="relative z-10">
                    <div className="flex items-center gap-3 mb-12">
                        <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shadow-lg shadow-primary/50">
                            <span className="text-white font-black text-xl">C</span>
                        </div>
                        <span className="text-xl font-black text-white tracking-widest">COOPERCAR</span>
                    </div>

                    <h1 className="text-4xl font-black text-white leading-tight mb-6">
                        O ecossistema definitivo para <span className="text-primary">gestão de inventário</span> e inteligência de mercado automotivo.
                    </h1>

                    <div className="flex flex-col gap-8 mt-12">
                        <div className="flex gap-4 items-start">
                            <div className="w-12 h-12 rounded-xl bg-blue/10 flex items-center justify-center shrink-0">
                                <ArrowRight size={24} className="text-blue-light" />
                            </div>
                            <div>
                                <h3 className="text-lg font-bold text-white mb-2">Alta Performance</h3>
                                <p className="text-sm text-muted">Acesse dados em tempo real com latência zero.</p>
                            </div>
                        </div>
                        <div className="flex gap-4 items-start">
                            <div className="w-12 h-12 rounded-xl bg-green/10 flex items-center justify-center shrink-0">
                                <ShieldCheck size={24} className="text-success" />
                            </div>
                            <div>
                                <h3 className="text-lg font-bold text-white mb-2">Segurança de Ponta</h3>
                                <p className="text-sm text-muted">Seus dados protegidos com criptografia militar.</p>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="relative z-10 text-xs text-muted font-medium mt-auto">
                    © 2026 COOPERCAR Auto Group. Todos os direitos reservados.
                </div>
            </div>

            {/* Right Panel - Login Form */}
            <div className="w-full lg:w-1/2 flex items-center justify-center p-8 relative">
                <div className="w-full max-w-[420px] animate-fadeIn">

                    <div className="mb-10 lg:text-left text-center">
                        <h2 className="text-3xl font-black text-white mb-2">Entrar em sua conta</h2>
                        <p className="text-muted">Bem-vindo de volta! Por favor, insira seus dados.</p>
                    </div>

                    <form onSubmit={handleLogin} className="flex flex-col gap-5">
                        <div className="form-group">
                            <label className="text-sm font-bold text-white mb-2 block" htmlFor="email">E-mail Corporativo</label>
                            <div className="relative">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" size={18} />
                                <input
                                    id="email"
                                    type="email"
                                    className="w-full bg-[#1a1c24] border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                                    placeholder="ex: admin@coopercar.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                />
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="text-sm font-bold text-white mb-2 block" htmlFor="senha">Senha de Acesso</label>
                            <div className="relative">
                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" size={18} />
                                <input
                                    id="senha"
                                    type="password"
                                    className="w-full bg-[#1a1c24] border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                                    placeholder="••••••••"
                                    value={senha}
                                    onChange={(e) => setSenha(e.target.value)}
                                    required
                                />
                            </div>
                        </div>

                        <div className="flex justify-between items-center mb-4 mt-2">
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input type="checkbox" className="w-4 h-4 rounded border-white/10 bg-[#1a1c24] text-primary focus:ring-primary" />
                                <span className="text-sm text-muted">Manter conectado</span>
                            </label>
                            <a href="#" className="text-sm text-primary font-bold hover:text-primary-glow transition-colors">Esqueci minha senha</a>
                        </div>

                        <button
                            type="submit"
                            className="w-full bg-primary hover:bg-primary-glow text-white font-bold py-3.5 rounded-xl shadow-lg shadow-primary/30 transition-all flex justify-center items-center gap-2 mt-2"
                            disabled={loading}
                        >
                            {loading ? (
                                <Loader2 className="animate-spin" size={20} />
                            ) : (
                                <>
                                    <span>Entrar no Sistema</span>
                                    <ArrowRight size={18} />
                                </>
                            )}
                        </button>
                    </form>

                    <div className="mt-12 text-center text-sm text-muted">
                        Ainda não tem acesso? <a href="#" className="text-primary font-bold hover:text-primary-glow transition-colors">Solicite credenciais</a> à sua central administrativa.
                    </div>
                </div>
            </div>
        </main>
    );
}
