'use client';
import React, { useState, useEffect } from 'react';
import LayoutWrapper from '@/components/LayoutWrapper';
import {
    Package, Search, Filter, RefreshCw, AlertCircle,
    ArrowRightLeft, Plus, History, Hash, X, Save, Truck
} from 'lucide-react';
import { useToast } from '@/components/Toast';

export default function GestorEstoque() {
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [filterStatus, setFilterStatus] = useState('todos');
    const { error, success, info } = useToast();

    // Modals
    const [modalEntrada, setModalEntrada] = useState(false);
    const [modalTransfer, setModalTransfer] = useState(false);

    // Form States
    const [formData, setFormData] = useState<any>({
        loja_id: '',
        itens: [{ produto_id: '', quantidade: 1, preco_custo_unitario: 0 }],
        fornecedor_id: '',
        numero_nf_fornecedor: '',
        loja_origem_id: '',
        loja_destino_id: ''
    });

    const [allProducts, setAllProducts] = useState<any[]>([]);
    const [allLojas, setAllLojas] = useState<any[]>([]);
    const [allFornecedores, setAllFornecedores] = useState<any[]>([]);

    useEffect(() => {
        fetchData();
        loadAuxData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('coopercar_token');
            const params = new URLSearchParams({
                view: 'geral',
                search,
                status: filterStatus
            });
            const res = await fetch(`/api/estoque?${params}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const result = await res.json();
            if (result.success) setData(result.data);
        } catch {
            error('Erro ao buscar estoque central');
        } finally {
            setLoading(false);
        }
    };

    const loadAuxData = async () => {
        const [p, l, f] = await Promise.all([
            fetch('/api/produtos').then(r => r.json()),
            fetch('/api/lojas').then(r => r.json()),
            fetch('/api/fornecedores').then(r => r.json())
        ]);
        if (p.success) setAllProducts(p.data);
        if (l.success) setAllLojas(l.data);
        if (f.success) setAllFornecedores(f.data);
    };

    const handleEntradaSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const res = await fetch('/api/entradas', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('coopercar_token')}` },
                body: JSON.stringify(formData)
            });
            const result = await res.json();
            if (result.success) {
                success('Entrada registrada com sucesso');
                setModalEntrada(false);
                fetchData();
            } else {
                error(result.message);
            }
        } catch {
            error('Falha ao registrar entrada');
        }
    };

    const handleTransferSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const res = await fetch('/api/transferencias', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('coopercar_token')}` },
                body: JSON.stringify({
                    loja_origem_id: formData.loja_origem_id,
                    loja_destino_id: formData.loja_destino_id,
                    itens: formData.itens
                })
            });
            const result = await res.json();
            if (result.success) {
                success('Transferência concluída');
                setModalTransfer(false);
                fetchData();
            } else {
                error(result.message);
            }
        } catch {
            error('Falha ao processar transferência');
        }
    };

    if (loading && !data) return <div className="loading-screen"><div className="spinner"></div></div>;

    return (
        <LayoutWrapper type="gestor" allowedProfiles={['gestor']}>
            <div className="page-header mb-8 flex flex-col md:flex-row justify-between items-start md:items-center">
                <div>
                    <h1 className="text-3xl font-black text-white tracking-tight mb-1">Estoque Consolidado</h1>
                    <p className="text-sm font-medium text-primary tracking-widest uppercase">Gestão matricial de suprimentos da rede</p>
                </div>
                <div className="flex gap-3 mt-4 md:mt-0">
                    <button className="btn border border-white/10 bg-black/60 backdrop-blur-md hover:bg-white/10 text-white shadow-lg transition-all flex items-center gap-2" onClick={() => setModalTransfer(true)}>
                        <ArrowRightLeft size={18} className="text-primary" /> Transferência
                    </button>
                    <button className="btn bg-primary hover:bg-primary/80 text-white shadow-[0_0_20px_rgba(13,108,242,0.4)] border-none transition-all flex items-center gap-2" onClick={() => setModalEntrada(true)}>
                        <Plus size={18} /> Registrar Entradas
                    </button>
                </div>
            </div>

            <div className="card mb-6 overflow-hidden border border-white/5 bg-black/60 backdrop-blur-xl rounded-2xl">
                <div className="filter-bar p-6 border-b border-border/50 flex flex-wrap gap-4 items-center bg-black/40">
                    <div className="search-wrapper flex-1 min-w-[300px] relative">
                        <Search className="search-icon absolute left-4 top-1/2 -translate-y-1/2 text-muted" size={18} />
                        <input className="form-input w-full pl-12 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-muted focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all" placeholder="Buscar por produto (nome ou código interno)..." value={search} onChange={e => setSearch(e.target.value)} onKeyUp={e => e.key === 'Enter' && fetchData()} />
                    </div>
                    <select className="form-select w-auto bg-white/5 border border-white/10 rounded-xl text-white py-3 px-4 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all font-medium appearance-none" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
                        <option value="todos" className="bg-bg-dark">Todos Status</option>
                        <option value="baixo" className="bg-bg-dark text-warning">Abaixo do Mínimo</option>
                        <option value="esgotado" className="bg-bg-dark text-error">Esgotados</option>
                    </select>
                    <button className="btn bg-primary/20 text-primary border border-primary/30 hover:bg-primary/30 hover:shadow-[0_0_15px_rgba(13,108,242,0.3)] transition-all font-bold px-6 py-3 rounded-xl" onClick={fetchData}>Atualizar</button>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-max">
                        <thead>
                            <tr>
                                <th className="sticky-col bg-[#0a0c10] border-b border-white/10 py-4 px-6 font-semibold font-bold text-xs text-muted uppercase tracking-widest z-20">Produto / Código</th>
                                {data?.lojas.map((l: any) => (
                                    <th key={l.id} className="text-center bg-[#0a0c10]/80 border-b border-white/10 py-4 px-4 font-semibold font-bold text-xs text-muted uppercase tracking-widest">{l.nome}</th>
                                ))}
                                <th className="text-center bg-primary/10 border-b border-white/10 py-4 px-6 font-black text-xs text-primary uppercase tracking-widest shadow-[inset_1px_0_0_rgba(13,108,242,0.2)]">Total Rede</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data?.produtos.map((p: any) => (
                                <tr key={p.id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.02] transition-colors group">
                                    <td className="sticky-col bg-[#0a0c10] group-hover:bg-[#0f1117] py-4 px-6 transition-colors shadow-[4px_0_8px_rgba(0,0,0,0.5)] z-10 border-r border-white/5">
                                        <div className="font-bold text-sm text-white group-hover:text-primary transition-colors">{p.nome}</div>
                                        <div className="text-[10px] text-muted font-mono tracking-widest mt-1">{p.codigo}</div>
                                    </td>
                                    {data.lojas.map((l: any) => {
                                        const qtd = p.lojas[l.id] || 0;
                                        return (
                                            <td key={l.id} className="text-center py-4 px-4 border-r border-white/5">
                                                <div className={`inline-flex items-center justify-center min-w-[32px] h-8 rounded-lg px-2 text-sm font-black ${qtd === 0 ? 'bg-error/10 text-error border border-error/20' :
                                                    qtd < 5 ? 'bg-warning/10 text-warning border border-warning/20' :
                                                        'bg-success/5 text-success/80'
                                                    }`}>
                                                    {qtd}
                                                </div>
                                            </td>
                                        );
                                    })}
                                    <td className="text-center py-4 px-6 bg-primary/5 font-black text-lg text-primary shadow-[inset_1px_0_0_rgba(13,108,242,0.1)]">
                                        {(Object.values(p.lojas) as number[]).reduce((a: number, b: number) => a + b, 0)}
                                    </td>
                                </tr>
                            ))}
                            {(!data?.produtos || data.produtos.length === 0) && (
                                <tr>
                                    <td colSpan={(data?.lojas?.length || 0) + 2} className="text-center py-16">
                                        <div className="flex flex-col items-center justify-center opacity-50">
                                            <Package size={48} className="text-muted mb-4" />
                                            <p className="text-muted font-bold tracking-widest uppercase">Nenhum produto encontrado no estoque</p>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Modal Entrada */}
            {modalEntrada && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fadeIn">
                    <div className="bg-[#0a0c10] border border-white/10 rounded-2xl w-full max-w-[600px] shadow-[0_0_40px_rgba(0,0,0,0.8)] flex flex-col max-h-[90vh] overflow-hidden">
                        <div className="flex items-center justify-between p-6 border-b border-white/10 bg-white/[0.02]">
                            <h3 className="text-lg font-black text-white flex items-center gap-2"><Truck size={20} className="text-primary" /> Entrada de Mercadoria</h3>
                            <button className="text-muted hover:text-white transition-colors p-1" onClick={() => setModalEntrada(false)}><X size={20} /></button>
                        </div>
                        <div className="overflow-y-auto p-6 flex-1 custom-scrollbar">
                            <form onSubmit={handleEntradaSubmit} className="flex flex-col gap-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="flex flex-col gap-2">
                                        <label className="text-xs font-bold text-muted uppercase tracking-widest">Loja de Destino</label>
                                        <select className="form-select bg-white/5 border border-white/10 rounded-xl text-white outline-none focus:border-primary px-4 py-3 appearance-none" required value={formData.loja_id} onChange={e => setFormData({ ...formData, loja_id: e.target.value })}>
                                            <option value="" className="bg-bg-dark text-muted">Selecione...</option>
                                            {allLojas.map(l => <option className="bg-bg-dark text-white" key={l.id} value={l.id}>{l.nome}</option>)}
                                        </select>
                                    </div>
                                    <div className="flex flex-col gap-2">
                                        <label className="text-xs font-bold text-muted uppercase tracking-widest">Fornecedor</label>
                                        <select className="form-select bg-white/5 border border-white/10 rounded-xl text-white outline-none focus:border-primary px-4 py-3 appearance-none" value={formData.fornecedor_id} onChange={e => setFormData({ ...formData, fornecedor_id: e.target.value })}>
                                            <option value="" className="bg-bg-dark text-muted">Opcional...</option>
                                            {allFornecedores.map(f => <option className="bg-bg-dark text-white" key={f.id} value={f.id}>{f.razao_social}</option>)}
                                        </select>
                                    </div>
                                </div>
                                <div className="flex flex-col gap-2">
                                    <label className="text-xs font-bold text-muted uppercase tracking-widest">Nota Fiscal do Fornecedor</label>
                                    <input className="form-input bg-white/5 border border-white/10 rounded-xl text-white outline-none focus:border-primary px-4 py-3" value={formData.numero_nf_fornecedor} onChange={e => setFormData({ ...formData, numero_nf_fornecedor: e.target.value })} />
                                </div>
                                <div className="border-t border-white/10 pt-6">
                                    <h4 className="text-xs font-black uppercase text-primary mb-4 tracking-widest">Ítens da Entrada</h4>
                                    {formData.itens.map((item: any, idx: number) => (
                                        <div key={idx} className="grid grid-cols-[1fr_80px_120px] gap-3 mb-3 bg-white/[0.02] p-3 rounded-xl border border-white/5">
                                            <select className="form-select text-xs bg-white/5 border border-white/10 rounded-lg text-white appearance-none h-10 px-3 outline-none focus:border-primary" required value={item.produto_id} onChange={e => {
                                                const newItens = [...formData.itens];
                                                newItens[idx].produto_id = e.target.value;
                                                setFormData({ ...formData, itens: newItens });
                                            }}>
                                                <option value="" className="bg-bg-dark text-muted">Produto...</option>
                                                {allProducts.map(p => <option className="bg-bg-dark text-white" key={p.id} value={p.id}>{p.nome}</option>)}
                                            </select>
                                            <input type="number" className="form-input text-xs bg-white/5 border border-white/10 rounded-lg text-white h-10 px-3 outline-none focus:border-primary text-center" placeholder="Qtd" value={item.quantidade} onChange={e => {
                                                const newItens = [...formData.itens];
                                                newItens[idx].quantidade = parseInt(e.target.value);
                                                setFormData({ ...formData, itens: newItens });
                                            }} />
                                            <input type="number" step="0.01" className="form-input text-xs bg-white/5 border border-white/10 rounded-lg text-white h-10 px-3 outline-none focus:border-primary text-right" placeholder="Custo R$" value={item.preco_custo_unitario} onChange={e => {
                                                const newItens = [...formData.itens];
                                                newItens[idx].preco_custo_unitario = parseFloat(e.target.value);
                                                setFormData({ ...formData, itens: newItens });
                                            }} />
                                        </div>
                                    ))}
                                    <button type="button" className="text-secondary hover:text-white transition-colors text-[10px] font-black uppercase tracking-widest flex items-center gap-1 mt-2 p-2" onClick={() => setFormData({ ...formData, itens: [...formData.itens, { produto_id: '', quantidade: 1, preco_custo_unitario: 0 }] })}>
                                        <Plus size={12} /> Adicionar Item
                                    </button>
                                </div>
                                <div className="border-t border-white/10 pt-4 mt-2">
                                    <button type="submit" className="btn bg-primary hover:bg-primary/80 text-white w-full py-4 rounded-xl flex items-center justify-center gap-2 font-bold shadow-[0_0_20px_rgba(13,108,242,0.3)] transition-all">
                                        <Save size={18} /> Confirmar Entrada
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Transfer */}
            {modalTransfer && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fadeIn">
                    <div className="bg-[#0a0c10] border border-white/10 rounded-2xl w-full max-w-[500px] shadow-[0_0_40px_rgba(0,0,0,0.8)] flex flex-col max-h-[90vh] overflow-hidden">
                        <div className="flex items-center justify-between p-6 border-b border-white/10 bg-white/[0.02]">
                            <h3 className="text-lg font-black text-white flex items-center gap-2"><ArrowRightLeft size={20} className="text-primary" /> Transferência de Unidades</h3>
                            <button className="text-muted hover:text-white transition-colors p-1" onClick={() => setModalTransfer(false)}><X size={20} /></button>
                        </div>
                        <div className="overflow-y-auto p-6 flex-1 custom-scrollbar">
                            <form onSubmit={handleTransferSubmit} className="flex flex-col gap-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="flex flex-col gap-2">
                                        <label className="text-xs font-bold text-muted uppercase tracking-widest">De (Origem)</label>
                                        <select className="form-select bg-white/5 border border-error/20 text-error focus:border-error focus:ring-1 focus:ring-error rounded-xl outline-none px-4 py-3 appearance-none font-bold" required value={formData.loja_origem_id} onChange={e => setFormData({ ...formData, loja_origem_id: e.target.value })}>
                                            <option value="" className="bg-bg-dark text-muted">Selecione...</option>
                                            {allLojas.map(l => <option className="bg-bg-dark text-white" key={l.id} value={l.id}>{l.nome}</option>)}
                                        </select>
                                    </div>
                                    <div className="flex flex-col gap-2">
                                        <label className="text-xs font-bold text-muted uppercase tracking-widest">Para (Destino)</label>
                                        <select className="form-select bg-white/5 border border-success/20 text-success focus:border-success focus:ring-1 focus:ring-success rounded-xl outline-none px-4 py-3 appearance-none font-bold" required value={formData.loja_destino_id} onChange={e => setFormData({ ...formData, loja_destino_id: e.target.value })}>
                                            <option value="" className="bg-bg-dark text-muted">Selecione...</option>
                                            {allLojas.map(l => <option className="bg-bg-dark text-white" key={l.id} value={l.id}>{l.nome}</option>)}
                                        </select>
                                    </div>
                                </div>
                                <div className="border-t border-white/10 pt-6">
                                    <h4 className="text-xs font-black uppercase text-primary mb-4 tracking-widest">Ítens a Transferir</h4>
                                    {formData.itens.map((item: any, idx: number) => (
                                        <div key={idx} className="grid grid-cols-[1fr_100px] gap-3 mb-3 bg-white/[0.02] p-3 rounded-xl border border-white/5">
                                            <select className="form-select text-xs bg-white/5 border border-white/10 rounded-lg text-white appearance-none h-10 px-3 outline-none focus:border-primary" required value={item.produto_id} onChange={e => {
                                                const newItens = [...formData.itens];
                                                newItens[idx].produto_id = e.target.value;
                                                setFormData({ ...formData, itens: newItens });
                                            }}>
                                                <option value="" className="bg-bg-dark text-muted">Produto...</option>
                                                {allProducts.map(p => <option className="bg-bg-dark text-white" key={p.id} value={p.id}>{p.nome}</option>)}
                                            </select>
                                            <input type="number" className="form-input text-xs bg-white/5 border border-white/10 rounded-lg text-white h-10 px-3 outline-none focus:border-primary text-center" placeholder="Qtd" value={item.quantidade} onChange={e => {
                                                const newItens = [...formData.itens];
                                                newItens[idx].quantidade = parseInt(e.target.value);
                                                setFormData({ ...formData, itens: newItens });
                                            }} />
                                        </div>
                                    ))}
                                    <button type="button" className="text-secondary hover:text-white transition-colors text-[10px] font-black uppercase tracking-widest flex items-center gap-1 mt-2 p-2" onClick={() => setFormData({ ...formData, itens: [...formData.itens, { produto_id: '', quantidade: 1 }] })}>
                                        <Plus size={12} /> Adicionar Item
                                    </button>
                                </div>
                                <div className="border-t border-white/10 pt-4 mt-2">
                                    <button type="submit" className="btn bg-primary hover:bg-primary/80 text-white w-full py-4 rounded-xl flex items-center justify-center gap-2 font-bold shadow-[0_0_20px_rgba(13,108,242,0.3)] transition-all">
                                        <ArrowRightLeft size={18} /> Executar Transferência
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            <style jsx>{`
                .sticky-col {
                    position: sticky;
                    left: 0;
                }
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
