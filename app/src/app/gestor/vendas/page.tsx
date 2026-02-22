'use client';
import React, { useState, useEffect } from 'react';
import LayoutWrapper from '@/components/LayoutWrapper';
import {
    Search, Eye, Printer, X, Download,
    MapPin, ShoppingBag, FileText, Filter
} from 'lucide-react';
import { useToast } from '@/components/Toast';

export default function GestorVendas() {
    const [data, setData] = useState<any[]>([]);
    const [lojas, setLojas] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({
        loja_id: '',
        inicio: '',
        fim: ''
    });
    const { error } = useToast();

    useEffect(() => {
        fetchData();
        fetch('/api/lojas').then(r => r.json()).then(d => d.success && setLojas(d.data));
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('coopercar_token');
            const params = new URLSearchParams({
                loja_id: filters.loja_id,
                data_inicio: filters.inicio,
                data_fim: filters.fim
            });
            const res = await fetch(`/api/vendas?${params}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const result = await res.json();
            if (result.success) setData(result.data.vendas);
        } catch {
            error('Erro ao buscar consolidados de vendas');
        } finally {
            setLoading(false);
        }
    };

    return (
        <LayoutWrapper type="gestor" allowedProfiles={['gestor']}>
            <div className="page-header mb-8 flex flex-col md:flex-row justify-between items-start md:items-center">
                <div>
                    <h1 className="text-3xl font-black text-white tracking-tight mb-1">Relatório Geral de Vendas</h1>
                    <p className="text-sm font-medium text-primary tracking-widest uppercase">Acesso completo a todas as transações da rede de lojas</p>
                </div>
                <button className="btn mt-4 md:mt-0 bg-success/20 text-success border border-success/30 hover:bg-success/30 hover:shadow-[0_0_15px_rgba(16,185,129,0.3)] transition-all font-bold px-6 py-3 rounded-xl flex items-center gap-2">
                    <Download size={18} /> Exportar Excel
                </button>
            </div>

            <div className="card mb-6 overflow-hidden border border-white/5 bg-black/60 backdrop-blur-xl rounded-2xl">
                <div className="filter-bar p-6 border-b border-border/50 flex flex-wrap gap-4 items-end bg-black/40">
                    <div className="form-group flex-1 min-w-[200px]">
                        <label className="text-xs font-bold text-muted uppercase tracking-widest mb-2 block">Unidade/Loja</label>
                        <select className="form-select w-full bg-white/5 border border-white/10 rounded-xl text-white py-3 px-4 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all font-medium appearance-none" value={filters.loja_id} onChange={e => setFilters({ ...filters, loja_id: e.target.value })}>
                            <option value="" className="bg-bg-dark">Todas as Unidades</option>
                            {lojas.map(l => <option key={l.id} value={l.id} className="bg-bg-dark">{l.nome}</option>)}
                        </select>
                    </div>
                    <div className="form-group min-w-[150px]">
                        <label className="text-xs font-bold text-muted uppercase tracking-widest mb-2 block">Data Início</label>
                        <input type="date" className="form-input w-full bg-white/5 border border-white/10 rounded-xl text-white py-3 px-4 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all [color-scheme:dark]" value={filters.inicio} onChange={e => setFilters({ ...filters, inicio: e.target.value })} />
                    </div>
                    <div className="form-group min-w-[150px]">
                        <label className="text-xs font-bold text-muted uppercase tracking-widest mb-2 block">Data Fim</label>
                        <input type="date" className="form-input w-full bg-white/5 border border-white/10 rounded-xl text-white py-3 px-4 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all [color-scheme:dark]" value={filters.fim} onChange={e => setFilters({ ...filters, fim: e.target.value })} />
                    </div>
                    <button className="btn bg-primary hover:bg-primary/80 text-white shadow-[0_0_20px_rgba(13,108,242,0.4)] border-none transition-all px-8 py-3 rounded-xl h-[46px]" onClick={fetchData}>Atualizar</button>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-max">
                        <thead>
                            <tr>
                                <th className="bg-[#0a0c10]/80 border-b border-white/10 py-4 px-6 font-semibold font-bold text-xs text-muted uppercase tracking-widest">Data</th>
                                <th className="bg-[#0a0c10]/80 border-b border-white/10 py-4 px-6 font-semibold font-bold text-xs text-muted uppercase tracking-widest">Unidade</th>
                                <th className="bg-[#0a0c10]/80 border-b border-white/10 py-4 px-6 font-semibold font-bold text-xs text-muted uppercase tracking-widest">Venda Ref.</th>
                                <th className="bg-[#0a0c10]/80 border-b border-white/10 py-4 px-6 font-semibold font-bold text-xs text-muted uppercase tracking-widest">Cliente</th>
                                <th className="bg-[#0a0c10]/80 border-b border-white/10 py-4 px-6 font-semibold font-bold text-xs text-muted uppercase tracking-widest text-right">Valor Total</th>
                                <th className="bg-[#0a0c10]/80 border-b border-white/10 py-4 px-6 font-semibold font-bold text-xs text-muted uppercase tracking-widest">Pagamento</th>
                                <th className="bg-[#0a0c10]/80 border-b border-white/10 py-4 px-6 font-semibold font-bold text-xs text-muted uppercase tracking-widest text-center">Ações</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.map((v: any) => (
                                <tr key={v.id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.02] transition-colors group">
                                    <td className="py-4 px-6 text-sm text-muted font-mono">{new Date(v.created_at).toLocaleDateString('pt-BR')}</td>
                                    <td className="py-4 px-6">
                                        <div className="flex items-center gap-2">
                                            <MapPin size={14} className="text-primary" />
                                            <span className="font-bold text-white tracking-wide">{v.loja_nome}</span>
                                        </div>
                                    </td>
                                    <td className="py-4 px-6 font-mono text-xs text-muted font-bold">{v.codigo_venda}</td>
                                    <td className="py-4 px-6 text-sm text-white">{v.cliente_nome}</td>
                                    <td className="py-4 px-6 font-black text-primary text-right tracking-tight">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v.valor_total)}</td>
                                    <td className="py-4 px-6">
                                        <div className="inline-flex items-center justify-center h-7 rounded-md px-3 text-[10px] font-black uppercase tracking-widest bg-primary/10 text-primary border border-primary/20">
                                            {v.forma_pagamento}
                                        </div>
                                    </td>
                                    <td className="py-4 px-6 text-center">
                                        <div className="flex justify-center gap-2">
                                            <button className="text-muted hover:text-white transition-colors p-2 bg-white/5 hover:bg-white/10 rounded-lg" title="Ver Detalhes" onClick={() => window.open(`/loja/nf-view?venda_id=${v.id}`)}>
                                                <Eye size={16} />
                                            </button>
                                            <button className="text-muted hover:text-primary transition-colors p-2 bg-white/5 hover:bg-primary/10 rounded-lg" title="Imprimir Recibo">
                                                <FileText size={16} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {(!data || data.length === 0) && (
                                <tr>
                                    <td colSpan={7} className="text-center py-16">
                                        <div className="flex flex-col items-center justify-center opacity-50">
                                            <ShoppingBag size={48} className="text-muted mb-4" />
                                            <p className="text-muted font-bold tracking-widest uppercase">Nenhuma venda encontrada para os filtros selecionados</p>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </LayoutWrapper>
    );
}
