import React, { useState, useMemo } from 'react';
import { 
  FileText, 
  Printer, 
  Calendar, 
  Download, 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Layers, 
  Award,
  BookOpen,
  PieChart as PieIcon
} from 'lucide-react';
import { AppState, CashFlow, Sale, Product, InventoryItem, Customer } from '../types';
import { exportToXLSX } from '../utils/excel';

interface ReportViewProps {
  state: AppState;
  currency: string;
}

type PeriodType = 'dia' | 'semana' | 'mes' | 'ano' | 'custom';
type ReportType = 'fluxo' | 'receitas' | 'despesas' | 'vendas' | 'lucro' | 'produtos' | 'estoque' | 'clientes';

export function ReportView({ state, currency }: ReportViewProps) {
  const [period, setPeriod] = useState<PeriodType>('mes');
  const [reportType, setReportType] = useState<ReportType>('fluxo');
  const [customStart, setCustomStart] = useState('2026-07-01');
  const [customEnd, setCustomEnd] = useState('2026-07-31');

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: currency || 'BRL',
    }).format(val);
  };

  // Determine date limits based on selection
  const dateLimits = useMemo(() => {
    const today = new Date('2026-07-13'); // Fixed current local time to match constraints
    let start = '';
    let end = '2026-07-31';

    if (period === 'dia') {
      start = '2026-07-13';
      end = '2026-07-13';
    } else if (period === 'semana') {
      start = '2026-07-07'; // past 7 days
      end = '2026-07-13';
    } else if (period === 'mes') {
      start = '2026-07-01';
      end = '2026-07-31';
    } else if (period === 'ano') {
      start = '2026-01-01';
      end = '2026-12-31';
    } else if (period === 'custom') {
      start = customStart;
      end = customEnd;
    }

    return { start, end };
  }, [period, customStart, customEnd]);

  // Filter elements by date
  const filteredData = useMemo(() => {
    const { start, end } = dateLimits;
    
    const cashFlow = state.cashFlow.filter(item => item.date >= start && item.date <= end);
    const sales = state.sales.filter(item => item.date >= start && item.date <= end && item.status !== 'CANCELADO');
    const revenues = state.revenues.filter(item => item.date >= start && item.date <= end);
    const expenses = state.expenses.filter(item => item.date >= start && item.date <= end);

    return { cashFlow, sales, revenues, expenses };
  }, [state, dateLimits]);

  // Generates different metrics for each report type
  const reportStats = useMemo(() => {
    const data = filteredData;
    
    // Core KPIs
    const totalEntradas = data.cashFlow.filter(item => item.type === 'ENTRADA').reduce((a, b) => a + b.value, 0);
    const totalSaidas = data.cashFlow.filter(item => item.type === 'SAIDA').reduce((a, b) => a + b.value, 0);
    const saldoLiquido = totalEntradas - totalSaidas;

    // Vendas specific calculations
    const totalVendasValor = data.sales.reduce((a, b) => a + b.totalValue, 0);
    const totalVendasQuantidade = data.sales.length;
    const ticketMedio = totalVendasQuantidade > 0 ? totalVendasValor / totalVendasQuantidade : 0;
    const browniesVendidosCount = data.sales.reduce((acc, sale) => {
      return acc + sale.products.reduce((pAcc, p) => pAcc + p.quantity, 0);
    }, 0);

    // Products statistics
    const productCount = state.products.length;
    const lowStockCount = state.inventory.filter(item => item.quantity <= item.minQuantity).length;
    const totalStockValue = state.inventory.reduce((a, b) => a + (b.quantity * b.costPrice), 0);

    // Customer metrics
    const customerCount = state.customers.length;
    const topCustomer = (() => {
      if (state.customers.length === 0) return null;
      let bestCust: Customer | null = null;
      let maxSpent = 0;
      state.customers.forEach(cust => {
        const spent = cust.purchaseHistory.reduce((a, b) => a + b.value, 0);
        if (spent > maxSpent) {
          maxSpent = spent;
          bestCust = cust;
        }
      });
      return bestCust ? { name: (bestCust as Customer).name, spent: maxSpent } : null;
    })();

    return {
      totalEntradas,
      totalSaidas,
      saldoLiquido,
      totalVendasValor,
      totalVendasQuantidade,
      ticketMedio,
      browniesVendidosCount,
      productCount,
      lowStockCount,
      totalStockValue,
      customerCount,
      topCustomer,
    };
  }, [filteredData, state]);

  // Handle report printing
  const handlePrint = () => {
    window.print();
  };

  // Handle excel export of report results
  const handleExportReportExcel = () => {
    let exportRows: any[] = [];
    let filename = `relatorio_${reportType}`;

    if (reportType === 'fluxo') {
      exportRows = filteredData.cashFlow;
    } else if (reportType === 'receitas') {
      exportRows = filteredData.revenues;
    } else if (reportType === 'despesas') {
      exportRows = filteredData.expenses;
    } else if (reportType === 'vendas') {
      exportRows = filteredData.sales;
    } else if (reportType === 'lucro') {
      exportRows = [
        { Métrica: 'Total de Receitas (Entradas)', Valor: reportStats.totalEntradas },
        { Métrica: 'Total de Despesas (Saídas)', Valor: reportStats.totalSaidas },
        { Métrica: 'Resultado Líquido / Lucro', Valor: reportStats.saldoLiquido },
        { Métrica: 'Margem Líquida (%)', Valor: reportStats.totalEntradas > 0 ? ((reportStats.saldoLiquido / reportStats.totalEntradas) * 100).toFixed(2) + '%' : '0%' }
      ];
    } else if (reportType === 'produtos') {
      exportRows = state.products;
    } else if (reportType === 'estoque') {
      exportRows = state.inventory;
    } else if (reportType === 'clientes') {
      exportRows = state.customers;
    }

    exportToXLSX(exportRows, `${filename}_${Date.now()}`);
  };

  return (
    <div className="space-y-6 animate-fade-in print:bg-white print:p-0">
      
      {/* Controls Bar */}
      <div className="bg-white dark:bg-brand-dark-card border border-brand-beige dark:border-neutral-800 rounded-[5px] p-5 md:p-6 shadow-sm flex flex-col gap-5 print:hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="font-display font-bold text-neutral-800 dark:text-brand-beige text-lg tracking-tight">
              Gerador de Relatórios Financeiros
            </h3>
            <p className="text-xs text-neutral-400 dark:text-neutral-500 font-light mt-0.5">
              Escolha os filtros abaixo para compilar e imprimir dados gerenciais integrados.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="py-2 px-3.5 bg-brand-beige text-brand-brown border border-brand-brown rounded-xl text-xs font-semibold flex items-center gap-1.5 hover:bg-brand-brown hover:text-white transition-all duration-200"
            >
              <Printer className="w-4 h-4" /> Imprimir Relatório
            </button>
            <button
              onClick={handleExportReportExcel}
              className="py-2 px-4 bg-brand-brown hover:bg-brand-brown-hover text-white border border-brand-brown rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-brand-brown/10 transition-all"
            >
              <Download className="w-4 h-4" /> Exportar Planilha
            </button>
          </div>
        </div>

        <div className="h-[1px] bg-brand-beige/40 dark:bg-neutral-800/60"></div>

        {/* Filters Selectors */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-[10px] uppercase font-bold text-neutral-400 tracking-wider mb-1.5">Tipo de Relatório</label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value as ReportType)}
              className="w-full text-xs p-3 bg-brand-beige/30 dark:bg-[#1E1712] border border-brand-brown/40 dark:border-brand-brown/40 rounded-[5px] focus:outline-none focus:ring-1 focus:ring-brand-brown text-brand-brown dark:text-brand-beige"
            >
              <option value="fluxo">Fluxo de Caixa Geral</option>
              <option value="receitas">Relatório de Receitas</option>
              <option value="despesas">Relatório de Despesas</option>
              <option value="vendas">Relatório de Vendas (Pedidos)</option>
              <option value="lucro">Resultado de Lucratividade</option>
              <option value="produtos">Catálogo de Produtos</option>
              <option value="estoque">Ficha de Estoque</option>
              <option value="clientes">Ficha de Clientes</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold text-neutral-400 tracking-wider mb-1.5">Período Fiscal</label>
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value as PeriodType)}
              className="w-full text-xs p-3 bg-brand-beige/30 dark:bg-[#1E1712] border border-brand-brown/40 dark:border-brand-brown/40 rounded-[5px] focus:outline-none focus:ring-1 focus:ring-brand-brown text-brand-brown dark:text-brand-beige"
            >
              <option value="dia">Hoje (13/07/2026)</option>
              <option value="semana">Últimos 7 dias</option>
              <option value="mes">Este Mês (Julho/26)</option>
              <option value="ano">Este Ano (2026)</option>
              <option value="custom">Período Customizado</option>
            </select>
          </div>

          {period === 'custom' && (
            <>
              <div>
                <label className="block text-[10px] uppercase font-bold text-neutral-400 tracking-wider mb-1.5">Data Inicial</label>
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-brown dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase font-bold text-neutral-400 tracking-wider mb-1.5">Data Final</label>
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-brown dark:text-white"
                />
              </div>
            </>
          )}
        </div>
      </div>

      {/* Main Report Document Sheet (Elegant printable card) */}
      <div className="bg-white dark:bg-brand-dark-card border border-brand-beige dark:border-neutral-800 rounded-[5px] p-6 md:p-8 shadow-sm print:shadow-none print:border-none print:p-0 transition-all">
        
        {/* Document Header */}
        <div className="flex items-start justify-between pb-6 border-b-2 border-brand-brown/15 mb-6">
          <div>
            <div className="text-brand-brown font-display font-bold text-2xl tracking-tight">
              Ana Reis Brownies
            </div>
            <div className="text-xs text-neutral-400 dark:text-neutral-500 font-light mt-0.5 uppercase tracking-widest">
              Atelier Gourmet - Relatório Financeiro
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
              Relatório compilado em:
            </div>
            <div className="text-xs text-neutral-500 dark:text-neutral-400 font-mono">
              13/07/2026 - 12:33
            </div>
          </div>
        </div>

        {/* Document Meta Information */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-neutral-50 dark:bg-neutral-900/40 rounded-[5px] mb-8 text-xs">
          <div>
            <span className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider">Compilador</span>
            <div className="font-semibold text-neutral-800 dark:text-neutral-200">Ana Reis</div>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider">Foco Operacional</span>
            <div className="font-semibold text-neutral-800 dark:text-neutral-200 capitalize">{reportType}</div>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider">Período de Análise</span>
            <div className="font-semibold text-neutral-800 dark:text-neutral-200 capitalize">
              {period === 'custom' ? `${customStart} a ${customEnd}` : period}
            </div>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider">Moeda Fiscal</span>
            <div className="font-semibold text-neutral-800 dark:text-neutral-200">Real Brasileiro ({currency})</div>
          </div>
        </div>

        {/* Report Aggregated Cards / Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-8">
          {reportType === 'fluxo' || reportType === 'lucro' ? (
            <>
              <div className="p-4 border border-brand-beige dark:border-neutral-800 rounded-[5px] bg-emerald-50/20 dark:bg-emerald-950/10">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-neutral-400">Total de Entradas</span>
                  <TrendingUp className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="text-lg font-bold text-emerald-600 font-mono">{formatCurrency(reportStats.totalEntradas)}</div>
              </div>
              <div className="p-4 border border-brand-beige dark:border-neutral-800 rounded-[5px] bg-rose-50/20 dark:bg-rose-950/10">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-neutral-400">Total de Saídas</span>
                  <TrendingDown className="w-4 h-4 text-rose-600" />
                </div>
                <div className="text-lg font-bold text-rose-600 font-mono">{formatCurrency(reportStats.totalSaidas)}</div>
              </div>
              <div className="p-4 border border-brand-beige dark:border-neutral-800 rounded-[5px] bg-brand-beige-light dark:bg-neutral-900/50">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-neutral-400">Resultado Líquido</span>
                  <DollarSign className="w-4 h-4 text-brand-brown" />
                </div>
                <div className={`text-lg font-bold font-mono ${reportStats.saldoLiquido >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                  {formatCurrency(reportStats.saldoLiquido)}
                </div>
              </div>
            </>
          ) : reportType === 'vendas' ? (
            <>
              <div className="p-4 border border-brand-beige dark:border-neutral-800 rounded-[5px] bg-neutral-50 dark:bg-neutral-900/50">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-neutral-400">Faturamento Bruto</span>
                  <TrendingUp className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="text-lg font-bold text-emerald-600 font-mono">{formatCurrency(reportStats.totalVendasValor)}</div>
              </div>
              <div className="p-4 border border-brand-beige dark:border-neutral-800 rounded-[5px] bg-neutral-50 dark:bg-neutral-900/50">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-neutral-400">Total de Pedidos</span>
                  <Award className="w-4 h-4 text-brand-brown" />
                </div>
                <div className="text-lg font-bold text-neutral-800 dark:text-neutral-200">{reportStats.totalVendasQuantidade} pedidos</div>
              </div>
              <div className="p-4 border border-brand-beige dark:border-neutral-800 rounded-[5px] bg-neutral-50 dark:bg-neutral-900/50">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-neutral-400">Ticket Médio</span>
                  <DollarSign className="w-4 h-4 text-brand-brown" />
                </div>
                <div className="text-lg font-bold text-neutral-800 dark:text-neutral-200 font-mono">{formatCurrency(reportStats.ticketMedio)}</div>
              </div>
            </>
          ) : (
            <>
              <div className="p-4 border border-brand-beige dark:border-neutral-800 rounded-[5px] bg-neutral-50 dark:bg-neutral-900/50">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-neutral-400">Total de Clientes</span>
                  <Award className="w-4 h-4 text-brand-brown" />
                </div>
                <div className="text-lg font-bold text-neutral-800 dark:text-neutral-200">{reportStats.customerCount} clientes</div>
              </div>
              <div className="p-4 border border-brand-beige dark:border-neutral-800 rounded-[5px] bg-neutral-50 dark:bg-neutral-900/50">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-neutral-400">Produtos no Menu</span>
                  <Layers className="w-4 h-4 text-brand-brown" />
                </div>
                <div className="text-lg font-bold text-neutral-800 dark:text-neutral-200">{reportStats.productCount} SKUs</div>
              </div>
              <div className="p-4 border border-brand-beige dark:border-neutral-800 rounded-[5px] bg-neutral-50 dark:bg-neutral-900/50">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-neutral-400">Estoque de Alerta</span>
                  <TrendingDown className="w-4 h-4 text-rose-500" />
                </div>
                <div className={`text-lg font-bold ${reportStats.lowStockCount > 0 ? 'text-rose-600' : 'text-neutral-800 dark:text-neutral-200'}`}>
                  {reportStats.lowStockCount} itens baixos
                </div>
              </div>
            </>
          )}
        </div>

        {/* Detailed Data Tables (Depending on compiled view) */}
        <div>
          <h4 className="font-display font-bold text-sm text-neutral-800 dark:text-neutral-200 uppercase tracking-wider mb-4 border-b pb-2">
            Detalhamento de Lançamentos ({reportType === 'fluxo' ? filteredData.cashFlow.length : reportType === 'receitas' ? filteredData.revenues.length : reportType === 'despesas' ? filteredData.expenses.length : reportType === 'vendas' ? filteredData.sales.length : 'Resumo Executivo'})
          </h4>

          <div className="overflow-x-auto">
            {reportType === 'fluxo' && (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b font-semibold text-neutral-500 uppercase tracking-widest pb-2">
                    <th className="py-2.5">Data</th>
                    <th className="py-2.5">Tipo</th>
                    <th className="py-2.5">Categoria</th>
                    <th className="py-2.5">Descrição</th>
                    <th className="py-2.5">Forma Pagto</th>
                    <th className="py-2.5 text-right">Valor</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-neutral-700 dark:text-neutral-300">
                  {filteredData.cashFlow.map(item => (
                    <tr key={item.id} className="hover:bg-neutral-50/50 py-2">
                      <td className="py-2">{item.date}</td>
                      <td className="py-2">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${item.type === 'ENTRADA' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                          {item.type}
                        </span>
                      </td>
                      <td className="py-2">{item.category}</td>
                      <td className="py-2 font-medium">{item.description}</td>
                      <td className="py-2">{item.paymentMethod}</td>
                      <td className={`py-2 text-right font-mono font-bold ${item.type === 'ENTRADA' ? 'text-emerald-700' : 'text-rose-700'}`}>
                        {item.type === 'ENTRADA' ? '+' : '-'}{formatCurrency(item.value)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {reportType === 'receitas' && (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b font-semibold text-neutral-500 uppercase tracking-widest pb-2">
                    <th className="py-2.5">Data</th>
                    <th className="py-2.5">Descrição</th>
                    <th className="py-2.5">Categoria</th>
                    <th className="py-2.5">Cliente</th>
                    <th className="py-2.5">Forma Pagto</th>
                    <th className="py-2.5 text-right">Valor</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-neutral-700 dark:text-neutral-300">
                  {filteredData.revenues.map(item => (
                    <tr key={item.id} className="hover:bg-neutral-50/50 py-2">
                      <td className="py-2">{item.date}</td>
                      <td className="py-2 font-medium">{item.description}</td>
                      <td className="py-2">{item.category}</td>
                      <td className="py-2">{item.customerName || 'Consumidor Final'}</td>
                      <td className="py-2">{item.paymentMethod}</td>
                      <td className="py-2 text-right font-mono font-bold text-emerald-700">
                        {formatCurrency(item.value)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {reportType === 'despesas' && (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b font-semibold text-neutral-500 uppercase tracking-widest pb-2">
                    <th className="py-2.5">Data</th>
                    <th className="py-2.5">Descrição</th>
                    <th className="py-2.5">Categoria</th>
                    <th className="py-2.5">Fornecedor</th>
                    <th className="py-2.5">Status</th>
                    <th className="py-2.5 text-right">Valor</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-neutral-700 dark:text-neutral-300">
                  {filteredData.expenses.map(item => (
                    <tr key={item.id} className="hover:bg-neutral-50/50 py-2">
                      <td className="py-2">{item.date}</td>
                      <td className="py-2 font-medium">{item.description}</td>
                      <td className="py-2">{item.category}</td>
                      <td className="py-2">{item.supplierName || 'Avulso'}</td>
                      <td className="py-2">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${item.status === 'PAGO' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                          {item.status}
                        </span>
                      </td>
                      <td className="py-2 text-right font-mono font-bold text-rose-700">
                        {formatCurrency(item.value)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {reportType === 'vendas' && (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b font-semibold text-neutral-500 uppercase tracking-widest pb-2">
                    <th className="py-2.5">Data</th>
                    <th className="py-2.5">ID Pedido</th>
                    <th className="py-2.5">Cliente</th>
                    <th className="py-2.5">Itens Pedidos</th>
                    <th className="py-2.5 text-center">Forma Pagto</th>
                    <th className="py-2.5 text-right">Valor Final</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-neutral-700 dark:text-neutral-300">
                  {filteredData.sales.map(item => (
                    <tr key={item.id} className="hover:bg-neutral-50/50 py-2">
                      <td className="py-2">{item.date}</td>
                      <td className="py-2 font-mono font-bold">{item.id}</td>
                      <td className="py-2">{item.customerName}</td>
                      <td className="py-2 truncate max-w-[200px]">
                        {item.products.map(p => `${p.name} (${p.quantity}x)`).join(', ')}
                      </td>
                      <td className="py-2 text-center">{item.paymentMethod}</td>
                      <td className="py-2 text-right font-mono font-bold text-emerald-700">
                        {formatCurrency(item.totalValue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {reportType === 'lucro' && (
              <div className="space-y-4">
                <div className="p-4 border border-neutral-100 dark:border-neutral-800 rounded-[5px]">
                  <h5 className="font-semibold text-neutral-800 dark:text-brand-beige mb-3 text-xs">Resumo Macro Gerencial</h5>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between py-1 border-b">
                      <span className="text-neutral-400">Faturamento Bruto Operacional (Vendas)</span>
                      <span className="font-bold font-mono text-emerald-600">{formatCurrency(reportStats.totalVendasValor)}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b">
                      <span className="text-neutral-400">Outras Receitas Integradas</span>
                      <span className="font-bold font-mono text-emerald-600">{formatCurrency(Math.max(0, reportStats.totalEntradas - reportStats.totalVendasValor))}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b">
                      <span className="text-neutral-400">Total de Despesas do Período</span>
                      <span className="font-bold font-mono text-rose-600">{formatCurrency(reportStats.totalSaidas)}</span>
                    </div>
                    <div className="flex justify-between py-1 font-bold text-sm text-neutral-900 dark:text-white pt-2">
                      <span>Resultado Líquido do Atelier</span>
                      <span className={`font-mono ${reportStats.saldoLiquido >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                        {formatCurrency(reportStats.saldoLiquido)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {reportType === 'produtos' && (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b font-semibold text-neutral-500 uppercase tracking-widest pb-2">
                    <th className="py-2.5">SKU</th>
                    <th className="py-2.5">Nome do Brownie</th>
                    <th className="py-2.5">Categoria</th>
                    <th className="py-2.5 text-right">Preço de Custo</th>
                    <th className="py-2.5 text-right">Preço de Venda</th>
                    <th className="py-2.5 text-right">Margem (%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-neutral-700 dark:text-neutral-300">
                  {state.products.map(item => (
                    <tr key={item.id} className="hover:bg-neutral-50/50 py-2">
                      <td className="py-2 font-mono font-bold">{item.code}</td>
                      <td className="py-2 font-medium">{item.name}</td>
                      <td className="py-2">{item.category}</td>
                      <td className="py-2 text-right font-mono">{formatCurrency(item.costPrice)}</td>
                      <td className="py-2 text-right font-mono">{formatCurrency(item.salePrice)}</td>
                      <td className="py-2 text-right font-mono font-bold text-emerald-700">{item.margin}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {reportType === 'estoque' && (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b font-semibold text-neutral-500 uppercase tracking-widest pb-2">
                    <th className="py-2.5">Produto</th>
                    <th className="py-2.5">Unidade</th>
                    <th className="py-2.5 text-center">Quantidade Atual</th>
                    <th className="py-2.5 text-center">Qtd Mínima</th>
                    <th className="py-2.5">Fornecedor</th>
                    <th className="py-2.5 text-right">Custo Unitário</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-neutral-700 dark:text-neutral-300">
                  {state.inventory.map(item => (
                    <tr key={item.id} className="hover:bg-neutral-50/50 py-2">
                      <td className="py-2 font-medium">{item.productName}</td>
                      <td className="py-2">{item.unit}</td>
                      <td className={`py-2 text-center font-mono font-bold ${item.quantity <= item.minQuantity ? 'text-rose-600' : ''}`}>
                        {item.quantity}
                      </td>
                      <td className="py-2 text-center font-mono">{item.minQuantity}</td>
                      <td className="py-2">{item.supplierName || '-'}</td>
                      <td className="py-2 text-right font-mono">{formatCurrency(item.costPrice)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {reportType === 'clientes' && (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b font-semibold text-neutral-500 uppercase tracking-widest pb-2">
                    <th className="py-2.5">Nome Cliente</th>
                    <th className="py-2.5">Telefone</th>
                    <th className="py-2.5">WhatsApp</th>
                    <th className="py-2.5">Instagram</th>
                    <th className="py-2.5">E-mail</th>
                    <th className="py-2.5 text-right">Total Comprado</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-neutral-700 dark:text-neutral-300">
                  {state.customers.map(item => {
                    const totalBought = item.purchaseHistory.reduce((acc, curr) => acc + curr.value, 0);
                    return (
                      <tr key={item.id} className="hover:bg-neutral-50/50 py-2">
                        <td className="py-2 font-medium">{item.name}</td>
                        <td className="py-2">{item.phone}</td>
                        <td className="py-2">{item.whatsapp}</td>
                        <td className="py-2 font-mono">{item.instagram}</td>
                        <td className="py-2">{item.email}</td>
                        <td className="py-2 text-right font-mono font-bold text-emerald-700">
                          {formatCurrency(totalBought)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}

          </div>
        </div>

        {/* Report Footer Note */}
        <div className="mt-12 pt-4 border-t border-dashed text-center text-[10px] text-neutral-400 font-light italic">
          Relatório integrado emitido eletronicamente via ERP de Ana Reis Brownies. Todos os direitos reservados.
        </div>

      </div>

    </div>
  );
}
export default ReportView;
