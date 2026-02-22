'use client';
import React, { useState, useEffect } from 'react';
import LayoutWrapper from '@/components/LayoutWrapper';
import {
    Search, Calendar, Filter, Eye, FileText,
    ChevronRight, ArrowUpDown, X, Printer, RefreshCw
} from 'lucide-react';
import { useToast } from '@/components/Toast';

interface User {
    id: number;
    nome: string;
    email: string;
    perfil: 'gerente' | 'vendedor' | 'admin';
    lojaId: number;
    // Add other user properties as needed
}

interface Vendedor {
    id: number;
    nome: string;
}

interface VendaItem {
    id: number;
    codigo_interno: string;
    produto_nome: string;
    quantidade: number;
    preco_unitario: number;
    subtotal: number;
}

interface Venda {
    id: number;
    codigo_venda: string;
    created_at: string;
    cliente_nome: string;
    vendedor_nome: string;
    qtd_itens: number;
    valor_total: number;
    forma_pagamento: string;
    status: 'concluida' | 'cancelada';
    // Properties specific to selectedVenda details
    cliente_cpf_cnpj?: string;
    cliente_telefone?: string;
    numero_nf?: string;
    itens?: VendaItem[];
    subtotal?: number;
    desconto_valor?: number;
}

export default function LojaVendas() {
    const [data, setData] = useState<Venda[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedVenda, setSelectedVenda] = useState<Venda | null>(null);
    const [filters, setFilters] = useState({
        inicio: '',
        fim: '',
        vendedor_id: '',
        forma_pagamento: ''
    });
    const [user, setUser] = useState<User | null>(null);
    const [vendedores, setVendedores] = useState<Vendedor[]>([]);
    const { error, info, success } = useToast();

    useEffect(() => {
        const rawUser = localStorage.getItem('coopercar_user');
        const u: User | null = rawUser ? JSON.parse(rawUser) : null;
        setUser(u);
        fetchData();
        if (u?.perfil === 'gerente') {
            fetchVendedores(u.lojaId);
        }
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('coopercar_token');
            const params = new URLSearchParams({
                data_inicio: filters.inicio,
                data_fim: filters.fim,
                vendedor_id: filters.vendedor_id,
                forma_pagamento: filters.forma_pagamento
            });
            const res = await fetch(`/api/vendas?${params}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const result = await res.json();
            if (result.success) setData(result.data.vendas);
        } catch {
            error('Erro ao buscar vendas');
        } finally {
            setLoading(false);
        }
    };

    const fetchVendedores = async (lojaId: number | string) => {
        const token = localStorage.getItem('coopercar_token');
        const res = await fetch(`/api/usuarios?loja_id=${lojaId}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const d = await res.json();
        if (d.success) setVendedores(d.data.vendedores);
    };

    const handleVerDetalhes = async (id: number | string) => {
        const token = localStorage.getItem('coopercar_token');
        const res = await fetch(`/api/vendas/${id}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const result = await res.json();
        if (result.success) setSelectedVenda(result.data);
    };

    const totalPeriodo = data.reduce((acc, v) => acc + v.valor_total, 0);
    const ticketMedio = data.length > 0 ? totalPeriodo / data.length : 0;

    return (
        <LayoutWrapper type="loja" allowedProfiles={['gerente', 'vendedor']}>
            <div className="page-header mb-8 flex flex-col md:flex-row justify-between items-start md:items-center">
                <div>
                    <h1 className="text-3xl font-black text-white tracking-tight mb-1">Histórico de Vendas</h1>
                    <p className="text-sm font-medium text-primary tracking-widest uppercase">Consulte todas as vendas realizadas e detalhes fiscais</p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                <div className="card bg-black/60 border border-white/5 backdrop-blur-xl p-6 rounded-2xl relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl -mr-10 -mt-10 transition-all group-hover:bg-primary/20"></div>
                    <div className="text-sm font-bold text-muted uppercase tracking-widest mb-2 relative z-10">Total no Período</div>
                    <div className="text-3xl font-black text-white tracking-tighter relative z-10">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalPeriodo)}</div>
                </div>
                <div className="card bg-black/60 border border-white/5 backdrop-blur-xl p-6 rounded-2xl relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-secondary/10 rounded-full blur-3xl -mr-10 -mt-10 transition-all group-hover:bg-secondary/20"></div>
                    <div className="text-sm font-bold text-muted uppercase tracking-widest mb-2 relative z-10">Qtd. de Vendas</div>
                    <div className="text-3xl font-black text-white tracking-tighter relative z-10">{data.length} <span className="text-base text-muted font-normal tracking-wide">operações</span></div>
                </div>
                <div className="card bg-black/60 border border-white/5 backdrop-blur-xl p-6 rounded-2xl relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl -mr-10 -mt-10 transition-all group-hover:bg-primary/20"></div>
                    <div className="text-sm font-bold text-muted uppercase tracking-widest mb-2 relative z-10">Ticket Médio</div>
                    <div className="text-3xl font-black text-white tracking-tighter relative z-10">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(ticketMedio)}</div>
                </div>
            </div>

            <div className="card mb-6 overflow-hidden border border-white/5 bg-black/60 backdrop-blur-xl rounded-2xl">
                <div className="filter-bar p-6 border-b border-border/50 flex flex-wrap gap-4 items-end bg-black/40">
                    <div className="form-group min-w-[150px]">
                        <label className="text-xs font-bold text-muted uppercase tracking-widest mb-2 block">Data Início</label>
                        <input type="date" className="form-input w-full bg-white/5 border border-white/10 rounded-xl text-white py-3 px-4 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all [color-scheme:dark]" value={filters.inicio} onChange={e => setFilters({ ...filters, inicio: e.target.value })} />
                    </div>
                    <div className="form-group min-w-[150px]">
                        <label className="text-xs font-bold text-muted uppercase tracking-widest mb-2 block">Data Fim</label>
                        <input type="date" className="form-input w-full bg-white/5 border border-white/10 rounded-xl text-white py-3 px-4 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all [color-scheme:dark]" value={filters.fim} onChange={e => setFilters({ ...filters, fim: e.target.value })} />
                    </div>
                    {user?.perfil === 'gerente' && (
                        <div className="form-group flex-1 min-w-[150px]">
                            <label className="text-xs font-bold text-muted uppercase tracking-widest mb-2 block">Vendedor</label>
                            <select className="form-select w-full bg-white/5 border border-white/10 rounded-xl text-white py-3 px-4 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all font-medium appearance-none" value={filters.vendedor_id} onChange={e => setFilters({ ...filters, vendedor_id: e.target.value })}>
                                <option value="" className="bg-bg-dark text-white">Todos</option>
                                {vendedores.map(v => <option key={v.id} value={v.id} className="bg-bg-dark text-white">{v.nome}</option>)}
                            </select>
                        </div>
                    )}
                    <div className="form-group flex-1 min-w-[150px]">
                        <label className="text-xs font-bold text-muted uppercase tracking-widest mb-2 block">Pagamento</label>
                        <select className="form-select w-full bg-white/5 border border-white/10 rounded-xl text-white py-3 px-4 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all font-medium appearance-none" value={filters.forma_pagamento} onChange={e => setFilters({ ...filters, forma_pagamento: e.target.value })}>
                            <option value="" className="bg-bg-dark text-white">Todas as Formas</option>
                            <option value="PIX" className="bg-bg-dark text-white">PIX</option>
                            <option value="Cartão de Crédito" className="bg-bg-dark text-white">Cartão de Crédito</option>
                            <option value="Dinheiro" className="bg-bg-dark text-white">Dinheiro</option>
                        </select>
                    </div>
                    <button className="btn bg-primary hover:bg-primary/80 text-white shadow-[0_0_20px_rgba(13,108,242,0.4)] border-none transition-all px-8 py-3 rounded-xl h-[46px]" onClick={fetchData}>Filtrar</button>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-max">
                        <thead>
                            <tr>
                                <th className="bg-[#0a0c10]/80 border-b border-white/10 py-4 px-6 font-semibold font-bold text-xs text-muted uppercase tracking-widest">Venda ID</th>
                                <th className="bg-[#0a0c10]/80 border-b border-white/10 py-4 px-6 font-semibold font-bold text-xs text-muted uppercase tracking-widest">Data/Hora</th>
                                <th className="bg-[#0a0c10]/80 border-b border-white/10 py-4 px-6 font-semibold font-bold text-xs text-muted uppercase tracking-widest">Cliente</th>
                                <th className="bg-[#0a0c10]/80 border-b border-white/10 py-4 px-6 font-semibold font-bold text-xs text-muted uppercase tracking-widest">Vendedor</th>
                                <th className="bg-[#0a0c10]/80 border-b border-white/10 py-4 px-6 font-semibold font-bold text-xs text-muted uppercase tracking-widest text-center">Itens</th>
                                <th className="bg-[#0a0c10]/80 border-b border-white/10 py-4 px-6 font-semibold font-bold text-xs text-muted uppercase tracking-widest text-right">Valor Total</th>
                                <th className="bg-[#0a0c10]/80 border-b border-white/10 py-4 px-6 font-semibold font-bold text-xs text-muted uppercase tracking-widest">Pagamento</th>
                                <th className="bg-[#0a0c10]/80 border-b border-white/10 py-4 px-6 font-semibold font-bold text-xs text-muted uppercase tracking-widest">Status</th>
                                <th className="bg-[#0a0c10]/80 border-b border-white/10 py-4 px-6"></th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.map((v: any) => (
                                <tr key={v.id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.04] cursor-pointer transition-colors group" onClick={() => handleVerDetalhes(v.id)}>
                                    <td className="py-4 px-6 font-mono font-bold text-sm text-white group-hover:text-primary transition-colors">{v.codigo_venda}</td>
                                    <td className="py-4 px-6 text-sm text-muted font-mono">{new Date(v.created_at).toLocaleString('pt-BR')}</td>
                                    <td className="py-4 px-6 text-sm text-white font-medium">{v.cliente_nome}</td>
                                    <td className="py-4 px-6 text-sm text-muted">{v.vendedor_nome}</td>
                                    <td className="py-4 px-6 text-center text-sm font-bold text-white">{v.qtd_itens} it.</td>
                                    <td className="py-4 px-6 font-black text-primary text-right tracking-tight">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v.valor_total)}</td>
                                    <td className="py-4 px-6">
                                        <div className="inline-flex items-center justify-center h-7 rounded-md px-3 text-[10px] font-black uppercase tracking-widest bg-primary/10 text-primary border border-primary/20">
                                            {v.forma_pagamento}
                                        </div>
                                    </td>
                                    <td className="py-4 px-6">
                                        <div className={`inline-flex items-center justify-center h-7 rounded-md px-3 text-[10px] font-black uppercase tracking-widest border ${v.status === 'concluida' ? 'bg-success/10 text-success border-success/20' : 'bg-error/10 text-error border-error/20'
                                            }`}>
                                            {v.status === 'concluida' ? 'Concluída' : 'Cancelada'}
                                        </div>
                                    </td>
                                    <td className="py-4 px-6 text-right">
                                        <Eye size={18} className="text-muted group-hover:text-white transition-colors" />
                                    </td>
                                </tr>
                            ))}
                            {(!data || data.length === 0) && (
                                <tr>
                                    <td colSpan={9} className="text-center py-16">
                                        <div className="flex flex-col items-center justify-center opacity-50">
                                            <FileText size={48} className="text-muted mb-4" />
                                            <p className="text-muted font-bold tracking-widest uppercase">Nenhuma venda encontrada no período</p>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {selectedVenda && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fadeIn" onClick={() => setSelectedVenda(null)}>
                    <div className="bg-[#0a0c10] border border-white/10 rounded-2xl w-full max-w-[800px] shadow-[0_0_40px_rgba(0,0,0,0.8)] flex flex-col max-h-[90vh] overflow-hidden" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-between p-6 border-b border-white/10 bg-white/[0.02]">
                            <h3 className="text-xl font-black text-white flex items-center gap-2">Detalhes da Venda <span className="text-primary font-mono ml-2">#{selectedVenda.codigo_venda}</span></h3>
                            <button className="text-muted hover:text-white transition-colors p-1" onClick={() => setSelectedVenda(null)}><X size={20} /></button>
                        </div>

                        <div className="overflow-y-auto p-6 flex-1 custom-scrollbar">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                                <div className="bg-white/[0.02] border border-white/5 p-5 rounded-xl">
                                    <h4 className="text-xs font-black uppercase text-muted mb-4 tracking-widest flex items-center gap-2"><FileText size={14} className="text-primary" /> Dados do Cliente</h4>
                                    <p className="text-white font-bold text-lg mb-1">{selectedVenda.cliente_nome}</p>
                                    <p className="text-sm text-muted font-mono mb-1">CPF/CNPJ: <span className="text-white">{selectedVenda.cliente_cpf_cnpj || 'Não informado'}</span></p>
                                    <p className="text-sm text-muted font-mono">Tel: <span className="text-white">{selectedVenda.cliente_telefone || '-'}</span></p>
                                </div>
                                <div className="bg-white/[0.02] border border-white/5 p-5 rounded-xl">
                                    <h4 className="text-xs font-black uppercase text-muted mb-4 tracking-widest flex items-center gap-2"><FileText size={14} className="text-primary" /> Informações Finais</h4>
                                    <p className="text-sm text-muted mb-2">Vendedor: <span className="text-white font-bold">{selectedVenda.vendedor_nome}</span></p>
                                    <p className="text-sm text-muted mb-2 flex items-center gap-2">Pagamento:
                                        <span className="inline-flex items-center justify-center h-6 rounded px-2 text-[10px] font-black uppercase tracking-widest bg-primary/10 text-primary border border-primary/20">
                                            {selectedVenda.forma_pagamento}
                                        </span>
                                    </p>
                                    <p className="text-sm text-muted">NF: <span className="font-mono text-white bg-white/5 px-2 py-0.5 rounded">{selectedVenda.numero_nf || 'Não emitida'}</span></p>
                                </div>
                            </div>

                            <div className="border border-white/10 rounded-xl overflow-hidden mb-6">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr>
                                            <th className="bg-[#0a0c10]/80 border-b border-white/10 py-3 px-4 font-semibold font-bold text-xs text-muted uppercase tracking-widest">Cod.</th>
                                            <th className="bg-[#0a0c10]/80 border-b border-white/10 py-3 px-4 font-semibold font-bold text-xs text-muted uppercase tracking-widest">Produto</th>
                                            <th className="bg-[#0a0c10]/80 border-b border-white/10 py-3 px-4 font-semibold font-bold text-xs text-muted uppercase tracking-widest text-center">Qtd</th>
                                            <th className="bg-[#0a0c10]/80 border-b border-white/10 py-3 px-4 font-semibold font-bold text-xs text-muted uppercase tracking-widest text-right">Unit. R$</th>
                                            <th className="bg-[#0a0c10]/80 border-b border-white/10 py-3 px-4 font-semibold font-bold text-xs text-primary uppercase tracking-widest text-right">Total R$</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {selectedVenda?.itens?.map((it: any) => (
                                            <tr key={it.id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.02]">
                                                <td className="py-3 px-4 font-mono text-xs text-muted">{it.codigo_interno}</td>
                                                <td className="py-3 px-4 text-sm font-medium text-white">{it.produto_nome}</td>
                                                <td className="py-3 px-4 text-center font-bold">{it.quantidade}</td>
                                                <td className="py-3 px-4 text-right font-mono text-sm">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(it.preco_unitario)}</td>
                                                <td className="py-3 px-4 text-right font-black text-white">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(it.subtotal)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            <div className="flex flex-col items-end gap-2 p-6 bg-white/[0.02] rounded-xl border border-white/5">
                                <div className="flex justify-between w-full max-w-[300px] text-muted text-sm font-bold">
                                    <span className="uppercase tracking-widest">Subtotal:</span>
                                    <span className="font-mono text-white">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(selectedVenda?.subtotal || 0)}</span>
                                </div>
                                <div className="flex justify-between w-full max-w-[300px] text-error text-sm font-bold">
                                    <span className="uppercase tracking-widest">Desconto:</span>
                                    <span className="font-mono">-{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(selectedVenda?.desconto_valor || 0)}</span>
                                </div>
                                <div className="flex justify-between w-full max-w-[300px] text-xl font-black text-primary border-t border-white/10 mt-3 pt-3">
                                    <span className="uppercase tracking-widest">Total:</span>
                                    <span className="font-mono">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(selectedVenda?.valor_total || 0)}</span>
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center justify-between p-6 border-t border-white/10 bg-white/[0.02]">
                            <div>
                                {selectedVenda.status === 'concluida' && (user?.perfil === 'gerente' || user?.perfil === 'admin') && (
                                    <button
                                        className="btn bg-error/10 hover:bg-error/20 text-error border border-error/20 transition-all font-bold px-4 py-2 rounded-lg flex items-center gap-2 text-sm"
                                        onClick={async () => {
                                            const motivo = prompt('Motivo do cancelamento:');
                                            if (motivo) {
                                                const res = await fetch('/api/vendas/cancelar', {
                                                    method: 'POST',
                                                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('coopercar_token')}` },
                                                    body: JSON.stringify({ venda_id: selectedVenda.id, motivo })
                                                });
                                                const r = await res.json();
                                                if (r.success) {
                                                    success('Venda cancelada e estoque estornado.');
                                                    setSelectedVenda(null);
                                                    fetchData();
                                                } else {
                                                    error(r.message);
                                                }
                                            }
                                        }}
                                    >
                                        <X size={16} /> Cancelar Venda
                                    </button>
                                )}
                            </div>
                            <div className="flex gap-3">
                                <button className="btn border border-white/10 bg-black/60 hover:bg-white/10 text-white transition-all px-6 py-2 rounded-lg text-sm font-bold" onClick={() => setSelectedVenda(null)}>Fechar</button>
                                <button className="btn bg-primary hover:bg-primary/80 text-white shadow-[0_0_15px_rgba(13,108,242,0.4)] border-none transition-all px-6 py-2 rounded-lg text-sm font-bold flex items-center gap-2" onClick={() => window.open(`/loja/nf-view?venda_id=${selectedVenda.id}`)}>
                                    <Printer size={16} /> Imprimir Recibo
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
            <style jsx>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 6px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: rgba(255,255,255,0.02);
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: rgba(255,255,255,0.1);
                    border-radius: 4px;
                }
            `}</style>
        </LayoutWrapper>
    );
}
