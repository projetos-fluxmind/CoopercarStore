'use client';
import React, { useState, useEffect } from 'react';
import LayoutWrapper from '@/components/LayoutWrapper';
import {
    FileText, Search, Printer, XCircle, CheckCircle,
    Download, Filter, ArrowUpRight, MapPin
} from 'lucide-react';
import { useToast } from '@/components/Toast';

export default function GestorNotasFiscais() {
    const [data, setData] = useState<any[]>([]);
    const [lojas, setLojas] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({
        loja_id: '',
        status: '',
        search: ''
    });
    const { error, info } = useToast();

    useEffect(() => {
        fetchData();
        fetch('/api/lojas').then(r => r.json()).then(d => d.success && setLojas(d.data));
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams(filters);
            const res = await fetch(`/api/notas-fiscais?${params}`);
            const result = await res.json();
            if (result.success) setData(result.data);
        } catch {
            error('Erro ao buscar notas fiscais');
        } finally {
            setLoading(false);
        }
    };

    return (
        <LayoutWrapper type="gestor" allowedProfiles={['gestor']}>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Centro de Notas Fiscais</h1>
                    <p className="page-subtitle">Monitoramento de emissão e conformidade fiscal da rede.</p>
                </div>
                <div className="flex gap-4">
                    <button className="btn btn-ghost">
                        <Download size={18} /> Download XMLs
                    </button>
                    <button className="btn btn-primary">
                        <ArrowUpRight size={18} /> Portal SEFAZ
                    </button>
                </div>
            </div>

            <div className="card mb-8">
                <div className="filter-bar flex-wrap gap-4">
                    <div className="relative flex-1 min-w-[200px]">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={16} />
                        <input
                            type="text"
                            className="form-input pl-10"
                            placeholder="Buscar por NF ou Chave de Acesso..."
                            value={filters.search}
                            onChange={e => setFilters({ ...filters, search: e.target.value })}
                        />
                    </div>
                    <select
                        className="form-select w-[200px]"
                        value={filters.loja_id}
                        onChange={e => setFilters({ ...filters, loja_id: e.target.value })}
                    >
                        <option value="">Todas as Unidades</option>
                        {lojas.map(l => <option key={l.id} value={l.id}>{l.nome}</option>)}
                    </select>
                    <select
                        className="form-select w-[150px]"
                        value={filters.status}
                        onChange={e => setFilters({ ...filters, status: e.target.value })}
                    >
                        <option value="">Todos Status</option>
                        <option value="emitida">Emitida</option>
                        <option value="cancelada">Cancelada</option>
                    </select>
                    <button className="btn btn-primary px-8" onClick={fetchData}>Aplicar Filtros</button>
                </div>

                <div className="table-wrapper mt-6">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Número/Série</th>
                                <th>Unidade</th>
                                <th>Venda Ref.</th>
                                <th>Cliente</th>
                                <th>Valor Total</th>
                                <th>Status</th>
                                <th className="text-right">Ações</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan={7} className="text-center py-12 text-muted">Aguarde...</td></tr>
                            ) : data.length === 0 ? (
                                <tr><td colSpan={7} className="text-center py-12 text-muted">Nenhuma nota encontrada.</td></tr>
                            ) : data.map((nf) => (
                                <tr key={nf.id}>
                                    <td>
                                        <div className="flex flex-col">
                                            <span className="font-bold text-white">{nf.numero_nf} / {nf.serie}</span>
                                            <span className="text-[10px] text-muted font-mono">{nf.chave_acesso?.substring(0, 20)}...</span>
                                        </div>
                                    </td>
                                    <td>
                                        <div className="flex items-center gap-2">
                                            <MapPin size={12} className="text-blue-light" />
                                            <span className="text-sm">{nf.loja_nome}</span>
                                        </div>
                                    </td>
                                    <td><span className="badge badge-ghost font-bold">{nf.codigo_venda}</span></td>
                                    <td><span className="text-sm font-medium">{nf.cliente_nome}</span></td>
                                    <td className="font-bold text-primary">
                                        {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(nf.valor_total)}
                                    </td>
                                    <td>
                                        {nf.status === 'emitida' ? (
                                            <span className="badge badge-green flex items-center gap-1"><CheckCircle size={10} /> EMITIDA</span>
                                        ) : (
                                            <span className="badge badge-red flex items-center gap-1"><XCircle size={10} /> CANCELADA</span>
                                        )}
                                    </td>
                                    <td className="text-right">
                                        <div className="flex justify-end gap-2">
                                            <button
                                                className="btn btn-ghost btn-sm p-1"
                                                onClick={() => window.open(`/loja/nf-view?venda_id=${nf.venda_id}`)}
                                                title="Visualizar DANFE"
                                            >
                                                <Printer size={16} />
                                            </button>
                                            <button className="btn btn-ghost btn-sm p-1" title="Visualizar Detalhes">
                                                <ArrowUpRight size={16} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </LayoutWrapper>
    );
}
