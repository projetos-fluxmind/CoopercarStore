'use client';
import React, { useEffect, useState } from 'react';
import { Bell, User, MapPin, Search, Calendar } from 'lucide-react';

export default function Topbar({ type }: { type: 'loja' | 'gestor' }) {
    const [user, setUser] = useState<any>(null);
    const [currentTime, setCurrentTime] = useState(new Date());

    useEffect(() => {
        const data = localStorage.getItem('coopercar_user');
        if (data) setUser(JSON.parse(data));

        const timer = setInterval(() => setCurrentTime(new Date()), 60000);
        return () => clearInterval(timer);
    }, []);

    const formattedDate = currentTime.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric'
    });

    return (
        <header className="topbar">
            <div className="flex items-center gap-6">
                {type === 'loja' ? (
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-blue-dark/50 flex items-center justify-center text-primary">
                            <MapPin size={22} />
                        </div>
                        <div className="flex flex-col">
                            <span className="font-bold text-sm tracking-tight">{user?.lojaNome || 'Carregando...'}</span>
                            <span className="text-[11px] text-muted font-medium uppercase tracking-wider">{user?.lojaCidade || 'São Paulo, SP'}</span>
                        </div>
                    </div>
                ) : (
                    <div className="flex items-center gap-4">
                        <div className="badge badge-purple px-4 py-2">MODO GESTOR</div>
                        <div className="relative w-64 group">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted group-focus-within:text-primary transition-colors" size={16} />
                            <input
                                type="text"
                                className="form-input"
                                style={{ paddingLeft: '2.5rem' }}
                                placeholder="Pesquisa global..."
                            />
                        </div>
                    </div>
                )}
            </div>

            <div className="flex items-center gap-6">
                <div className="hidden lg:flex items-center gap-2 text-muted px-4 py-2 bg-white/5 rounded-full">
                    <Calendar size={14} />
                    <span className="text-xs font-semibold">{formattedDate}</span>
                </div>

                <div className="flex items-center gap-3">
                    <button className="btn btn-ghost w-10 h-10 p-0 relative rounded-full hover:bg-white/5 transition-all">
                        <Bell size={20} className="text-muted" />
                        <span className="absolute top-2 right-2 w-2 h-2 bg-error rounded-full ring-2 ring-bg-main"></span>
                    </button>

                    <div className="flex items-center gap-3 pl-6 border-l border-border h-10">
                        <div className="text-right hidden sm:block">
                            <div className="text-sm font-black text-white tracking-tight leading-tight">{user?.nome || 'Operador'}</div>
                            <div className="text-[10px] text-primary font-black uppercase tracking-widest">{user?.perfil || 'Usuário'}</div>
                        </div>
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent p-[1px] flex items-center justify-center shadow-lg shadow-primary-glow/20">
                            <div className="w-full h-full rounded-[11px] bg-bg-secondary flex items-center justify-center text-sm font-black text-white">
                                {user?.nome?.substring(0, 2).toUpperCase() || <User size={18} />}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </header>
    );
}
