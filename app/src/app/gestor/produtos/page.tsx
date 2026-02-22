'use client';
import React, { useState, useEffect } from 'react';
import LayoutWrapper from '@/components/LayoutWrapper';
import {
    Package, Search, Plus, Edit, Trash2, Filter,
    ArrowUpDown, Check, X, Eye, Hash, Tag, Layers
} from 'lucide-react';
import { useToast } from '@/components/Toast';
import ConfirmModal from '@/components/ConfirmModal';

export default function GestorProdutos() {
    const [data, setData] = useState<any[]>([]);
    const [cats, setCats] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState<any>(null);
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [productToDelete, setProductToDelete] = useState<any>(null);

    const [search, setSearch] = useState('');
    const [filterCat, setFilterCat] = useState('');

    const { success, error, info } = useToast();

    const [formData, setFormData] = useState({
        nome: '',
        categoria_id: '',
        marca: '',
        modelo: '',
        codigo_interno: '',
        sku: '',
        ean: '',
        preco_custo: 0,
        markup: 30,
        preco_venda: 0,
        unidade_medida: 'UN',
        estoque_minimo_padrao: 5,
        descricao: '',
        especificacoes: ''
    });

    useEffect(() => {
        fetchData();
        fetch('/api/categorias').then(r => r.json()).then(d => d.success && setCats(d.data));
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('coopercar_token');
            const params = new URLSearchParams({ search, categoria_id: filterCat });
            const res = await fetch(`/api/produtos?${params}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const result = await res.json();
            if (result.success) setData(result.data.produtos);
        } catch {
            error('Erro ao carregar produtos');
        } finally {
            setLoading(false);
        }
    };

    const handleOpenModal = (prod: any = null) => {
        if (prod) {
            setEditingProduct(prod);
            setFormData({
                nome: prod.nome,
                categoria_id: prod.categoria_id,
                marca: prod.marca,
                modelo: prod.modelo || '',
                codigo_interno: prod.codigo_interno || '',
                sku: prod.sku || '',
                ean: prod.ean || '',
                preco_custo: prod.preco_custo,
                markup: ((prod.preco_venda - prod.preco_custo) / prod.preco_custo) * 100,
                preco_venda: prod.preco_venda,
                unidade_medida: prod.unidade_medida,
                estoque_minimo_padrao: 5,
                descricao: prod.descricao || '',
                especificacoes: prod.especificacoes ? JSON.stringify(prod.especificacoes) : ''
            });
        } else {
            setEditingProduct(null);
            setFormData({
                nome: '',
                categoria_id: '',
                marca: '',
                modelo: '',
                codigo_interno: '',
                sku: '',
                ean: '',
                preco_custo: 0,
                markup: 30,
                preco_venda: 0,
                unidade_medida: 'UN',
                estoque_minimo_padrao: 5,
                descricao: '',
                especificacoes: ''
            });
        }
        setIsModalOpen(true);
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const token = localStorage.getItem('coopercar_token');
            const url = editingProduct ? `/api/produtos/${editingProduct.id}` : '/api/produtos';
            const method = editingProduct ? 'PUT' : 'POST';

            const res = await fetch(url, {
                method,
                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...formData,
                    especificacoes: formData.especificacoes ? JSON.parse(formData.especificacoes) : {}
                })
            });

            const result = await res.json();
            if (result.success) {
                success(editingProduct ? 'Produto atualizado' : 'Produto cadastrado com sucesso');
                setIsModalOpen(false);
                fetchData();
            } else {
                error(result.error || 'Erro ao salvar produto');
            }
        } catch {
            error('Erro de conexão');
        } finally {
            setLoading(false);
        }
    };

    const updatePrecoVenda = (markup: number) => {
        const v = formData.preco_custo * (1 + markup / 100);
        setFormData({ ...formData, markup, preco_venda: v });
    };

    return (
        <LayoutWrapper type="gestor" allowedProfiles={['gestor']}>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Catálogo de Produtos</h1>
                    <p className="page-subtitle">Gerencie todos os itens disponíveis na rede e seus preços.</p>
                </div>
                <button className="btn btn-primary" onClick={() => handleOpenModal()}>
                    <Plus size={18} /> Cadastrar Produto
                </button>
            </div>

            <div className="card mb-6">
                <div className="filter-bar">
                    <div className="search-wrapper">
                        <Search className="search-icon" />
                        <input
                            className="form-input"
                            placeholder="Nome, Marca ou Código..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            onKeyUp={e => e.key === 'Enter' && fetchData()}
                        />
                    </div>
                    <select className="form-select w-auto" value={filterCat} onChange={e => setFilterCat(e.target.value)}>
                        <option value="">Todas Categorias</option>
                        {cats.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
                    </select>
                    <button className="btn btn-primary" onClick={fetchData}>Aplicar</button>
                </div>

                <div className="table-wrapper">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Produto <ArrowUpDown size={12} className="inline ml-1" /></th>
                                <th>Marca</th>
                                <th>Categoria</th>
                                <th>P. Custo</th>
                                <th>P. Venda</th>
                                <th>Status</th>
                                <th>Ações</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.map((p: any) => (
                                <tr key={p.id}>
                                    <td>
                                        <div className="font-bold">{p.nome}</div>
                                        <div className="text-xs text-muted">Cod: {p.codigo_interno} | SKU: {p.sku || '-'}</div>
                                    </td>
                                    <td>{p.marca}</td>
                                    <td>
                                        <span className="badge badge-gray">{p.categoria_nome}</span>
                                    </td>
                                    <td>{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(p.preco_custo)}</td>
                                    <td className="font-bold text-blue-light">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(p.preco_venda)}</td>
                                    <td>
                                        <span className={`badge ${p.status === 'ativo' ? 'badge-green' : 'badge-red'}`}>
                                            {p.status === 'ativo' ? 'Ativo' : 'Inativo'}
                                        </span>
                                    </td>
                                    <td>
                                        <div className="flex gap-2">
                                            <button className="btn btn-ghost btn-sm p-1" onClick={() => handleOpenModal(p)}><Edit size={14} /></button>
                                            <button className="btn btn-ghost btn-sm p-1 text-red"><Trash2 size={14} /></button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {isModalOpen && (
                <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
                    <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3 className="modal-title">{editingProduct ? 'Editar Produto' : 'Novo Produto'}</h3>
                            <button className="modal-close" onClick={() => setIsModalOpen(false)}><X size={18} /></button>
                        </div>

                        <form onSubmit={handleSave}>
                            <div className="tabs mb-6">
                                <div className="tab active">Dados Básicos</div>
                                <div className="tab" onClick={() => info('Gestão por loja disponível após salvar o cadastro base.')}>Estoque & Alertas</div>
                            </div>

                            <div className="grid-2 gap-4">
                                <div className="form-group col-span-2">
                                    <label className="form-label">Nome do Produto <span className="required">*</span></label>
                                    <input className="form-input" required value={formData.nome} onChange={e => setFormData({ ...formData, nome: e.target.value })} />
                                </div>

                                <div className="form-group">
                                    <label className="form-label">Categoria <span className="required">*</span></label>
                                    <select className="form-select" required value={formData.categoria_id} onChange={e => setFormData({ ...formData, categoria_id: e.target.value })}>
                                        <option value="">Selecione...</option>
                                        {cats.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Marca <span className="required">*</span></label>
                                    <input className="form-input" required value={formData.marca} onChange={e => setFormData({ ...formData, marca: e.target.value })} />
                                </div>

                                <div className="form-group">
                                    <label className="form-label">Modelo</label>
                                    <input className="form-input" value={formData.modelo} onChange={e => setFormData({ ...formData, modelo: e.target.value })} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Código Interno</label>
                                    <input className="form-input" value={formData.codigo_interno} onChange={e => setFormData({ ...formData, codigo_interno: e.target.value })} />
                                </div>

                                <div className="form-group">
                                    <label className="form-label">SKU</label>
                                    <input className="form-input" value={formData.sku} onChange={e => setFormData({ ...formData, sku: e.target.value })} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Código EAN/Barras</label>
                                    <input className="form-input" value={formData.ean} onChange={e => setFormData({ ...formData, ean: e.target.value })} />
                                </div>

                                <div className="card bg-secondary/30 p-4 col-span-2 grid-3 gap-4 border-dashed border-blue/30">
                                    <div className="form-group">
                                        <label className="form-label">Preço de Custo (R$)</label>
                                        <input type="number" step="0.01" className="form-input" value={formData.preco_custo} onChange={e => {
                                            const c = parseFloat(e.target.value) || 0;
                                            const v = c * (1 + formData.markup / 100);
                                            setFormData({ ...formData, preco_custo: c, preco_venda: v });
                                        }} />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Markup (%)</label>
                                        <input type="number" className="form-input" value={formData.markup} onChange={e => updatePrecoVenda(parseFloat(e.target.value) || 0)} />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Preço de Venda Sugerido</label>
                                        <div className="flex items-center gap-2">
                                            <input type="number" step="0.01" className="font-bold text-blue-light form-input" value={formData.preco_venda} onChange={e => {
                                                const v = parseFloat(e.target.value) || 0;
                                                const m = formData.preco_custo > 0 ? ((v - formData.preco_custo) / formData.preco_custo) * 100 : 0;
                                                setFormData({ ...formData, preco_venda: v, markup: m });
                                            }} />
                                        </div>
                                    </div>
                                </div>

                                <div className="form-group col-span-2">
                                    <label className="form-label">Descrição (Opcional)</label>
                                    <textarea className="form-textarea" value={formData.descricao} onChange={e => setFormData({ ...formData, descricao: e.target.value })} />
                                </div>
                            </div>

                            <div className="modal-footer">
                                <button type="button" className="btn btn-ghost" onClick={() => setIsModalOpen(false)}>Cancelar</button>
                                <button type="submit" className="btn btn-primary" disabled={loading}>
                                    {loading ? 'Salvando...' : editingProduct ? 'Salvar Alterações' : 'Cadastrar Produto'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </LayoutWrapper>
    );
}
