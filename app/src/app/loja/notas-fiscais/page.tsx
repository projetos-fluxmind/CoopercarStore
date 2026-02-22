'use client';
import React, { useState, useEffect } from 'react';
import LayoutWrapper from '@/components/LayoutWrapper';
import {
    FileText, Search, Printer, CheckCircle, XCircle,
    Download, Filter, ArrowUpRight
} from 'lucide-react';
import { useToast } from '@/components/Toast';

export default function LojaNotasFiscais() {
    const [data, setData] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const { error } = useToast();

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams({ search });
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
        <LayoutWrapper type="loja" allowedProfiles={['gerente', 'vendedor']}>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Histórico Fiscal</h1>
                    <p className="page-subtitle">Acesso rápido às notas fiscais emitidas por esta unidade.</p>
                </div>
                <button className="btn btn-primary" onClick={() => window.location.reload()}>
                    <Filter size={18} /> Sincronizar com SEFAZ
                </button>
            </div>

            <div className="card">
                <div className="filter-bar gap-4">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={16} />
                        <input
                            type="text"
                            className="form-input pl-10"
                            placeholder="Buscar por NF, CPF ou Chave..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            onKeyPress={e => e.key === 'Enter' && fetchData()}
                        />
                    </div>
                    <button className="btn btn-primary px-8" onClick={fetchData}>Pesquisar</button>
                </div>

                <div className="table-wrapper mt-6">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Número/Série</th>
                                <th>Venda Ref.</th>
                                <th>Emissão</th>
                                <th>Cliente</th>
                                <th className="text-right">Valor Total</th>
                                <th>Status</th>
                                <th className="text-right">Ações</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan={7} className="text-center py-12 text-muted">Buscando registros...</td></tr>
                            ) : data.length === 0 ? (
                                <tr><td colSpan={7} className="text-center py-12 text-muted">Nenhuma nota encontrada.</td></tr>
                            ) : data.map((nf) => (
                                <tr key={nf.id}>
                                    <td>
                                        <div className="flex flex-col">
                                            <span className="font-bold text-white">{nf.numero_nf}</span>
                                            <span className="text-[10px] text-muted">Série: {nf.serie}</span>
                                        </div>
                                    </td>
                                    <td><span className="badge badge-blue font-bold tracking-tighter">{nf.codigo_venda}</span></td>
                                    <td className="text-xs">{new Date(nf.created_at).toLocaleString()}</td>
                                    <td><span className="text-sm">{nf.cliente_nome}</span></td>
                                    <td className="text-right font-black text-white">
                                        {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(nf.valor_total)}
                                    </td>
                                    <td>
                                        {nf.status === 'emitida' ? (
                                            <span className="badge badge-green flex items-center gap-1"><CheckCircle size={10} /> ATIVA</span>
                                        ) : (
                                            <span className="badge badge-red flex items-center gap-1"><XCircle size={10} /> CANCELADA</span>
                                        )}
                                    </td>
                                    <td className="text-right">
                                        <div className="flex justify-end gap-2">
                                            <button
                                                className="btn btn-ghost btn-sm p-1"
                                                onClick={() => window.open(`/loja/nf-view?venda_id=${nf.venda_id}`)}
                                                title="Imprimir DANFE"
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
