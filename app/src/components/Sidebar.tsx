'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
    LayoutDashboard, LogOut, Package, HardDrive, ShoppingCart, Users, Tags, FileText,
    TrendingUp, Truck, Menu, Settings, CheckSquare, X, Shield, Plus,
    Store, History, UserCheck, ShoppingBag, Globe
} from 'lucide-react';

interface SidebarProps {
    type: 'loja' | 'gestor';
}

export default function Sidebar({ type }: SidebarProps) {
    const pathname = usePathname();
    const router = useRouter();
    const [user, setUser] = useState<any>(null);

    useEffect(() => {
        const data = localStorage.getItem('coopercar_user');
        if (data) setUser(JSON.parse(data));
    }, []);

    const handleLogout = () => {
        localStorage.removeItem('coopercar_token');
        localStorage.removeItem('coopercar_user');
        router.push(type === 'gestor' ? '/gestor/login' : '/login');
    };

    const isLoja = type === 'loja';

    const menuItems = isLoja ? [
        { section: 'OPERAÇÃO DIÁRIA' },
        { label: 'Painel Loja', icon: LayoutDashboard, href: '/loja' },
        { label: 'Nova Venda (PDV)', icon: ShoppingBag, href: '/loja/nova-venda' },
        { label: 'Gerir Estoque', icon: Package, href: '/loja/estoque' },
        { label: 'Histórico Vendas', icon: Tags, href: '/loja/vendas' },
        { label: 'Notas Fiscais', icon: FileText, href: '/loja/notas-fiscais' },
    ] : [
        { section: 'DASHBOARD' },
        { label: 'Dashboard', icon: LayoutDashboard, href: '/gestor' },
        { section: 'MÓDULOS' },
        { label: 'Lojas', icon: Store, href: '/gestor/lojas' },
        { label: 'Produtos', icon: Package, href: '/gestor/produtos' },
        { label: 'Estoque', icon: HardDrive, href: '/gestor/estoque' },
        { label: 'Vendedores', icon: UserCheck, href: '/gestor/vendedores' },
        { label: 'Vendas', icon: Tags, href: '/gestor/performance-rede' },
        { section: 'SISTEMA' },
        { label: 'Logs', icon: History, href: '/gestor/logs' },
        { label: 'Configurações', icon: Settings, href: '/gestor/configuracoes' },
    ];

    return (
        <aside className="sidebar">
            <div className="sidebar-header">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shadow-lg shadow-primary-glow">
                        <Globe size={24} color="white" />
                    </div>
                    <div>
                        <div className="sidebar-logo">COOPERCAR</div>
                        <div className="text-[10px] text-primary font-black uppercase tracking-widest">
                            {type === 'gestor' ? 'ADMIN CENTER' : 'STORE UNIT'}
                        </div>
                    </div>
                </div>
            </div>

            <nav className="sidebar-nav">
                {menuItems.map((item: any, idx) => (
                    item.section ? (
                        <div key={idx} className="sidebar-section mt-6 first:mt-2 mb-2 px-4 text-[10px] font-black text-secondary tracking-widest uppercase">
                            {item.section}
                        </div>
                    ) : (
                        <Link
                            key={idx}
                            href={item.href}
                            className={`nav-item ${pathname === item.href ? 'active' : ''}`}
                        >
                            <item.icon className="nav-icon" size={18} />
                            <span>{item.label}</span>
                            {pathname === item.href && (
                                <div className="ml-auto w-1 h-4 rounded-full bg-primary" />
                            )}
                        </Link>
                    )
                ))}
            </nav>

            <div className="p-4 border-t border-border">
                <button
                    onClick={handleLogout}
                    className="nav-item w-full text-error hover:bg-error/10 hover:text-error transition-all"
                >
                    <LogOut className="nav-icon" size={18} />
                    <span>Sair do Sistema</span>
                </button>
            </div>
        </aside>
    );
}
