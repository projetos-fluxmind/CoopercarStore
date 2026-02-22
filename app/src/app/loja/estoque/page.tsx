'use client';
import React, { useState, useEffect } from 'react';
import LayoutWrapper from '@/components/LayoutWrapper';
import {
    Package, Search, Filter, RefreshCw, AlertTriangle,
    CheckCircle2, XCircle, ArrowUpDown, ChevronLeft, ChevronRight
} from 'lucide-react';
import { useToast } from '@/components/Toast';

export default function LojaEstoque() {
    const [data, setData] = useState<any[]>([]);
    const [cats, setCats] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [filterCat, setFilterCat] = useState('');
    const [filterStatus, setFilterStatus] = useState('todos');
    const { error, info, success } = useToast();

    useEffect(() => {
        fetchData();
        fetch('/api/categorias').then(r => r.json()).then(d => d.success && setCats(d.data));
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('coopercar_token');
            const params = new URLSearchParams({
                search,
                categoria_id: filterCat,
                status: filterStatus
            });
            const res = await fetch(`/api/estoque?${params}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const result = await res.json();
            if (result.success) setData(result.data);
        } catch {
            error('Erro ao buscar estoque');
        } finally {
            setLoading(false);
        }
    };

    const handleReposicao = (p: any) => {
        info(`Solicitação de reposição para ${p.produto_nome} enviada ao gestor.`);
    };

    return (
        <LayoutWrapper type="loja" allowedProfiles={['gerente', 'vendedor']}>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Consulta de Estoque</h1>
                    <p className="page-subtitle">Monitore a disponibilidade de produtos em tempo real.</p>
                </div>
                <button className="btn btn-ghost" onClick={fetchData}>
                    <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
                    Atualizar
                </button>
            </div>

            <div className="card mb-6">
                <div className="filter-bar">
                    <div className="search-wrapper">
                        <Search className="search-icon" />
                        <input
                            className="form-input"
                            placeholder="Buscar por nome ou código..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            onKeyUp={e => e.key === 'Enter' && fetchData()}
                        />
                    </div>
                    <select className="form-select w-auto" value={filterCat} onChange={e => setFilterCat(e.target.value)}>
                        <option value="">Todas Categorias</option>
                        {cats.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
                    </select>
                    <select className="form-select w-auto" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
                        <option value="todos">Todos Status</option>
                        <option value="ok">Status OK</option>
                        <option value="baixo">Estoque Baixo</option>
                        <option value="esgotado">Esgotado</option>
                    </select>
                    <button className="btn btn-primary" onClick={fetchData}>Filtrar</button>
                </div>

                <div className="table-wrapper">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Cod.</th>
                                <th>Nome do Produto <ArrowUpDown size={12} className="inline ml-1 opacity-50" /></th>
                                <th>Categoria</th>
                                <th>Marca</th>
                                <th>Preço</th>
                                <th>Estoque</th>
                                <th>Status</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.map((p: any) => (
                                <tr key={p.id}>
                                    <td className="text-xs font-mono">{p.codigo_interno}</td>
                                    <td>
                                        <div className="font-bold">{p.produto_nome}</div>
                                    </td>
                                    <td>
                                        <div className="flex items-center gap-2">
                                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: p.categoria_cor }}></span>
                                            {p.categoria_nome}
                                        </div>
                                    </td>
                                    <td>{p.marca}</td>
                                    <td className="font-medium text-primary">
                                        {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(p.preco_venda)}
                                    </td>
                                    <td className="text-center font-bold">
                                        <span className={p.quantidade_atual <= p.quantidade_minima ? 'text-red animate-pulse' : 'text-primary'}>
                                            {p.quantidade_atual} UN
                                        </span>
                                    </td>
                                    <td>
                                        {p.estoque_status === 'ok' && <span className="badge badge-green"><CheckCircle2 size={12} /> OK</span>}
                                        {p.estoque_status === 'baixo' && <span className="badge badge-yellow"><AlertTriangle size={12} /> BAIXO</span>}
                                        {p.estoque_status === 'esgotado' && <span className="badge badge-red"><XCircle size={12} /> ESGOTADO</span>}
                                    </td>
                                    <td>
                                        <button className="btn btn-ghost btn-sm" onClick={() => handleReposicao(p)}>Solicitar Reposição</button>
                                    </td>
                                </tr>
                            ))}
                            {data.length === 0 && !loading && (
                                <tr><td colSpan={8} className="text-center py-10 text-muted italic">Nenhum produto encontrado com estes filtros.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </LayoutWrapper>
    );
}
