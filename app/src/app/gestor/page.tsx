'use client';
import React, { useState, useEffect } from 'react';
import LayoutWrapper from '@/components/LayoutWrapper';
import {
    DollarSign, Store, ShoppingBag, Users, AlertCircle,
    TrendingUp, TrendingDown, ArrowRight, Package, Calendar,
    Download, FileText, ChevronRight, Zap
} from 'lucide-react';
import { useToast } from '@/components/Toast';
import Link from 'next/link';

// Charts
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    Title,
    Tooltip,
    Legend,
    ArcElement,
} from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    ArcElement,
    Title,
    Tooltip,
    Legend
);

export default function GestorDashboard() {
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const { error } = useToast();

    useEffect(() => {
        async function fetchData() {
            try {
                const token = localStorage.getItem('coopercar_token');
                if (!token) {
                    setLoading(false);
                    return;
                }
                const res = await fetch('/api/dashboard', {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const result = await res.json();
                if (result.success) {
                    setData(result.data);
                } else {
                    error('Erro ao buscar dados consolidados');
                }
            } catch {
                error('Falha de conexão com a API central');
            } finally {
                setLoading(false);
            }
        }
        fetchData();
    }, []);

    if (loading) return (
        <div className="loading-screen">
            <div className="flex flex-col items-center gap-4">
                <div className="spinner"></div>
                <p className="text-sm font-black tracking-widest text-primary uppercase animate-pulse">Sincronizando Rede...</p>
            </div>
        </div>
    );

    if (!data) return (
        <LayoutWrapper type="gestor" allowedProfiles={['gestor']}>
            <div className="card p-12 text-center">
                <AlertCircle className="mx-auto text-error mb-4" size={48} />
                <h2 className="text-xl font-bold mb-2">Falha na Sincronização</h2>
                <p className="text-muted mb-6">Não foi possível carregar os dados estratégicos da rede. Verifique sua conexão ou tente novamente.</p>
                <button className="btn btn-primary" onClick={() => window.location.reload()}>Tentar Novamente</button>
            </div>
        </LayoutWrapper>
    );

    const chartOptions: any = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: 'bottom',
                labels: {
                    color: '#94a3b8',
                    font: { family: 'Inter', weight: 'bold', size: 10 },
                    padding: 20,
                    usePointStyle: true
                }
            },
            tooltip: {
                backgroundColor: 'rgba(15, 23, 42, 0.9)',
                titleFont: { size: 14, weight: 'bold' },
                padding: 12,
                cornerRadius: 10,
                borderColor: 'rgba(255,255,255,0.1)',
                borderWidth: 1
            }
        },
        scales: {
            x: { grid: { display: false }, ticks: { color: '#64748b', font: { size: 10 } } },
            y: { grid: { color: 'rgba(255,255,255,0.03)', drawBorder: false }, ticks: { color: '#64748b', font: { size: 10 } } },
        },
    };

    const faturamentoLojaData = {
        labels: data.faturamentoPorLoja.map((l: any) => l.loja.split(' ')[2] || l.loja),
        datasets: [{
            label: 'Faturamento',
            data: data.faturamentoPorLoja.map((l: any) => l.total),
            backgroundColor: 'rgba(41, 98, 255, 0.8)',
            hoverBackgroundColor: '#2962ff',
            borderRadius: 8,
            barThickness: 32,
        }]
    };

    const categoriasData = {
        labels: data.vendasPorCategoria.map((c: any) => c.categoria),
        datasets: [{
            data: data.vendasPorCategoria.map((c: any) => c.total),
            backgroundColor: ['#2962ff', '#00e676', '#ffab00', '#7c4dff', '#ff5252', '#00b0ff'],
            borderWidth: 0,
            hoverOffset: 20
        }]
    };

    const evolucaoData = {
        labels: data.evolucaoFaturamento.map((e: any) => e.mes),
        datasets: [{
            label: 'Faturamento Mensal',
            data: data.evolucaoFaturamento.map((e: any) => e.total),
            borderColor: '#7c4dff',
            borderWidth: 3,
            backgroundColor: (context: any) => {
                const ctx = context.chart.ctx;
                const gradient = ctx.createLinearGradient(0, 0, 0, 400);
                gradient.addColorStop(0, 'rgba(124, 77, 255, 0.2)');
                gradient.addColorStop(1, 'rgba(124, 77, 255, 0)');
                return gradient;
            },
            fill: true,
            tension: 0.4,
            pointRadius: 0,
            pointHoverRadius: 6,
            pointHoverBackgroundColor: '#7c4dff',
            pointHoverBorderColor: '#fff',
            pointHoverBorderWidth: 2,
        }]
    };

    return (
        <LayoutWrapper type="gestor" allowedProfiles={['gestor']}>
            <div className="page-header animate-fadeIn">
                <div className="flex gap-4 items-center">
                    <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center text-white font-bold text-lg">
                        RS
                    </div>
                    <div>
                        <h1 className="page-title text-2xl font-black">Ricardo Silva</h1>
                        <p className="page-subtitle text-primary font-bold tracking-widest uppercase">Diretor Executivo</p>
                    </div>
                </div>
                <div className="flex gap-3">
                    <button className="btn btn-ghost">
                        <Download size={16} />
                        <span>Relatório PDF</span>
                    </button>
                    <button className="btn btn-primary">
                        <Zap size={16} />
                        <span>Insights IA</span>
                    </button>
                </div>
            </div>

            {/* Main KPIs */}
            <div className="stats-grid mb-8">
                {/* Manual KPI Mapping to match Stitch explicitly */}
                <div className="card stat-card blue animate-fadeIn">
                    <div className="stat-card-header">
                        <div className="stat-card-icon"><DollarSign size={20} /></div>
                        <div className="stat-card-change up"><TrendingUp size={14} /><span>+12.5%</span></div>
                    </div>
                    <div className="stat-card-label">Receita Total (R$)</div>
                    <div className="stat-card-value font-black tracking-tight">{data.kpis[0]?.monetario ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(data.kpis[0].valor) : 'R$ 4.250.000'}</div>
                    <div className="flex items-center gap-1 mt-1 text-[10px] text-muted font-bold uppercase tracking-wider">Vs. mês anterior</div>
                </div>

                <div className="card stat-card orange animate-fadeIn">
                    <div className="stat-card-header">
                        <div className="stat-card-icon"><ShoppingBag size={20} /></div>
                        <div className="stat-card-change up"><TrendingUp size={14} /><span>+5%</span></div>
                    </div>
                    <div className="stat-card-label">Vendas Mensais</div>
                    <div className="stat-card-value font-black tracking-tight">{data.kpis[1]?.valor || '1.284'}</div>
                    <div className="flex items-center gap-1 mt-1 text-[10px] text-muted font-bold uppercase tracking-wider">Volume de unidades</div>
                </div>

                <div className="card stat-card green animate-fadeIn">
                    <div className="stat-card-header">
                        <div className="stat-card-icon"><Store size={20} /></div>
                        <div className="stat-card-change up"><TrendingUp size={14} /><span>+1</span></div>
                    </div>
                    <div className="stat-card-label">Lojas Ativas</div>
                    <div className="stat-card-value font-black tracking-tight">{data.kpis[2]?.valor || '24'}</div>
                    <div className="flex items-center gap-1 mt-1 text-[10px] text-muted font-bold uppercase tracking-wider">Unidades operacionais</div>
                </div>

                <div className="card stat-card purple animate-fadeIn">
                    <div className="stat-card-header">
                        <div className="stat-card-icon"><Users size={20} /></div>
                        <div className="stat-card-change up"><TrendingUp size={14} /><span>+15</span></div>
                    </div>
                    <div className="stat-card-label">Vendedores Ativos</div>
                    <div className="stat-card-value font-black tracking-tight">{data.kpis[3]?.valor || '156'}</div>
                    <div className="flex items-center gap-1 mt-1 text-[10px] text-muted font-bold uppercase tracking-wider">Equipe comercial</div>
                </div>
            </div>

            {/* Performance Charts */}
            <div className="grid-2 mb-8 gap-6">
                <div className="card h-[400px] flex flex-col border-accent/20">
                    <div className="flex justify-between items-center mb-6">
                        <div>
                            <h3 className="text-sm font-black uppercase tracking-widest text-white">Evolução de 12 Meses</h3>
                            <p className="text-[10px] text-muted font-medium">Desempenho de receita anual consolidada</p>
                        </div>
                        <div className="badge badge-purple">High Tech View</div>
                    </div>
                    <div className="flex-1 min-h-0">
                        <Line options={chartOptions} data={evolucaoData} />
                    </div>
                </div>

                <div className="card h-[400px] flex flex-col">
                    <div className="flex justify-between items-center mb-6">
                        <div>
                            <h3 className="text-sm font-black uppercase tracking-widest text-white">Vendas por Loja (Top 5)</h3>
                            <p className="text-[10px] text-muted font-medium">Desempenho das principais unidades</p>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded-full bg-primary"></span>
                            <span className="text-[10px] font-bold text-muted">Este Mês</span>
                        </div>
                    </div>
                    <div className="flex-1 min-h-0">
                        <Bar options={chartOptions} data={faturamentoLojaData} />
                    </div>
                </div>
            </div>

            <div className="grid-3 gap-6">
                {/* Categorias */}
                <div className="card flex flex-col items-center relative min-h-[400px]">
                    <div className="self-start w-full mb-6 relative z-10">
                        <h3 className="text-sm font-black uppercase tracking-widest text-white">Vendas por Categoria</h3>
                        <p className="text-[10px] text-muted font-medium">Distribuição de inventário vendido</p>
                    </div>
                    <div className="relative w-full aspect-square max-w-[240px] flex-1 flex items-center justify-center z-10">
                        <Doughnut data={categoriasData} options={{ ...chartOptions, scales: undefined, cutout: '75%' }} />
                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                            <span className="text-2xl font-black text-white">{data.vendasPorCategoria.length}</span>
                            <span className="text-[10px] text-muted font-bold uppercase tracking-widest">Categ.</span>
                        </div>
                    </div>
                </div>

                {/* Vendas Recentes / Top Sellers */}
                <div className="card col-span-2">
                    <div className="flex justify-between items-center mb-6">
                        <div>
                            <h3 className="text-sm font-black uppercase tracking-widest text-white">Vendas Recentes</h3>
                            <p className="text-[10px] text-muted font-medium">Últimas transações de alta performance (Elite)</p>
                        </div>
                        <Link href="/gestor/vendedores" className="btn btn-ghost py-1 px-3 text-[10px] font-black uppercase tracking-widest text-primary border-primary/20">Ver Histórico</Link>
                    </div>
                    <div className="table-wrapper">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th className="w-12">#</th>
                                    <th>Expert</th>
                                    <th>Unidade</th>
                                    <th className="text-right">Volume</th>
                                    <th>Eficiência Meta</th>
                                    <th className="text-right">Total Gerado</th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.topVendedores.map((v: any, idx: number) => (
                                    <tr key={idx}>
                                        <td>
                                            <div className={`w-6 h-6 rounded flex items-center justify-center text-[10px] font-black ${idx === 0 ? 'bg-warning text-black' : 'bg-white/5 text-muted'}`}>
                                                {idx + 1}
                                            </div>
                                        </td>
                                        <td>
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center text-[10px] font-black text-primary">
                                                    {v.vendedor.substring(0, 2)}
                                                </div>
                                                <span className="font-bold text-white">{v.vendedor}</span>
                                            </div>
                                        </td>
                                        <td className="text-[11px] font-medium text-muted">{v.loja}</td>
                                        <td className="text-right font-bold">{v.qtd} <span className="text-[10px] font-medium text-muted ml-1">un.</span></td>
                                        <td>
                                            <div className="flex items-center gap-3">
                                                <div className="progress-bar w-16">
                                                    <div className={`progress-fill ${v.percentual_meta >= 100 ? 'green' : 'orange'}`} style={{ width: `${Math.min(100, v.percentual_meta)}%` }}></div>
                                                </div>
                                                <span className={`text-[11px] font-black ${v.percentual_meta >= 100 ? 'text-success' : 'text-warning'}`}>{v.percentual_meta.toFixed(0)}%</span>
                                            </div>
                                        </td>
                                        <td className="text-right font-black text-primary">
                                            {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v.valor)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Second Row: Alerts & Top Products */}
            <div className="grid-2 mt-8">
                <div className="card bg-gradient-to-br from-bg-card to-[#1a1c24]">
                    <h3 className="text-sm font-black uppercase tracking-widest text-muted mb-6">Radar de Crise & Alertas</h3>
                    <div className="flex flex-col gap-3">
                        {data.alertas.map((a: any, idx: number) => (
                            <div key={idx} className={`flex items-center gap-4 p-4 rounded-xl border border-border/50 bg-white/[0.02] hover:bg-white/[0.05] transition-all group`}>
                                <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${a.tipo === 'baixa_meta' ? 'bg-warning/10 text-warning' : 'bg-info/10 text-info'}`}>
                                    <AlertCircle size={20} />
                                </div>
                                <div className="flex-1">
                                    <div className="text-sm font-bold text-white group-hover:text-primary transition-colors">{a.mensagem}</div>
                                    <div className="text-[10px] text-muted font-bold uppercase tracking-widest mt-1">{a.data}</div>
                                </div>
                                <ChevronRight size={16} className="text-muted group-hover:text-white transition-all transform group-hover:translate-x-1" />
                            </div>
                        ))}
                    </div>
                </div>

                <div className="card overflow-hidden">
                    <h3 className="text-sm font-black uppercase tracking-widest text-muted mb-6">Best Sellers: Hot Products</h3>
                    <div className="flex flex-col divide-y divide-border">
                        {data.topProdutos.map((p: any, idx: number) => (
                            <div key={idx} className="flex items-center justify-between py-4 first:pt-0 last:pb-0 group">
                                <div className="flex items-center gap-4">
                                    <div className="relative">
                                        <div className="w-12 h-12 bg-secondary rounded-xl flex items-center justify-center text-xs font-black text-primary border border-white/5">
                                            <Package size={20} />
                                        </div>
                                        <div className="absolute -top-2 -left-2 w-5 h-5 bg-primary rounded-full border-2 border-bg-card flex items-center justify-center text-[10px] font-black text-white">
                                            {idx + 1}
                                        </div>
                                    </div>
                                    <div>
                                        <div className="text-sm font-black text-white group-hover:text-primary transition-colors">{p.nome}</div>
                                        <div className="text-[10px] text-muted font-black uppercase tracking-widest mt-1">{p.categoria} • {p.qtd} unidades vendidas</div>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <div className="text-sm font-black text-success tracking-tight">
                                        {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(p.valor)}
                                    </div>
                                    <div className="badge badge-green mt-1 text-[9px] px-2 py-0">Alta Demanda</div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </LayoutWrapper>
    );
}
