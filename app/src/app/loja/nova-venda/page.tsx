'use client';
import React, { useState, useEffect } from 'react';
import LayoutWrapper from '@/components/LayoutWrapper';
import {
    User, Search, ShoppingCart, CreditCard, Trash2,
    Plus, Minus, Check, Printer, Mail, RefreshCw, ChevronLeft, ChevronRight, X
} from 'lucide-react';
import { useToast } from '@/components/Toast';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function NovaVenda() {
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const { success, error, info } = useToast();
    const router = useRouter();

    // Step 1: Client Data
    const [cliente, setCliente] = useState({
        nome: '',
        cpf_cnpj: '',
        telefone: '',
        email: '',
        nao_informou: false
    });

    // Step 2: Products
    const [search, setSearch] = useState('');
    const [searchResults, setSearchResults] = useState<any[]>([]);
    const [cart, setCart] = useState<any[]>([]);
    const [categories, setCategories] = useState<any[]>([]);
    const [selectedCat, setSelectedCat] = useState('Todas');
    const [user, setUser] = useState<any>(null);

    // Step 3: Payment
    const [pagamento, setPagamento] = useState({
        forma: 'PIX',
        parcelas: 1,
        desconto_tipo: 'valor',
        desconto: 0,
        recebido: 0
    });

    // Finished
    const [vendaRealizada, setVendaRealizada] = useState<any>(null);

    useEffect(() => {
        const data = localStorage.getItem('coopercar_user');
        if (data) setUser(JSON.parse(data));

        async function fetchCats() {
            const res = await fetch('/api/categorias');
            const data = await res.json();
            if (data.success) setCategories([{ id: 'Todas', nome: 'Todas' }, ...data.data]);
        }
        fetchCats();
    }, []);

    const handleSearch = async (val: string) => {
        setSearch(val);
        if (val.length < 2) {
            setSearchResults([]);
            return;
        }
        const token = localStorage.getItem('coopercar_token');
        const res = await fetch(`/api/produtos?search=${val}&loja_id=${user.lojaId}${selectedCat !== 'Todas' ? `&categoria_id=${categories.find(c => c.nome === selectedCat)?.id}` : ''}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        if (data.success) setSearchResults(data.data.produtos);
    };

    const addToCart = (product: any) => {
        if (product.quantidade_atual <= 0) {
            error('Produto esgotado');
            return;
        }

        const existing = cart.find(item => item.id === product.id);
        if (existing) {
            if (existing.quantidade + 1 > product.quantidade_atual) {
                error(`Estoque insuficiente. Disponível: ${product.quantidade_atual}`);
                return;
            }
            setCart(cart.map(item => item.id === product.id ? { ...item, quantidade: item.quantidade + 1 } : item));
        } else {
            setCart([...cart, { ...product, quantidade: 1 }]);
        }
        setSearch('');
        setSearchResults([]);
        success(`${product.nome} adicionado`);
    };

    const removeFromCart = (id: any) => {
        setCart(cart.filter(item => item.id !== id));
    };

    const updateQty = (id: any, delta: number, available: number) => {
        setCart(cart.map(item => {
            if (item.id === id) {
                const newQty = item.quantidade + delta;
                if (newQty < 1) return item;
                if (newQty > available) {
                    error('Quantidade maior que o disponível');
                    return item;
                }
                return { ...item, quantidade: newQty };
            }
            return item;
        }));
    };

    const subtotal = cart.reduce((acc, item) => acc + (item.preco_venda * item.quantidade), 0);
    const descVal = pagamento.desconto_tipo === 'valor' ? pagamento.desconto : (subtotal * (pagamento.desconto / 100));
    const total = subtotal - descVal;
    const troco = pagamento.forma === 'Dinheiro' ? Math.max(0, pagamento.recebido - total) : 0;

    const handleFinalizar = async () => {
        if (pagamento.forma === 'Dinheiro' && pagamento.recebido < total) {
            error('Valor recebido menor que o total');
            return;
        }

        // Check discount permission
        if (user.perfil === 'vendedor' && pagamento.desconto > 0) {
            const pct = pagamento.desconto_tipo === 'percentual' ? pagamento.desconto : (pagamento.desconto / subtotal) * 100;
            if (pct > 10) {
                error('Vendedores só podem aplicar até 10% de desconto. Solicite ao gerente.');
                return;
            }
        }

        setLoading(true);
        try {
            const token = localStorage.getItem('coopercar_token');
            const res = await fetch('/api/vendas', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    cliente_nome: cliente.nao_informou ? 'Consumidor Final' : cliente.nome,
                    cliente_cpf_cnpj: cliente.nao_informou ? '' : cliente.cpf_cnpj,
                    cliente_telefone: cliente.telefone,
                    cliente_email: cliente.email,
                    itens: cart.map(i => ({ produto_id: i.id, quantidade: i.quantidade })),
                    desconto_valor: descVal,
                    desconto_percentual: pagamento.desconto_tipo === 'percentual' ? pagamento.desconto : 0,
                    forma_pagamento: pagamento.forma,
                    parcelas: pagamento.parcelas,
                    valor_recebido: pagamento.recebido,
                    observacoes: ''
                })
            });

            const data = await res.json();
            if (data.success) {
                setVendaRealizada(data.data);
                setStep(4);
                success('Venda realizada com sucesso!');
            } else {
                error(data.error || 'Erro ao processar venda');
            }
        } catch (err) {
            error('Falha na conexão');
        } finally {
            setLoading(false);
        }
    };

    return (
        <LayoutWrapper type="loja" allowedProfiles={['gerente', 'vendedor']}>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Nova Venda</h1>
                    <p className="page-subtitle">Realize vendas de forma rápida e segura.</p>
                </div>
            </div>

            <div className="card mb-6">
                <div className="stepper">
                    <div className={`step ${step >= 1 ? 'active' : ''} ${step > 1 ? 'done' : ''}`}>
                        <div className="step-circle">{step > 1 ? <Check size={18} /> : 1}</div>
                        <span className="step-label">Cliente</span>
                        <div className="step-line"></div>
                    </div>
                    <div className={`step ${step >= 2 ? 'active' : ''} ${step > 2 ? 'done' : ''}`}>
                        <div className="step-circle">{step > 2 ? <Check size={18} /> : 2}</div>
                        <span className="step-label">Produtos</span>
                        <div className="step-line"></div>
                    </div>
                    <div className={`step ${step >= 3 ? 'active' : ''} ${step > 3 ? 'done' : ''}`}>
                        <div className="step-circle">{step > 3 ? <Check size={18} /> : 3}</div>
                        <span className="step-label">Pagamento</span>
                    </div>
                </div>

                {step === 1 && (
                    <div className="animate-slideUp">
                        <h2 className="mb-6 flex items-center gap-2 text-blue-light"><User /> Dados do Cliente</h2>
                        <div className="grid-2">
                            <div className="form-group col-span-2">
                                <label className="flex items-center gap-2 cursor-pointer mb-2">
                                    <input
                                        type="checkbox"
                                        checked={cliente.nao_informou}
                                        onChange={e => setCliente({ ...cliente, nao_informou: e.target.checked })}
                                    />
                                    <span className="text-sm font-medium">Cliente não informou CPF/CNPJ (Consumidor Final)</span>
                                </label>
                            </div>
                            {!cliente.nao_informou && (
                                <>
                                    <div className="form-group">
                                        <label className="form-label">Nome Completo <span className="required">*</span></label>
                                        <input
                                            className="form-input"
                                            placeholder="Nome do cliente"
                                            value={cliente.nome}
                                            onChange={e => setCliente({ ...cliente, nome: e.target.value })}
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">CPF ou CNPJ <span className="required">*</span></label>
                                        <input
                                            className="form-input"
                                            placeholder="000.000.000-00"
                                            value={cliente.cpf_cnpj}
                                            onChange={e => setCliente({ ...cliente, cpf_cnpj: e.target.value })}
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Telefone (com DDD)</label>
                                        <input
                                            className="form-input"
                                            placeholder="(00) 00000-0000"
                                            value={cliente.telefone}
                                            onChange={e => setCliente({ ...cliente, telefone: e.target.value })}
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">E-mail (opcional)</label>
                                        <input
                                            className="form-input"
                                            type="email"
                                            placeholder="cliente@email.com"
                                            value={cliente.email}
                                            onChange={e => setCliente({ ...cliente, email: e.target.value })}
                                        />
                                    </div>
                                </>
                            )}
                        </div>
                        <div className="flex justify-end mt-8">
                            <button
                                className="btn btn-primary btn-lg"
                                onClick={() => {
                                    if (!cliente.nao_informou && (!cliente.nome || !cliente.cpf_cnpj)) {
                                        error('Preencha os campos obrigatórios');
                                        return;
                                    }
                                    setStep(2);
                                }}
                            >
                                Próxima Etapa <ChevronRight size={18} />
                            </button>
                        </div>
                    </div>
                )}

                {step === 2 && (
                    <div className="animate-slideUp">
                        <h2 className="mb-6 flex items-center gap-2 text-blue-light"><ShoppingCart /> Seleção de Produtos</h2>
                        <div className="flex gap-4 mb-6 flex-wrap">
                            <div className="search-wrapper flex-1">
                                <Search className="search-icon" />
                                <input
                                    className="form-input"
                                    placeholder="Buscar por nome, marca ou código..."
                                    value={search}
                                    onChange={(e) => handleSearch(e.target.value)}
                                />
                                {searchResults.length > 0 && (
                                    <div className="autocomplete-dropdown">
                                        {searchResults.map((p: any) => (
                                            <div
                                                key={p.id}
                                                className={`autocomplete-item flex justify-between items-center ${p.quantidade_atual <= 0 ? 'opacity-50' : ''}`}
                                                onClick={() => p.quantidade_atual > 0 && addToCart(p)}
                                            >
                                                <div>
                                                    <div className="font-bold flex items-center gap-2">
                                                        {p.nome}
                                                        {p.quantidade_atual <= 0 && <span className="badge badge-red text-xs">ESGOTADO</span>}
                                                    </div>
                                                    <div className="text-xs text-muted">Marca: {p.marca} | Cod: {p.codigo_interno}</div>
                                                </div>
                                                <div className="text-right">
                                                    <div className="font-bold text-blue-light">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(p.preco_venda)}</div>
                                                    <div className="text-xs">Estoque: {p.quantidade_atual} UN</div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                            <select
                                className="form-select w-auto"
                                value={selectedCat}
                                onChange={e => setSelectedCat(e.target.value)}
                            >
                                {categories.map(c => <option key={c.id} value={c.nome}>{c.nome}</option>)}
                            </select>
                        </div>

                        <div className="table-wrapper mb-6">
                            <table className="table">
                                <thead>
                                    <tr>
                                        <th>Produto</th>
                                        <th>Qtd</th>
                                        <th>VL Unit.</th>
                                        <th>Subtotal</th>
                                        <th></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {cart.map(item => (
                                        <tr key={item.id}>
                                            <td>
                                                <div className="font-bold">{item.nome}</div>
                                                <div className="text-xs text-muted">{item.marca}</div>
                                            </td>
                                            <td width="140">
                                                <div className="flex items-center gap-2">
                                                    <button className="btn btn-ghost btn-sm p-1" onClick={() => updateQty(item.id, -1, item.quantidade_atual)}><Minus size={14} /></button>
                                                    <span className="font-bold min-w-[20px] text-center">{item.quantidade}</span>
                                                    <button className="btn btn-ghost btn-sm p-1" onClick={() => updateQty(item.id, 1, item.quantidade_atual)}><Plus size={14} /></button>
                                                </div>
                                            </td>
                                            <td>{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(item.preco_venda)}</td>
                                            <td className="font-bold">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(item.preco_venda * item.quantidade)}</td>
                                            <td>
                                                <button className="text-red-light hover:bg-red-glow p-2 rounded" onClick={() => removeFromCart(item.id)}>
                                                    <Trash2 size={16} />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                    {cart.length === 0 && (
                                        <tr><td colSpan={5} className="text-center py-10 text-muted italic">Carrinho vazio. Busque um produto acima.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        <div className="flex justify-between items-center p-4 bg-secondary rounded-lg border border-border">
                            <div className="text-muted">Total Parcial: <span className="text-primary font-bold text-xl">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(subtotal)}</span></div>
                            <div className="flex gap-4">
                                <button className="btn btn-ghost" onClick={() => setStep(1)}><ChevronLeft size={18} /> Voltar</button>
                                <button
                                    className="btn btn-primary"
                                    onClick={() => {
                                        if (cart.length === 0) {
                                            error('Adicione ao menos um produto');
                                            return;
                                        }
                                        setStep(3);
                                    }}
                                >
                                    Confirmar Itens <ChevronRight size={18} />
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {step === 3 && (
                    <div className="animate-slideUp">
                        <h2 className="mb-6 flex items-center gap-2 text-blue-light"><CreditCard /> Pagamento e Finalização</h2>
                        <div className="grid-2 gap-8">
                            <div className="flex flex-col gap-4">
                                <div className="form-group">
                                    <label className="form-label">Forma de Pagamento</label>
                                    <select
                                        className="form-select"
                                        value={pagamento.forma}
                                        onChange={e => setPagamento({ ...pagamento, forma: e.target.value })}
                                    >
                                        <option value="PIX">PIX</option>
                                        <option value="Cartão de Crédito">Cartão de Crédito</option>
                                        <option value="Cartão de Débito">Cartão de Débito</option>
                                        <option value="Dinheiro">Dinheiro</option>
                                        <option value="Boleto">Boleto</option>
                                    </select>
                                </div>

                                {pagamento.forma === 'Cartão de Crédito' && (
                                    <div className="form-group">
                                        <label className="form-label">Parcelas</label>
                                        <select className="form-select" value={pagamento.parcelas} onChange={e => setPagamento({ ...pagamento, parcelas: parseInt(e.target.value) })}>
                                            {[...Array(12)].map((_, i) => <option key={i + 1} value={i + 1}>{i + 1}x</option>)}
                                        </select>
                                    </div>
                                )}

                                {pagamento.forma === 'Dinheiro' && (
                                    <div className="form-group">
                                        <label className="form-label">Valor Recebido (R$)</label>
                                        <input
                                            type="number"
                                            className="form-input"
                                            placeholder="0.00"
                                            value={pagamento.recebido || ''}
                                            onChange={e => setPagamento({ ...pagamento, recebido: parseFloat(e.target.value) })}
                                        />
                                    </div>
                                )}

                                <div className="card bg-secondary/50 p-4 mt-2">
                                    <div className="flex justify-between mb-2">
                                        <span className="text-muted">Desconto</span>
                                        <div className="flex gap-2">
                                            <select
                                                className="form-select py-1 text-xs w-24"
                                                value={pagamento.desconto_tipo}
                                                onChange={e => setPagamento({ ...pagamento, desconto_tipo: e.target.value })}
                                            >
                                                <option value="valor">R$</option>
                                                <option value="percentual">%</option>
                                            </select>
                                            <input
                                                className="form-input py-1 text-xs w-20"
                                                type="number"
                                                value={pagamento.desconto || ''}
                                                onChange={e => setPagamento({ ...pagamento, desconto: parseFloat(e.target.value) || 0 })}
                                            />
                                        </div>
                                    </div>
                                    {pagamento.forma === 'Dinheiro' && (
                                        <div className="flex justify-between items-center pt-2 mt-2 border-t border-border">
                                            <span className="text-orange font-bold">TROCO:</span>
                                            <span className="text-xl font-extrabold text-orange">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(troco)}</span>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="card border-blue" style={{ background: 'rgba(21,101,192,0.05)' }}>
                                <h3 className="mb-4 text-sm uppercase tracking-widest text-muted">Resumo da Venda</h3>
                                <div className="flex flex-col gap-3">
                                    <div className="flex justify-between"><span className="text-secondary italic">Subtotal</span><span className="font-medium text-secondary">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(subtotal)}</span></div>
                                    <div className="flex justify-between"><span className="text-red">Desconto</span><span className="font-medium text-red">- {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(descVal)}</span></div>
                                    <div className="flex justify-between pt-4 mt-2 border-t border-border-strong items-baseline">
                                        <span className="text-primary font-bold">VALOR TOTAL</span>
                                        <span className="text-3xl font-black text-blue-light">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(total)}</span>
                                    </div>
                                    <div className="mt-8">
                                        <button
                                            className="btn btn-green btn-lg w-full"
                                            onClick={handleFinalizar}
                                            disabled={loading}
                                        >
                                            {loading ? <RefreshCw className="animate-spin" /> : <><Check /> Finalizar Venda</>}
                                        </button>
                                        <button className="btn btn-ghost w-full mt-3" onClick={() => setStep(2)}>Alterar Carrinho</button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {step === 4 && vendaRealizada && (
                    <div className="animate-slideUp text-center py-10">
                        <div className="w-20 h-20 bg-green/20 rounded-full flex items-center justify-center mx-auto mb-6">
                            <Check size={48} className="text-green" />
                        </div>
                        <h1 className="text-green mb-2">Venda #{vendaRealizada.codigoVenda} realizada!</h1>
                        <p className="text-secondary mb-8">Todos os registros e o estoque foram atualizados.</p>

                        <div className="flex flex-wrap gap-4 justify-center">
                            <button
                                className="btn btn-primary"
                                onClick={() => window.open(`/api/pdf/nf?venda_id=${vendaRealizada.vendaId}`, '_blank')}
                            >
                                <Printer size={18} /> Imprimir Nota Fiscal
                            </button>
                            <button className="btn btn-ghost" onClick={() => info('Recurso em desenvolvimento')}>
                                <Mail size={18} /> Enviar por E-mail
                            </button>
                        </div>

                        <div className="flex gap-4 justify-center mt-12 border-t border-border pt-8">
                            <button className="btn btn-orange" onClick={() => window.location.reload()}>
                                <Plus size={18} /> Nova Venda
                            </button>
                            <Link href="/loja" className="btn btn-ghost">Voltar ao Dashboard</Link>
                        </div>
                    </div>
                )}
            </div>
        </LayoutWrapper>
    );
}
