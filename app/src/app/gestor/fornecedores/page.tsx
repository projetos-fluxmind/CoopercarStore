'use client';
import React, { useState, useEffect } from 'react';
import LayoutWrapper from '@/components/LayoutWrapper';
import {
    Truck, Plus, Edit, Mail, Phone,
    MapPin, Search, Trash2, Globe, Bookmark
} from 'lucide-react';
import { useToast } from '@/components/Toast';

export default function GestorFornecedores() {
    const [data, setData] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingFornec, setEditingFornec] = useState<any>(null);
    const { success, error } = useToast();

    const [formData, setFormData] = useState({
        razao_social: '',
        nome_fantasia: '',
        cnpj: '',
        inscricao_estadual: '',
        endereco: '',
        telefone: '',
        email: '',
        contato: '',
        observacoes: ''
    });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('coopercar_token');
            const res = await fetch('/api/fornecedores', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const result = await res.json();
            if (result.success) setData(result.data.fornecedores);
        } catch {
            error('Erro ao buscar fornecedores');
        } finally {
            setLoading(false);
        }
    };

    const handleOpenModal = (f: any = null) => {
        if (f) {
            setEditingFornec(f);
            setFormData({
                razao_social: f.razao_social,
                nome_fantasia: f.nome_fantasia || '',
                cnpj: f.cnpj,
                inscricao_estadual: f.inscricao_estadual || '',
                endereco: f.endereco || '',
                telefone: f.telefone || '',
                email: f.email || '',
                contato: f.contato || '',
                observacoes: f.observacoes || ''
            });
        } else {
            setEditingFornec(null);
            setFormData({ razao_social: '', nome_fantasia: '', cnpj: '', inscricao_estadual: '', endereco: '', telefone: '', email: '', contato: '', observacoes: '' });
        }
        setIsModalOpen(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const token = localStorage.getItem('coopercar_token');
            const method = editingFornec ? 'PUT' : 'POST';
            const url = editingFornec ? `/api/fornecedores/${editingFornec.id}` : '/api/fornecedores';

            const res = await fetch(url, {
                method,
                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });

            const result = await res.json();
            if (result.success) {
                success(editingFornec ? 'Fornecedor atualizado' : 'Fornecedor cadastrado');
                setIsModalOpen(false);
                fetchData();
            } else {
                error(result.error);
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
                    <h1 className="page-title">Gestão de Fornecedores</h1>
                    <p className="page-subtitle">Parceiros comerciais e fabricantes da rede.</p>
                </div>
                <button className="btn btn-primary" onClick={() => handleOpenModal()}>
                    <Plus size={18} /> Novo Fornecedor
                </button>
            </div>

            <div className="grid-3">
                {data.map((f: any) => (
                    <div key={f.id} className="card flex flex-col gap-4 group">
                        <div className="flex justify-between items-start">
                            <div className="w-12 h-12 bg-orange/10 rounded-xl flex items-center justify-center text-orange">
                                <Truck size={24} />
                            </div>
                            <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button className="btn btn-ghost btn-sm p-1" onClick={() => handleOpenModal(f)}><Edit size={14} /></button>
                                <button className="btn btn-ghost btn-sm p-1 text-red"><Trash2 size={14} /></button>
                            </div>
                        </div>

                        <div>
                            <h3 className="text-lg leading-tight mb-1">{f.nome_fantasia || f.razao_social}</h3>
                            <p className="text-xs text-muted truncate">{f.razao_social}</p>
                        </div>

                        <div className="flex flex-col gap-2 mt-2">
                            <div className="flex items-center gap-2 text-sm text-secondary"><Phone size={14} className="text-orange" /> {f.telefone || 'Sem fone'}</div>
                            <div className="flex items-center gap-2 text-sm text-secondary"><Mail size={14} className="text-orange" /> {f.email || 'Sem e-mail'}</div>
                            <div className="flex items-center gap-2 text-sm text-secondary"><MapPin size={14} className="text-orange" /> {f.endereco?.substring(0, 30)}...</div>
                        </div>

                        <div className="mt-4 pt-4 border-t border-border flex justify-between items-center">
                            <span className="badge badge-orange">CNPJ: {f.cnpj}</span>
                            <button className="text-xs text-blue-light hover:underline font-bold">Ver Compras</button>
                        </div>
                    </div>
                ))}
            </div>

            {isModalOpen && (
                <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
                    <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3 className="modal-title">{editingFornec ? 'Editar Fornecedor' : 'Novo Fornecedor'}</h3>
                        </div>
                        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                            <div className="grid-2 gap-4">
                                <div className="form-group col-span-2">
                                    <label className="form-label">Razão Social <span className="required">*</span></label>
                                    <input className="form-input" required value={formData.razao_social} onChange={e => setFormData({ ...formData, razao_social: e.target.value })} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Nome Fantasia</label>
                                    <input className="form-input" value={formData.nome_fantasia} onChange={e => setFormData({ ...formData, nome_fantasia: e.target.value })} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">CNPJ <span className="required">*</span></label>
                                    <input className="form-input" required placeholder="00.000.000/0000-00" value={formData.cnpj} onChange={e => setFormData({ ...formData, cnpj: e.target.value })} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">E-mail Comercial</label>
                                    <input className="form-input" type="email" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Telefone</label>
                                    <input className="form-input" value={formData.telefone} onChange={e => setFormData({ ...formData, telefone: e.target.value })} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Pessoa de Contato</label>
                                    <input className="form-input" value={formData.contato} onChange={e => setFormData({ ...formData, contato: e.target.value })} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Endereço</label>
                                    <input className="form-input" value={formData.endereco} onChange={e => setFormData({ ...formData, endereco: e.target.value })} />
                                </div>
                            </div>
                            <div className="form-group">
                                <label className="form-label">Observações Internas</label>
                                <textarea className="form-textarea" value={formData.observacoes} onChange={e => setFormData({ ...formData, observacoes: e.target.value })} />
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-ghost" onClick={() => setIsModalOpen(false)}>Cancelar</button>
                                <button type="submit" className="btn btn-primary" disabled={loading}>Salvar Fornecedor</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </LayoutWrapper>
    );
}
