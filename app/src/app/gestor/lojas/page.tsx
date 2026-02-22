'use client';
import React, { useState, useEffect } from 'react';
import LayoutWrapper from '@/components/LayoutWrapper';
import {
    Store, Plus, Edit, MapPin, Phone, User,
    TrendingUp, Package, ChevronRight, Search
} from 'lucide-react';
import { useToast } from '@/components/Toast';

export default function GestorLojas() {
    const [lojas, setLojas] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingLoja, setEditingLoja] = useState<any>(null);
    const { success, error } = useToast();

    const [formData, setFormData] = useState({
        nome: '',
        cnpj: '',
        endereco: '',
        cidade: '',
        telefone: '',
        status: 'ativo'
    });

    useEffect(() => {
        fetchLojas();
    }, []);

    const fetchLojas = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('coopercar_token');
            const res = await fetch('/api/lojas', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (data.success) setLojas(data.data);
        } catch {
            error('Erro ao carregar lojas');
        } finally {
            setLoading(false);
        }
    };

    const handleOpenModal = (loja: any = null) => {
        if (loja) {
            setEditingLoja(loja);
            setFormData({
                nome: loja.nome,
                cnpj: loja.cnpj,
                endereco: loja.endereco,
                cidade: loja.endereco_cidade || '',
                telefone: loja.telefone || '',
                status: loja.status
            });
        } else {
            setEditingLoja(null);
            setFormData({ nome: '', cnpj: '', endereco: '', cidade: '', telefone: '', status: 'ativo' });
        }
        setIsModalOpen(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const token = localStorage.getItem('coopercar_token');
            const url = editingLoja ? `/api/lojas/${editingLoja.id}` : '/api/lojas';
            const method = editingLoja ? 'PUT' : 'POST';

            const res = await fetch(url, {
                method,
                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...formData,
                    endereco_cidade: formData.cidade
                })
            });

            const data = await res.json();
            if (data.success) {
                success(editingLoja ? 'Loja atualizada' : 'Loja criada com sucesso! Estoque inicial gerado.');
                setIsModalOpen(false);
                fetchLojas();
            } else {
                error(data.error);
            }
        } catch {
            error('Erro ao salvar');
        } finally {
            setLoading(false);
        }
    };

    return (
        <LayoutWrapper type="gestor" allowedProfiles={['gestor']}>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Gerenciamento de Unidades</h1>
                    <p className="page-subtitle">Controle as lojas da rede, endereços e performance.</p>
                </div>
                <button className="btn btn-primary" onClick={() => handleOpenModal()}>
                    <Plus size={18} /> Nova Unidade
                </button>
            </div>

            <div className="grid-2">
                {lojas.map((loja: any) => (
                    <div key={loja.id} className="card flex flex-col gap-4">
                        <div className="flex justify-between items-start">
                            <div className="flex items-center gap-3">
                                <div className="w-12 h-12 bg-blue-dark rounded-xl flex items-center justify-center text-blue-light">
                                    <Store size={24} />
                                </div>
                                <div>
                                    <h3 className="text-lg">{loja.nome}</h3>
                                    <span className={`badge ${loja.status === 'ativo' ? 'badge-green' : 'badge-red'}`}>{loja.status}</span>
                                </div>
                            </div>
                            <button className="btn btn-ghost btn-sm" onClick={() => handleOpenModal(loja)}>
                                <Edit size={16} />
                            </button>
                        </div>

                        <div className="grid-2 gap-2 text-sm text-secondary">
                            <div className="flex items-center gap-2"><MapPin size={14} className="text-muted" /> {loja.endereco_cidade || 'Cidade não inf.'}</div>
                            <div className="flex items-center gap-2"><Phone size={14} className="text-muted" /> {loja.telefone || 'Sem fone'}</div>
                            <div className="flex items-center gap-2"><User size={14} className="text-muted" /> {loja.cnpj}</div>
                        </div>

                        <div className="mt-4 pt-4 border-t border-border flex justify-between">
                            <div className="text-center px-4">
                                <div className="text-xs text-muted font-bold uppercase mb-1">Faturamento</div>
                                <div className="text-lg font-black text-primary">R$ 0,00</div>
                            </div>
                            <div className="text-center px-4 border-l border-border">
                                <div className="text-xs text-muted font-bold uppercase mb-1">Estoque</div>
                                <div className="text-lg font-black text-primary">Consolidado</div>
                            </div>
                            <button className="btn btn-ghost p-2" title="Relatório Detalhado">
                                <ChevronRight size={20} />
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {isModalOpen && (
                <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3 className="modal-title">{editingLoja ? 'Editar Loja' : 'Cadastrar Nova Loja'}</h3>
                        </div>
                        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                            <div className="form-group">
                                <label className="form-label">Nome da Unidade <span className="required">*</span></label>
                                <input className="form-input" required value={formData.nome} onChange={e => setFormData({ ...formData, nome: e.target.value })} />
                            </div>
                            <div className="form-group">
                                <label className="form-label">CNPJ <span className="required">*</span></label>
                                <input className="form-input" required placeholder="00.000.000/0000-00" value={formData.cnpj} onChange={e => setFormData({ ...formData, cnpj: e.target.value })} />
                            </div>
                            <div className="grid-2 gap-4">
                                <div className="form-group">
                                    <label className="form-label">Cidade</label>
                                    <input className="form-input" value={formData.cidade} onChange={e => setFormData({ ...formData, cidade: e.target.value })} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Telefone</label>
                                    <input className="form-input" value={formData.telefone} onChange={e => setFormData({ ...formData, telefone: e.target.value })} />
                                </div>
                            </div>
                            <div className="form-group">
                                <label className="form-label">Endereço Completo</label>
                                <input className="form-input" value={formData.endereco} onChange={e => setFormData({ ...formData, endereco: e.target.value })} />
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-ghost" onClick={() => setIsModalOpen(false)}>Cancelar</button>
                                <button type="submit" className="btn btn-primary" disabled={loading}>
                                    {loading ? 'Processando...' : editingLoja ? 'Atualizar' : 'Criar Unidade'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </LayoutWrapper>
    );
}
