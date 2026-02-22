'use client';
import React, { useState, useEffect } from 'react';
import LayoutWrapper from '@/components/LayoutWrapper';
import {
    History, Search, Filter, Shield, Clock,
    ChevronLeft, ChevronRight, Eye
} from 'lucide-react';
import { useToast } from '@/components/Toast';

export default function GestorLogs() {
    const [logs, setLogs] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [filters, setFilters] = useState({
        tipo: '',
        inicio: '',
        fim: ''
    });
    const { error } = useToast();

    useEffect(() => {
        fetchLogs();
    }, [page]);

    const fetchLogs = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('coopercar_token');
            const params = new URLSearchParams({
                page: page.toString(),
                tipo: filters.tipo,
                inicio: filters.inicio,
                fim: filters.fim
            });
            const res = await fetch(`/api/logs?${params}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (data.success) {
                setLogs(data.data.logs);
                setTotal(data.data.total);
            }
        } catch {
            error('Erro ao buscar trilha de auditoria');
        } finally {
            setLoading(false);
        }
    };

    const getLogTypeBadge = (acao: string) => {
        if (acao.includes('Login')) return 'badge-blue';
        if (acao.includes('Exclusão') || acao.includes('Cancelamento')) return 'badge-red';
        if (acao.includes('Cadastro') || acao.includes('Venda')) return 'badge-green';
        return 'badge-gray';
    };

    return (
        <LayoutWrapper type="gestor" allowedProfiles={['gestor']}>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Trilha de Auditoria</h1>
                    <p className="page-subtitle">Registro cronológico de todas as ações críticas realizadas no sistema.</p>
                </div>
            </div>

            <div className="card mb-6">
                <div className="filter-bar border-b border-border pb-4 mb-4">
                    <div className="form-group">
                        <label className="form-label text-xs">Tipo de Ação</label>
                        <input className="form-input py-1 text-xs" placeholder="Ex: Venda, Login..." value={filters.tipo} onChange={e => setFilters({ ...filters, tipo: e.target.value })} />
                    </div>
                    <div className="form-group">
                        <label className="form-label text-xs">Data Início</label>
                        <input type="date" className="form-input py-1 text-xs" value={filters.inicio} onChange={e => setFilters({ ...filters, inicio: e.target.value })} />
                    </div>
                    <div className="form-group">
                        <label className="form-label text-xs">Data Fim</label>
                        <input type="date" className="form-input py-1 text-xs" value={filters.fim} onChange={e => setFilters({ ...filters, fim: e.target.value })} />
                    </div>
                    <button className="btn btn-primary" onClick={() => { setPage(1); fetchLogs(); }} style={{ marginTop: '22px' }}>Pesquisar</button>
                </div>

                <div className="table-wrapper">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Data / Hora</th>
                                <th>Usuário</th>
                                <th>Ação</th>
                                <th>Loja</th>
                                <th>IP</th>
                                <th>Dados Alterados</th>
                            </tr>
                        </thead>
                        <tbody>
                            {logs.map((log: any) => (
                                <tr key={log.id}>
                                    <td className="text-xs">
                                        <div className="flex items-center gap-2">
                                            <Clock size={12} className="text-muted" />
                                            {new Date(log.created_at).toLocaleString()}
                                        </div>
                                    </td>
                                    <td className="font-bold">{log.usuario_nome || 'Sistema'}</td>
                                    <td>
                                        <span className={`badge ${getLogTypeBadge(log.acao)}`}>{log.acao}</span>
                                    </td>
                                    <td>{log.loja_nome || 'Nível Rede'}</td>
                                    <td className="text-xs font-mono">{log.ip_address}</td>
                                    <td>
                                        <button className="btn btn-ghost btn-sm p-1" title={log.dados_novos} onClick={() => alert(log.dados_novos)}>
                                            <Eye size={14} /> Detalhes JSON
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {logs.length === 0 && !loading && (
                                <tr><td colSpan={6} className="text-center py-10 text-muted italic">Nenhum registro encontrado.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="pagination">
                    <button className="page-btn" disabled={page === 1} onClick={() => setPage(p => p - 1)}><ChevronLeft size={16} /></button>
                    <span className="text-xs px-4">Página {page} de {Math.ceil(total / 50)}</span>
                    <button className="page-btn" disabled={page * 50 >= total} onClick={() => setPage(p => p + 1)}><ChevronRight size={16} /></button>
                </div>
            </div>
        </LayoutWrapper>
    );
}
