'use client';
import React, { useState, useEffect } from 'react';
import LayoutWrapper from '@/components/LayoutWrapper';
import {
    DollarSign, ShoppingBag, Target, AlertTriangle,
    ChevronRight, TrendingUp, Clock, User, PlusCircle,
    Package, Sparkles
} from 'lucide-react';
import { useToast } from '@/components/Toast';
import Link from 'next/link';

export default function LojaDashboard() {
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const { error } = useToast();

    useEffect(() => {
        async function fetchData() {
            try {
                const token = localStorage.getItem('coopercar_token');
                if (!token) {
                    setLoading(false);
                    return;
                }
                const res = await fetch('/api/dashboard/loja', {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const result = await res.json();
                if (result.success) {
                    setData(result.data);
                } else {
                    error('Erro ao carregar dados do dashboard');
                }
            } catch (err) {
                error('Falha na conexão com a API');
            } finally {
                setLoading(false);
            }
        }
        fetchData();
    }, []);

    if (loading) return (
        <div className="loading-screen">
            <div className="flex flex-col items-center gap-4">
                <div className="spinner"></div>
                <p className="text-sm font-black tracking-widest text-primary uppercase animate-pulse">Sincronizando Unidade...</p>
            </div>
        </div>
    );

    if (!data) return (
        <LayoutWrapper type="loja" allowedProfiles={['gerente', 'vendedor']}>
            <div className="card p-12 text-center">
                <AlertTriangle className="mx-auto text-warning mb-4" size={48} />
                <h2 className="text-xl font-bold mb-2">Dados Indisponíveis</h2>
                <p className="text-muted mb-6">Ops! Ocorreu um problema ao carregar as informações desta unidade.</p>
                <button className="btn btn-primary" onClick={() => window.location.reload()}>Recarregar Painel</button>
            </div>
        </LayoutWrapper>
    );

    return (
        <LayoutWrapper type="loja" allowedProfiles={['gerente', 'vendedor']}>
            <div className="page-header animate-fadeIn mb-8 flex flex-col md:flex-row justify-between items-start md:items-center">
                <div>
                    <h1 className="text-3xl font-black text-white tracking-tight mb-1">Olá, {data?.usuario?.nome?.split(' ')[0] || 'Equipe'}</h1>
                    <p className="text-sm font-medium text-primary tracking-widest uppercase">Resumo operacional de hoje, {new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long' })}</p>
                </div>
                <Link href="/loja/nova-venda" className="btn bg-primary hover:bg-primary/80 text-white shadow-[0_0_20px_rgba(13,108,242,0.4)] border-none px-6 py-3 rounded-xl flex items-center gap-2 mt-4 md:mt-0 font-bold transition-all hover:scale-105">
                    <PlusCircle size={20} />
                    <span>Nova Venda</span>
                </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                {/* Card Vendas Hoje */}
                <div className="card border border-primary/20 bg-black/60 backdrop-blur-xl relative overflow-hidden group hover:border-primary/50 transition-colors">
                    <div className="absolute top-0 left-0 w-1 h-full bg-primary shadow-[0_0_15px_rgba(13,108,242,0.8)]"></div>
                    <div className="p-6">
                        <div className="flex justify-between items-start mb-4">
                            <h3 className="text-muted text-sm font-bold uppercase tracking-widest">Vendas Hoje</h3>
                            <div className="p-2 bg-primary/10 rounded-lg text-primary">
                                <DollarSign size={20} />
                            </div>
                        </div>
                        <div className="text-3xl font-black text-white tracking-tight mb-2">
                            {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(data?.vendasHoje?.valor || 0)}
                        </div>
                        <div className="flex items-center gap-2 text-sm font-medium text-muted">
                            <span className="text-primary flex items-center gap-1 font-bold">
                                <TrendingUp size={14} />
                                {data?.vendasHoje?.qtd || 0}
                            </span>
                            unidades negociadas
                        </div>
                    </div>
                </div>

                {/* Card Meta Mensal */}
                <div className="card border border-white/5 bg-black/60 backdrop-blur-xl p-6 relative overflow-hidden">
                    <div className="flex justify-between items-start mb-4">
                        <h3 className="text-muted text-sm font-bold uppercase tracking-widest">Meta do Mês</h3>
                        <div className="p-2 bg-white/5 rounded-lg text-muted">
                            <Target size={20} />
                        </div>
                    </div>
                    <div className="text-2xl font-black text-white tracking-tight mb-2 flex flex-wrap items-baseline gap-2">
                        {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(data?.metaVendedor?.realizado || data?.vendasMes?.valor || 0)}
                        {data?.metaVendedor?.meta > 0 && (
                            <span className="text-sm font-bold text-muted tracking-normal whitespace-nowrap">/ {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(data?.metaVendedor?.meta)}</span>
                        )}
                    </div>
                    {data?.metaVendedor?.meta > 0 && (
                        <div className="mt-4">
                            <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                                <div className="h-full bg-primary rounded-full relative" style={{ width: `${Math.min(100, data.metaVendedor.percentual)}%` }}>
                                    <div className="absolute top-0 right-0 w-4 h-full bg-white/30 blur-[2px]"></div>
                                </div>
                            </div>
                            <div className="flex justify-between items-center mt-2">
                                <span className="text-xs text-muted font-bold">{data.metaVendedor.percentual.toFixed(1)}% atingido</span>
                            </div>
                        </div>
                    )}
                </div>

                {/* Card Alertas */}
                <div className={`card border ${data?.alertasEstoque?.length > 0 ? 'border-error/30 bg-error/5 shadow-[inset_0_0_20px_rgba(255,59,48,0.05)]' : 'border-white/5 bg-black/60'} backdrop-blur-xl p-6 relative overflow-hidden flex flex-col justify-between`}>
                    <div className="flex justify-between items-start mb-4">
                        <h3 className="text-muted text-sm font-bold uppercase tracking-widest">Alertas Críticos</h3>
                        <div className={`p-2 rounded-lg ${data?.alertasEstoque?.length > 0 ? 'bg-error/20 text-error' : 'bg-success/20 text-success'}`}>
                            {data?.alertasEstoque?.length > 0 ? <AlertTriangle size={20} /> : <Package size={20} />}
                        </div>
                    </div>
                    <div>
                        <div className={`text-2xl font-black tracking-tight mb-1 ${data?.alertasEstoque?.length > 0 ? 'text-error' : 'text-success'}`}>
                            {data?.alertasEstoque?.length || 0} itens
                        </div>
                        <div className="text-sm font-medium text-muted">em estado crítico no pátio.</div>
                    </div>
                    {data?.alertasEstoque?.length > 0 && (
                        <Link href="/loja/estoque" className="absolute bottom-6 right-6 text-error opacity-70 hover:opacity-100 flex items-center gap-1 text-xs font-bold uppercase tracking-widest transition-opacity cursor-pointer">
                            Verificar <ChevronRight size={14} />
                        </Link>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Desempenho da Equipe */}
                <div className="lg:col-span-1 flex flex-col gap-6">
                    <div className="card bg-black/60 border border-white/5 backdrop-blur-xl p-6">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-white font-black text-lg">Desempenho da Equipe</h2>
                            <User size={18} className="text-muted" />
                        </div>

                        <div className="flex flex-col gap-4">
                            {data?.rankingVendedores?.slice(0, 4).map((v: any, idx: number) => (
                                <div key={v.id} className="flex items-center gap-4 p-3 rounded-xl hover:bg-white/5 transition-colors group">
                                    <div className="w-10 h-10 rounded-full bg-primary/20 text-primary flex items-center justify-center font-black text-sm border border-primary/30 shrink-0 relative">
                                        {v.nome.charAt(0)}
                                        {idx === 0 && <Sparkles size={12} className="absolute -top-1 -right-1 text-warning" />}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h4 className="text-white font-bold text-sm truncate">{v.nome}</h4>
                                        <p className="text-xs text-muted font-medium">{v.qtd_vendas} vendas efetuadas</p>
                                    </div>
                                    <div className="text-right shrink-0">
                                        <div className="text-primary font-black text-sm">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(v.valor_total)}</div>
                                        <div className="text-[10px] text-muted font-bold uppercase tracking-widest mt-0.5">Hoje</div>
                                    </div>
                                </div>
                            ))}
                            {(!data?.rankingVendedores || data.rankingVendedores.length === 0) && (
                                <div className="text-center py-8 text-muted text-sm font-medium">Nenhum dado de equipe.</div>
                            )}
                        </div>
                        <Link href="/loja/vendas" className="block text-center mt-6 text-xs text-primary font-bold uppercase tracking-widest hover:underline">
                            Ver Relatório Completo
                        </Link>
                    </div>
                </div>

                {/* Ultimas Transacoes */}
                <div className="lg:col-span-2">
                    <div className="card bg-black/60 border border-white/5 backdrop-blur-xl p-6 h-full flex flex-col">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-white font-black text-lg">Últimas Transações</h2>
                            <Clock size={18} className="text-muted" />
                        </div>

                        <div className="flex-1 overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="border-b border-white/5 text-xs text-muted uppercase tracking-widest">
                                        <th className="pb-3 font-semibold font-bold">Cliente</th>
                                        <th className="pb-3 font-semibold font-bold">Cód. Venda</th>
                                        <th className="pb-3 font-semibold font-bold">Vendedor</th>
                                        <th className="pb-3 font-semibold font-bold text-right">Valor</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data?.ultimasVendas?.map((v: any) => (
                                        <tr key={v.id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.02] transition-colors">
                                            <td className="py-4 text-sm text-white font-medium">{v.cliente_nome}</td>
                                            <td className="py-4 text-sm text-muted font-mono">{v.codigo_venda}</td>
                                            <td className="py-4 text-sm text-muted">{v.vendedor_nome.split(' ')[0]}</td>
                                            <td className="py-4 text-sm text-primary font-black text-right">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v.valor_total)}</td>
                                        </tr>
                                    ))}
                                    {(!data?.ultimasVendas || data.ultimasVendas.length === 0) && (
                                        <tr><td colSpan={4} className="text-center py-12 text-muted font-bold text-xs">Nenhuma transação registrada hoje.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </LayoutWrapper>
    );
}
