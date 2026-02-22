'use client';
import React, { useState, useEffect } from 'react';
import LayoutWrapper from '@/components/LayoutWrapper';
import {
    TrendingUp, TrendingDown, Award, Target,
    Zap, Rocket, Star, PieChart, Activity,
    Calendar, Download, ArrowUpRight, CheckCircle
} from 'lucide-react';
import { useToast } from '@/components/Toast';

// Charts
import {
    Chart as ChartJS, CategoryScale, LinearScale, PointElement,
    LineElement, BarElement, Title, Tooltip, Legend, ArcElement,
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';

ChartJS.register(
    CategoryScale, LinearScale, PointElement, LineElement,
    BarElement, ArcElement, Title, Tooltip, Legend
);

export default function PerformanceRede() {
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const { error } = useToast();

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/dashboard');
            const result = await res.json();
            if (result.success) setData(result.data);
        } catch {
            error('Erro ao buscar dados de performance');
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <div className="loading-screen"><div className="spinner"></div></div>;
    if (!data) return <div className="p-12 text-center text-muted">Falha ao carregar inteligência de performance.</div>;

    const topLoja = data.faturamentoPorLoja[0];
    const topVendedor = data.topVendedores[0];

    return (
        <LayoutWrapper type="gestor" allowedProfiles={['gestor']}>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Performance & Inteligência de Rede</h1>
                    <p className="page-subtitle">Análise avançada de produtividade, metas e crescimento orgânico.</p>
                </div>
                <div className="flex gap-4">
                    <button className="btn btn-ghost"><Download size={18} /> Exportar Deck Executivo</button>
                    <button className="btn btn-primary bg-indigo border-indigo hover:bg-indigo-600"><Zap size={18} /> IA Insight: Crescimento</button>
                </div>
            </div>

            <div className="grid-3 mb-8">
                {/* Destaque Loja */}
                <div className="card bg-gradient-to-br from-blue-dark to-primary/20 border-primary/30 relative overflow-hidden">
                    <div className="absolute top-[-20px] right-[-20px] opacity-10">
                        <Award size={120} />
                    </div>
                    <div className="flex items-start justify-between mb-4">
                        <div className="flex flex-col">
                            <span className="text-[10px] font-black text-primary uppercase tracking-widest">Unidade Elite</span>
                            <h3 className="text-lg font-black text-white mt-1">{topLoja?.loja}</h3>
                        </div>
                        <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-white"><Star size={20} /></div>
                    </div>
                    <div className="flex flex-col gap-1">
                        <span className="text-2xl font-black text-white">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(topLoja?.total)}</span>
                        <span className="text-[10px] text-muted font-bold uppercase">Faturamento Mensal Consolidado</span>
                    </div>
                    <div className="mt-6 flex items-center gap-3">
                        <div className="badge badge-green flex items-center gap-1">+12% vs Mês Ant.</div>
                        <span className="text-xs text-muted">Meta: 98.5% atingida</span>
                    </div>
                </div>

                {/* Destaque Vendedor */}
                <div className="card bg-gradient-to-br from-[#1a1c24] to-[#2d2f3b] border-accent/30 relative overflow-hidden">
                    <div className="absolute top-[-20px] right-[-20px] opacity-10">
                        <Rocket size={120} />
                    </div>
                    <div className="flex items-start justify-between mb-4">
                        <div className="flex flex-col">
                            <span className="text-[10px] font-black text-accent uppercase tracking-widest">MVP de Vendas</span>
                            <h3 className="text-lg font-black text-white mt-1">{topVendedor?.vendedor}</h3>
                        </div>
                        <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center text-white"><Activity size={20} /></div>
                    </div>
                    <div className="flex flex-col gap-1">
                        <span className="text-2xl font-black text-white">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(topVendedor?.valor)}</span>
                        <span className="text-[10px] text-muted font-bold uppercase">Volume Gerado (30 dias)</span>
                    </div>
                    <div className="mt-6 flex items-center gap-3">
                        <div className="badge badge-purple flex items-center gap-1">{topVendedor?.percentual_meta.toFixed(0)}% da Meta</div>
                        <span className="text-xs text-muted">Unidade: {topVendedor?.loja}</span>
                    </div>
                </div>

                {/* KPI de Saúde */}
                <div className="card border-green/30 relative overflow-hidden">
                    <div className="flex items-start justify-between mb-4">
                        <div className="flex flex-col">
                            <span className="text-[10px] font-black text-green uppercase tracking-widest">Saúde Operacional</span>
                            <h3 className="text-lg font-black text-white mt-1">Status da Rede</h3>
                        </div>
                        <div className="w-10 h-10 rounded-xl bg-green/20 flex items-center justify-center text-green"><CheckCircle size={20} /></div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="flex flex-col">
                            <span className="text-xl font-black text-white">92.4%</span>
                            <span className="text-[9px] text-muted font-bold uppercase">Disponibilidade</span>
                        </div>
                        <div className="flex flex-col">
                            <span className="text-xl font-black text-white">1.2%</span>
                            <span className="text-[9px] text-muted font-bold uppercase">Índice Perda</span>
                        </div>
                        <div className="flex flex-col">
                            <span className="text-xl font-black text-white">4.8/5</span>
                            <span className="text-[9px] text-muted font-bold uppercase">NPS Médio</span>
                        </div>
                        <div className="flex flex-col">
                            <span className="text-xl font-black text-white">+11</span>
                            <span className="text-[9px] text-muted font-bold uppercase">Novos Leads</span>
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid-2">
                <div className="card h-[400px]">
                    <h3 className="text-sm font-black uppercase tracking-widest text-muted mb-8 flex items-center gap-2">
                        <PieChart size={16} /> Benchmarking por Unidade
                    </h3>
                    <div className="h-full max-h-[300px]">
                        <Bar
                            data={{
                                labels: data.faturamentoPorLoja.map((l: any) => l.loja),
                                datasets: [{
                                    label: 'Faturamento',
                                    data: data.faturamentoPorLoja.map((l: any) => l.total),
                                    backgroundColor: ['#2962ff', '#7c4dff', '#00e676'],
                                    borderRadius: 4
                                }]
                            }}
                            options={{ responsive: true, maintainAspectRatio: false }}
                        />
                    </div>
                </div>

                <div className="card flex flex-col justify-between">
                    <div>
                        <h3 className="text-sm font-black uppercase tracking-widest text-muted mb-6">Metas Estratégicas Globais</h3>
                        <div className="space-y-6">
                            <div>
                                <div className="flex justify-between mb-2">
                                    <span className="text-xs font-bold text-white uppercase">Faturamento Global</span>
                                    <span className="text-xs font-black text-primary">84%</span>
                                </div>
                                <div className="progress-bar h-2 bg-white/5">
                                    <div className="progress-fill" style={{ width: '84%' }}></div>
                                </div>
                            </div>
                            <div>
                                <div className="flex justify-between mb-2">
                                    <span className="text-xs font-bold text-white uppercase">Expansão de Mix de Produtos</span>
                                    <span className="text-xs font-black text-green">92%</span>
                                </div>
                                <div className="progress-bar h-2 bg-white/5">
                                    <div className="progress-fill green" style={{ width: '92%' }}></div>
                                </div>
                            </div>
                            <div>
                                <div className="flex justify-between mb-2">
                                    <span className="text-xs font-bold text-white uppercase">Retenção de Talentos (Vendedores)</span>
                                    <span className="text-xs font-black text-orange">65%</span>
                                </div>
                                <div className="progress-bar h-2 bg-white/5">
                                    <div className="progress-fill orange" style={{ width: '65%' }}></div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="p-4 bg-primary/5 border border-primary/20 rounded-xl mt-6">
                        <p className="text-xs text-muted leading-relaxed">
                            <span className="font-black text-primary uppercase">Nota do Diretor:</span> O faturamento da rede cresceu 8.5% acima da projeção do trimestre. Foco para o próximo mês: Aumentar o ticket médio em pneus High Performance.
                        </p>
                    </div>
                </div>
            </div>
        </LayoutWrapper>
    );
}
