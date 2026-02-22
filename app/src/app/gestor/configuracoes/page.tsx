'use client';
import React, { useState } from 'react';
import LayoutWrapper from '@/components/LayoutWrapper';
import {
    Settings, Save, Shield, Bell, Database,
    Smartphone, Monitor, Globe, Mail, Lock
} from 'lucide-react';
import { useToast } from '@/components/Toast';

export default function GestorConfig() {
    const { success, info } = useToast();
    const [loading, setLoading] = useState(false);

    const handleSave = () => {
        setLoading(true);
        setTimeout(() => {
            setLoading(false);
            success('Configurações aplicadas com sucesso!');
        }, 1000);
    };

    return (
        <LayoutWrapper type="gestor" allowedProfiles={['gestor']}>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Configurações do Sistema</h1>
                    <p className="page-subtitle">Personalize a rede, regras de negócio e segurança.</p>
                </div>
                <button className="btn btn-primary" onClick={handleSave} disabled={loading}>
                    <Save size={18} /> Salvar Alterações
                </button>
            </div>

            <div className="grid-2 gap-8">
                <div className="flex flex-col gap-6">
                    <div className="card">
                        <h3 className="flex items-center gap-2 mb-6"><Shield size={20} className="text-blue-light" /> Segurança & Autenticação</h3>
                        <div className="flex flex-col gap-4">
                            <div className="form-group">
                                <label className="form-label">Expiração de Sessão (Horas)</label>
                                <input type="number" className="form-input" defaultValue={8} />
                            </div>
                            <div className="form-group">
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input type="checkbox" defaultChecked />
                                    <span className="text-sm">Forçar autenticação de dois fatores (2FA) para gestores</span>
                                </label>
                            </div>
                            <div className="form-group">
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input type="checkbox" defaultChecked />
                                    <span className="text-sm">Registrar IP de todas as transações de venda</span>
                                </label>
                            </div>
                        </div>
                    </div>

                    <div className="card">
                        <h3 className="flex items-center gap-2 mb-6"><Bell size={20} className="text-orange" /> Notificações & Alertas</h3>
                        <div className="flex flex-col gap-4">
                            <div className="form-group">
                                <label className="form-label">E-mail para Alertas de Estoque Crítico</label>
                                <input type="email" className="form-input" defaultValue="estoque@pneusecia.com.br" />
                            </div>
                            <div className="form-group">
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input type="checkbox" defaultChecked />
                                    <span className="text-sm">Notificar gestor sobre cancelamentos de venda</span>
                                </label>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="flex flex-col gap-6">
                    <div className="card">
                        <h3 className="flex items-center gap-2 mb-6"><Database size={20} className="text-green" /> Regras de Negócio</h3>
                        <div className="flex flex-col gap-4">
                            <div className="form-group">
                                <label className="form-label">Desconto Máximo Permitido (Vendedores %)</label>
                                <input type="number" className="form-input" defaultValue={10} />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Markup Sugerido Padrão (%)</label>
                                <input type="number" className="form-input" defaultValue={30} />
                            </div>
                            <div className="form-group">
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input type="checkbox" defaultChecked />
                                    <span className="text-sm">Bloquear venda se estoque estiver zerado</span>
                                </label>
                            </div>
                        </div>
                    </div>

                    <div className="card bg-blue-dark/10 border-blue/30">
                        <h3 className="flex items-center gap-2 mb-4 text-blue-light"><Globe size={20} /> Módulos Ativos</h3>
                        <div className="flex flex-wrap gap-2">
                            <span className="badge badge-blue">VENDAS</span>
                            <span className="badge badge-blue">ESTOQUE</span>
                            <span className="badge badge-blue">NOTAS FISCAIS</span>
                            <span className="badge badge-blue">TRANSFERÊNCIAS</span>
                            <span className="badge badge-blue">AUDITORIA</span>
                        </div>
                        <p className="text-xs text-muted mt-4">Upgrade para plano Enterprise para liberar <span className="text-primary font-bold">API Pública</span> e <span className="text-primary font-bold">App Mobile</span>.</p>
                    </div>
                </div>
            </div>
        </LayoutWrapper>
    );
}
