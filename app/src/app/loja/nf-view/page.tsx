'use client';
import React, { useEffect, useState, Suspense } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import QRCode from 'qrcode';

function NFContent() {
    const searchParams = useSearchParams();
    const vendaId = searchParams.get('venda_id');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!vendaId) return;

        async function generate() {
            try {
                const token = localStorage.getItem('coopercar_token');
                const res = await fetch(`/api/vendas/${vendaId}`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const result = await res.json();
                const v = result.data;

                const doc = new jsPDF({
                    unit: 'mm',
                    format: [80, 200] // Thermal printer style
                });

                const fontNormal = 'helvetica';
                const fontBold = 'helvetica';

                // Header
                doc.setFontSize(10);
                doc.setFont(fontBold, 'bold');
                doc.text('PNEUS & CIA', 40, 10, { align: 'center' });
                doc.setFontSize(8);
                doc.setFont(fontNormal, 'normal');
                doc.text(v.loja_nome || 'COOPERCAR STORE', 40, 14, { align: 'center' });
                doc.text(`CNPJ: ${v.loja_cnpj || '00.000.000/0001-00'}`, 40, 18, { align: 'center' });
                doc.text(`${v.endereco_rua || 'Endereço'}, ${v.endereco_numero || 'S/N'} - ${v.endereco_bairro || 'Bairro'}`, 40, 22, { align: 'center' });
                doc.text(`${v.endereco_cidade || 'Cidade'} - ${v.loja_telefone || ''}`, 40, 26, { align: 'center' });

                doc.setLineWidth(0.1);
                doc.line(5, 29, 75, 29);

                doc.setFont(fontBold, 'bold');
                doc.text('DANFE NFC-e - Documento Auxiliar', 40, 33, { align: 'center' });
                doc.text('da Nota Fiscal de Consumidor Eletrônica', 40, 36, { align: 'center' });

                doc.setFont(fontNormal, 'normal');
                doc.text(`Número: ${v.numero_nf || '000000'}  Série: 001`, 5, 42);
                doc.text(`Emissão: ${new Date(v.created_at).toLocaleString()}`, 5, 46);

                doc.line(5, 48, 75, 48);

                // Client
                doc.setFont(fontBold, 'bold');
                doc.text('CONSUMIDOR', 5, 52);
                doc.setFont(fontNormal, 'normal');
                doc.text(`NOME: ${v.cliente_nome}`, 5, 56);
                doc.text(`CPF/CNPJ: ${v.cliente_cpf_cnpj || 'NÃO INFORMADO'}`, 5, 60);

                doc.line(5, 63, 75, 63);

                // Items
                autoTable(doc, {
                    startY: 65,
                    margin: { left: 5, right: 5 },
                    headStyles: { fillColor: [240, 240, 240], textColor: [0, 0, 0], fontSize: 7, fontStyle: 'bold' },
                    bodyStyles: { fontSize: 7, textColor: [0, 0, 0] },
                    theme: 'plain',
                    columns: [
                        { header: 'ITEM', dataKey: 'idx' },
                        { header: 'DESC', dataKey: 'desc' },
                        { header: 'QTD', dataKey: 'qtd' },
                        { header: 'V.UNIT', dataKey: 'unit' },
                        { header: 'V.TOTAL', dataKey: 'total' }
                    ],
                    body: v.itens.map((it: any, i: number) => ({
                        idx: i + 1,
                        desc: it.produto_nome,
                        qtd: it.quantidade,
                        unit: it.preco_unitario.toFixed(2),
                        total: (it.quantidade * it.preco_unitario).toFixed(2)
                    }))
                });

                const finalY = (doc as any).lastAutoTable.finalY + 5;

                doc.setFont(fontBold, 'bold');
                doc.text(`Qtd. Total de Itens: ${v.itens.length}`, 5, finalY);
                doc.text(`Valor Total R$:`, 35, finalY + 4);
                doc.setFontSize(10);
                doc.text(v.valor_total.toLocaleString('pt-BR', { minimumFractionDigits: 2 }), 75, finalY + 4, { align: 'right' });

                doc.setFontSize(8);
                doc.setFont(fontNormal, 'normal');
                doc.text(`Forma de Pagamento: ${v.forma_pagamento}`, 5, finalY + 12);
                if (v.parcelas > 1) doc.text(`Parcelas: ${v.parcelas}x`, 5, finalY + 16);

                doc.line(5, finalY + 20, 75, finalY + 20);

                // Access Key
                doc.setFontSize(7);
                doc.text('CHAVE DE ACESSO', 40, finalY + 24, { align: 'center' });
                doc.text(v.nf?.chave_acesso || 'N/A', 40, finalY + 27, { align: 'center' });

                // QR Code
                const qrContent = `https://pneusecia.com.br/nfce/${v.nf?.chave_acesso || 'N/A'}`;
                const qrDataUrl = await QRCode.toDataURL(qrContent);
                doc.addImage(qrDataUrl, 'PNG', 25, finalY + 30, 30, 30);

                doc.setFontSize(8);
                doc.text('Obrigado pela preferência!', 40, finalY + 65, { align: 'center' });

                // Output as blob url for viewing
                const blob = doc.output('blob');
                const url = URL.createObjectURL(blob);
                window.location.href = url;

            } catch (err) {
                console.error(err);
            }
        }

        generate();
    }, [vendaId]);

    return (
        <div className="loading-screen">
            <Loader2 className="animate-spin text-blue-light" size={48} />
            <p>Gerando Nota Fiscal...</p>
        </div>
    );
}

export default function NFGenerator() {
    return (
        <Suspense fallback={
            <div className="loading-screen">
                <Loader2 className="animate-spin text-blue-light" size={48} />
                <p>Carregando gerador...</p>
            </div>
        }>
            <NFContent />
        </Suspense>
    );
}
