'use client';
import React, { useState, useEffect } from 'react';
import LayoutWrapper from '@/components/LayoutWrapper';
import {
    Users, Plus, Edit, UserCheck, Shield,
    Target, Mail, Phone, Store, MoreVertical, Search
} from 'lucide-react';
import { useToast } from '@/components/Toast';

export default function GestorVendedores() {
    const [data, setData] = useState<any[]>([]);
    const [lojas, setLojas] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<any>(null);
    const { success, error } = useToast();

    const [formData, setFormData] = useState({
        nome: '',
        email: '',
        senha: '',
        perfil: 'vendedor',
        loja_id: '',
        meta_mensal: 0,
        status: 'ativo'
    });

    useEffect(() => {
        fetchData();
        fetch('/api/lojas').then(r => r.json()).then(d => d.success && setLojas(d.data));
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('coopercar_token');
            const res = await fetch('/api/usuarios', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const result = await res.json();
            if (result.success) setData(result.data.usuarios);
        } catch {
            error('Erro ao buscar usuários');
        } finally {
            setLoading(false);
        }
    };

    const handleOpenModal = (user: any = null) => {
        if (user) {
            setEditingUser(user);
            setFormData({
                nome: user.nome,
                email: user.email,
                senha: '',
                perfil: user.perfil,
                loja_id: user.loja_id || '',
                meta_mensal: user.meta_mensal || 0,
                status: user.status
            });
        } else {
            setEditingUser(null);
            setFormData({
                nome: '',
                email: '',
                senha: '',
                perfil: 'vendedor',
                loja_id: '',
                meta_mensal: 10000,
                status: 'ativo'
            });
        }
        setIsModalOpen(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const token = localStorage.getItem('coopercar_token');
            const url = editingUser ? `/api/usuarios/${editingUser.id}` : '/api/usuarios';
            const method = editingUser ? 'PUT' : 'POST';

            const res = await fetch(url, {
                method,
                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });

            const result = await res.json();
            if (result.success) {
                success(editingUser ? 'Usuário atualizado' : 'Novo usuário cadastrado');
                setIsModalOpen(false);
                fetchData();
            } else {
                error(result.error);
            }
        } catch {
            error('Erro de conexão');
        } finally {
            setLoading(false);
        }
    };

    return (
        <LayoutWrapper type="gestor" allowedProfiles={['gestor']}>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Equipes e Vendedores</h1>
                    <p className="page-subtitle">Configure acessos, metas e acompanhe o desempenho individual.</p>
                </div>
                <button className="btn btn-primary" onClick={() => handleOpenModal()}>
                    <Plus size={18} /> Novo Usuário
                </button>
            </div>

            <div className="card">
                <div className="table-wrapper">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Nome</th>
                                <th>E-mail</th>
                                <th>Perfil</th>
                                <th>Loja / Unidade</th>
                                <th>Meta Atual</th>
                                <th>Status</th>
                                <th>Ações</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.map((u: any) => (
                                <tr key={u.id}>
                                    <td>
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center font-bold text-blue-light">
                                                {u.nome.substring(0, 1)}
                                            </div>
                                            <div className="font-bold">{u.nome}</div>
                                        </div>
                                    </td>
                                    <td className="text-secondary">{u.email}</td>
                                    <td>
                                        {u.perfil === 'gestor' && <span className="badge badge-purple"><Shield size={12} /> Gestor</span>}
                                        {u.perfil === 'gerente' && <span className="badge badge-blue"><UserCheck size={12} /> Gerente</span>}
                                        {u.perfil === 'vendedor' && <span className="badge badge-gray"><Users size={12} /> Vendedor</span>}
                                    </td>
                                    <td>
                                        <div className="flex items-center gap-2">
                                            <Store size={14} className="text-muted" />
                                            {u.loja_nome || 'Acesso Rede'}
                                        </div>
                                    </td>
                                    <td>
                                        <div className="flex items-center gap-2">
                                            <Target size={14} className="text-orange" />
                                            <span className="font-medium">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(u.meta_mensal)}</span>
                                        </div>
                                    </td>
                                    <td>
                                        <span className={`badge ${u.status === 'ativo' ? 'badge-green' : 'badge-red'}`}>{u.status}</span>
                                    </td>
                                    <td>
                                        <button className="btn btn-ghost btn-sm p-1" onClick={() => handleOpenModal(u)}>
                                            <Edit size={14} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {isModalOpen && (
                <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3 className="modal-title">{editingUser ? 'Editar Usuário' : 'Novo Colaborador'}</h3>
                        </div>
                        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                            <div className="form-group">
                                <label className="form-label">Nome Completo</label>
                                <input className="form-input" required value={formData.nome} onChange={e => setFormData({ ...formData, nome: e.target.value })} />
                            </div>
                            <div className="form-group">
                                <label className="form-label">E-mail</label>
                                <input className="form-input" type="email" required value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} />
                            </div>
                            <div className="form-group">
                                <label className="form-label">{editingUser ? 'Nova Senha (deixe em branco para manter)' : 'Senha'}</label>
                                <input className="form-input" type="password" required={!editingUser} value={formData.senha} onChange={e => setFormData({ ...formData, senha: e.target.value })} />
                            </div>
                            <div className="grid-2">
                                <div className="form-group">
                                    <label className="form-label">Perfil de Acesso</label>
                                    <select className="form-select" value={formData.perfil} onChange={e => setFormData({ ...formData, perfil: e.target.value })}>
                                        <option value="vendedor">Vendedor</option>
                                        <option value="gerente">Gerente de Loja</option>
                                        <option value="gestor">Gestor Geral (Dono)</option>
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Loja Alocada</label>
                                    <select className="form-select" value={formData.loja_id} onChange={e => setFormData({ ...formData, loja_id: e.target.value })} disabled={formData.perfil === 'gestor'}>
                                        <option value="">Selecione a Loja...</option>
                                        {lojas.map(l => <option key={l.id} value={l.id}>{l.nome}</option>)}
                                    </select>
                                </div>
                            </div>
                            <div className="form-group">
                                <label className="form-label">Meta de Vendas Mensal (R$)</label>
                                <input type="number" className="form-input" value={formData.meta_mensal} onChange={e => setFormData({ ...formData, meta_mensal: parseFloat(e.target.value) || 0 })} />
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-ghost" onClick={() => setIsModalOpen(false)}>Cancelar</button>
                                <button type="submit" className="btn btn-primary" disabled={loading}>Salvar Usuário</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </LayoutWrapper>
    );
}
