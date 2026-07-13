import React, { useMemo } from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  ShoppingBag, 
  Briefcase, 
  Layers, 
  AlertTriangle,
  UserCheck,
  Calendar,
  Sparkles
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  PieChart, 
  Pie, 
  Cell,
  AreaChart,
  Area
} from 'recharts';
import { AppState, Sale, CashFlow } from '../types';

interface DashboardViewProps {
  state: AppState;
  currency: string;
}

export function DashboardView({ state, currency }: DashboardViewProps) {
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: currency || 'BRL',
    }).format(val);
  };

  // 1. Calculations of metrics
  const metrics = useMemo(() => {
    const cashFlow = state.cashFlow;
    const sales = state.sales;
    const inventory = state.inventory;

    // Total balance (all time)
    const currentBalance = cashFlow.reduce((acc, item) => {
      return acc + (item.type === 'ENTRADA' ? item.value : -item.value);
    }, 0);

    // Filter current month (July 2026 in metadata/app time)
    const currentMonthPrefix = '2026-07';
    const monthFlow = cashFlow.filter(item => item.date.startsWith(currentMonthPrefix));
    
    const monthlyRevenue = monthFlow
      .filter(item => item.type === 'ENTRADA')
      .reduce((acc, item) => acc + item.value, 0);

    const monthlyExpense = monthFlow
      .filter(item => item.type === 'SAIDA')
      .reduce((acc, item) => acc + item.value, 0);

    const monthlyNetProfit = monthlyRevenue - monthlyExpense;

    // Vendas metrics
    const monthSales = sales.filter(item => item.date.startsWith(currentMonthPrefix) && item.status !== 'CANCELADO');
    const totalSalesValue = monthSales.reduce((acc, item) => acc + item.totalValue, 0);
    const totalSalesCount = monthSales.length;
    const ticketMedio = totalSalesCount > 0 ? totalSalesValue / totalSalesCount : 0;

    // Total brownies sold
    const totalBrowniesSold = monthSales.reduce((acc, sale) => {
      return acc + sale.products.reduce((pAcc, prod) => pAcc + prod.quantity, 0);
    }, 0);

    // Stock
    const totalItemsInStock = inventory.reduce((acc, item) => acc + item.quantity, 0);
    const lowStockItems = inventory.filter(item => item.quantity <= item.minQuantity).length;

    return {
      currentBalance,
      monthlyRevenue,
      monthlyExpense,
      monthlyNetProfit,
      totalSalesValue,
      ticketMedio,
      totalBrowniesSold,
      totalItemsInStock,
      lowStockItems,
    };
  }, [state]);

  // 2. Charts Data
  // A. Daily Cash Flow (entries and exits grouped by date)
  const dailyFlowData = useMemo(() => {
    const flowByDate: Record<string, { date: string; entradas: number; saidas: number; saldo: number }> = {};
    
    // Sort cash flow by date
    const sortedFlow = [...state.cashFlow].sort((a, b) => a.date.localeCompare(b.date));

    // Get last 15 days or filter for July 2026
    sortedFlow.forEach(item => {
      const dateFormatted = item.date.split('-').slice(2).join('/') + '/' + item.date.split('-')[1]; // e.g. '12/07'
      if (!flowByDate[item.date]) {
        flowByDate[item.date] = { date: dateFormatted, entradas: 0, saidas: 0, saldo: 0 };
      }
      if (item.type === 'ENTRADA') {
        flowByDate[item.date].entradas += item.value;
      } else {
        flowByDate[item.date].saidas += item.value;
      }
    });

    let runningAccumulator = 0;
    return Object.keys(flowByDate).sort().map(key => {
      const day = flowByDate[key];
      runningAccumulator += (day.entradas - day.saidas);
      return {
        ...day,
        saldo: runningAccumulator
      };
    }).slice(-10); // Show last 10 records for neat layout
  }, [state.cashFlow]);

  // B. Monthly Cash Flow (Grouped by Month)
  const monthlyFlowData = useMemo(() => {
    const flowByMonth: Record<string, { month: string; receitas: number; despesas: number }> = {};
    
    state.cashFlow.forEach(item => {
      const monthKey = item.date.slice(0, 7); // '2026-07'
      // Get readable Portuguese month names
      const monthsMap: Record<string, string> = {
        '01': 'Jan', '02': 'Fev', '03': 'Mar', '04': 'Abr', '05': 'Mai', '06': 'Jun',
        '07': 'Jul', '08': 'Ago', '09': 'Set', '10': 'Out', '11': 'Nov', '12': 'Dez'
      };
      const monthPart = monthKey.split('-')[1];
      const monthName = monthsMap[monthPart] || monthPart;

      if (!flowByMonth[monthKey]) {
        flowByMonth[monthKey] = { month: monthName, receitas: 0, despesas: 0 };
      }
      if (item.type === 'ENTRADA') {
        flowByMonth[monthKey].receitas += item.value;
      } else {
        flowByMonth[monthKey].despesas += item.value;
      }
    });

    return Object.keys(flowByMonth).sort().map(key => flowByMonth[key]);
  }, [state.cashFlow]);

  // C. Top Selling Products
  const topProductsData = useMemo(() => {
    const productSales: Record<string, { name: string; quantidade: number; total: number }> = {};
    
    state.sales.filter(s => s.status !== 'CANCELADO').forEach(sale => {
      sale.products.forEach(p => {
        if (!productSales[p.productId]) {
          productSales[p.productId] = { name: p.name, quantidade: 0, total: 0 };
        }
        productSales[p.productId].quantidade += p.quantity;
        productSales[p.productId].total += p.quantity * p.price;
      });
    });

    return Object.values(productSales)
      .sort((a, b) => b.quantidade - a.quantidade)
      .slice(0, 5); // top 5
  }, [state.sales]);

  // D. Receitas vs Despesas (Pie Chart by Categories)
  const categoryDistributionData = useMemo(() => {
    const catTotal: Record<string, number> = {};
    state.cashFlow.forEach(item => {
      if (!catTotal[item.category]) {
        catTotal[item.category] = 0;
      }
      catTotal[item.category] += item.value;
    });

    return Object.entries(catTotal).map(([name, value]) => ({
      name,
      value
    })).sort((a, b) => b.value - a.value).slice(0, 5);
  }, [state.cashFlow]);

  // E. Profit Evolution over time
  const profitEvolutionData = useMemo(() => {
    let accumulatedProfit = 0;
    const sortedFlow = [...state.cashFlow].sort((a, b) => a.date.localeCompare(b.date));
    
    return sortedFlow.map(item => {
      const profitDelta = item.type === 'ENTRADA' ? item.value : -item.value;
      accumulatedProfit += profitDelta;
      return {
        date: item.date.split('-').slice(2).join('/') + '/' + item.date.split('-')[1],
        lucro: accumulatedProfit,
      };
    }).slice(-10);
  }, [state.cashFlow]);

  // Premium Brown/Beige colors palette
  const COLORS = ['#6B4226', '#8B5A2B', '#CD853F', '#D2B48C', '#E6C280', '#BC8F8F'];

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-brand-brown to-brand-brown-hover rounded-3xl p-6 md:p-8 text-white relative overflow-hidden shadow-xl shadow-brand-brown/15">
        <div className="absolute inset-0 bg-[radial-gradient(#FAF5EE_1px,transparent_1px)] [background-size:24px_24px] opacity-10"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 backdrop-blur-md rounded-full text-xs font-semibold text-brand-beige mb-3 border border-white/5">
              <Sparkles className="w-3.5 h-3.5" /> Atelier de Brownies
            </div>
            <h1 className="text-2xl md:text-3xl font-display font-bold tracking-tight mb-2">
              Olá, Ana Reis!
            </h1>
            <p className="text-white/85 text-sm max-w-xl font-light">
              Bem-vinda ao seu ERP financeiro. Suas vendas de brownies estão integradas em tempo real com o caixa, estoque e relatórios.
            </p>
          </div>
          <div className="flex items-center gap-3 bg-white/15 backdrop-blur-md p-4 rounded-2xl border border-white/10 self-start md:self-auto shadow-inner">
            <Calendar className="w-5 h-5 text-brand-beige shrink-0" />
            <div className="text-left">
              <div className="text-xs text-white/70 font-light">Período Selecionado</div>
              <div className="text-sm font-semibold text-white">Julho de 2026</div>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Metric Card 1 */}
        <div className="bg-white dark:bg-brand-dark-card border border-brand-beige dark:border-neutral-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 bg-brand-beige/50 dark:bg-neutral-800 rounded-xl text-brand-brown">
              <DollarSign className="w-5 h-5" />
            </div>
            <span className="text-xs font-semibold px-2 py-0.5 bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 rounded-full flex items-center gap-1">
              <TrendingUp className="w-3 h-3" /> Caixa Geral
            </span>
          </div>
          <div className="text-xs text-neutral-400 dark:text-neutral-500 font-light mb-1">Saldo Atual Acumulado</div>
          <div className="text-xl md:text-2xl font-display font-bold text-neutral-900 dark:text-white">
            {formatCurrency(metrics.currentBalance)}
          </div>
        </div>

        {/* Metric Card 2 */}
        <div className="bg-white dark:bg-brand-dark-card border border-brand-beige dark:border-neutral-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 bg-brand-beige/50 dark:bg-neutral-800 rounded-xl text-brand-brown">
              <TrendingUp className="w-5 h-5" />
            </div>
            <span className="text-xs text-neutral-500 dark:text-neutral-400 font-light">Este mês</span>
          </div>
          <div className="text-xs text-neutral-400 dark:text-neutral-500 font-light mb-1">Receita Mensal</div>
          <div className="text-xl md:text-2xl font-display font-bold text-neutral-900 dark:text-white">
            {formatCurrency(metrics.monthlyRevenue)}
          </div>
        </div>

        {/* Metric Card 3 */}
        <div className="bg-white dark:bg-brand-dark-card border border-brand-beige dark:border-neutral-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 bg-brand-beige/50 dark:bg-neutral-800 rounded-xl text-neutral-600 dark:text-neutral-400">
              <TrendingDown className="w-5 h-5" />
            </div>
            <span className="text-xs text-neutral-500 dark:text-neutral-400 font-light">Este mês</span>
          </div>
          <div className="text-xs text-neutral-400 dark:text-neutral-500 font-light mb-1">Despesas Mensais</div>
          <div className="text-xl md:text-2xl font-display font-bold text-neutral-900 dark:text-white">
            {formatCurrency(metrics.monthlyExpense)}
          </div>
        </div>

        {/* Metric Card 4 */}
        <div className="bg-white dark:bg-brand-dark-card border border-brand-beige dark:border-neutral-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 bg-brand-brown/10 dark:bg-neutral-800 rounded-xl text-brand-brown">
              <Briefcase className="w-5 h-5" />
            </div>
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
              metrics.monthlyNetProfit >= 0 
                ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400' 
                : 'bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-400'
            }`}>
              {metrics.monthlyNetProfit >= 0 ? 'Lucro' : 'Prejuízo'}
            </span>
          </div>
          <div className="text-xs text-neutral-400 dark:text-neutral-500 font-light mb-1">Lucro Líquido do Mês</div>
          <div className="text-xl md:text-2xl font-display font-bold text-neutral-900 dark:text-white">
            {formatCurrency(metrics.monthlyNetProfit)}
          </div>
        </div>

        {/* Metric Card 5 */}
        <div className="bg-white dark:bg-brand-dark-card border border-brand-beige dark:border-neutral-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 bg-brand-beige/50 dark:bg-neutral-800 rounded-xl text-brand-brown">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <span className="text-xs text-neutral-500 dark:text-neutral-400 font-light">Faturamento</span>
          </div>
          <div className="text-xs text-neutral-400 dark:text-neutral-500 font-light mb-1">Total de Vendas (Mês)</div>
          <div className="text-xl md:text-2xl font-display font-bold text-neutral-900 dark:text-white">
            {formatCurrency(metrics.totalSalesValue)}
          </div>
        </div>

        {/* Metric Card 6 */}
        <div className="bg-white dark:bg-brand-dark-card border border-brand-beige dark:border-neutral-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 bg-brand-beige/50 dark:bg-neutral-800 rounded-xl text-brand-brown">
              <UserCheck className="w-5 h-5" />
            </div>
            <span className="text-xs text-neutral-500 dark:text-neutral-400 font-light">Consumo</span>
          </div>
          <div className="text-xs text-neutral-400 dark:text-neutral-500 font-light mb-1">Ticket Médio</div>
          <div className="text-xl md:text-2xl font-display font-bold text-neutral-900 dark:text-white">
            {formatCurrency(metrics.ticketMedio)}
          </div>
        </div>

        {/* Metric Card 7 */}
        <div className="bg-white dark:bg-brand-dark-card border border-brand-beige dark:border-neutral-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 bg-brand-beige/50 dark:bg-neutral-800 rounded-xl text-brand-brown">
              <Sparkles className="w-5 h-5" />
            </div>
            <span className="text-xs text-neutral-500 dark:text-neutral-400 font-light">Unidades</span>
          </div>
          <div className="text-xs text-neutral-400 dark:text-neutral-500 font-light mb-1">Brownies Vendidos</div>
          <div className="text-xl md:text-2xl font-display font-bold text-neutral-900 dark:text-white animate-pulse">
            {metrics.totalBrowniesSold} un
          </div>
        </div>

        {/* Metric Card 8 */}
        <div className="bg-white dark:bg-brand-dark-card border border-brand-beige dark:border-neutral-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all relative overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 bg-brand-beige/50 dark:bg-neutral-800 rounded-xl text-brand-brown">
              <Layers className="w-5 h-5" />
            </div>
          </div>
          <div className="text-xs text-neutral-400 dark:text-neutral-500 font-light mb-1">Produtos em Estoque</div>
          <div className="text-xl md:text-2xl font-display font-bold text-neutral-900 dark:text-white">
            {metrics.totalItemsInStock} un
          </div>
        </div>
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Daily Cash Flow (2/3 width on desktop) */}
        <div className="bg-white dark:bg-brand-dark-card border border-brand-beige dark:border-neutral-800 rounded-2xl p-5 shadow-sm lg:col-span-2">
          <h3 className="font-display font-bold text-neutral-800 dark:text-brand-beige text-base mb-1">
            Fluxo de Caixa Diário
          </h3>
          <p className="text-xs text-neutral-400 dark:text-neutral-500 font-light mb-6">
            Entradas, saídas e saldo acumulado nos últimos dias de operação.
          </p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyFlowData}>
                <defs>
                  <linearGradient id="colorEntradas" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorSaldo" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6B4226" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#6B4226" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E5E5" />
                <XAxis dataKey="date" stroke="#999999" fontSize={11} tickLine={false} />
                <YAxis stroke="#999999" fontSize={11} tickLine={false} />
                <Tooltip />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '11px' }} />
                <Area type="monotone" name="Entradas" dataKey="entradas" stroke="#10B981" fillOpacity={1} fill="url(#colorEntradas)" strokeWidth={2} />
                <Area type="monotone" name="Saídas" dataKey="saidas" stroke="#EF4444" fill="none" strokeWidth={2} />
                <Area type="monotone" name="Saldo Acumulado" dataKey="saldo" stroke="#6B4226" fillOpacity={1} fill="url(#colorSaldo)" strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Products distribution */}
        <div className="bg-white dark:bg-brand-dark-card border border-brand-beige dark:border-neutral-800 rounded-2xl p-5 shadow-sm">
          <h3 className="font-display font-bold text-neutral-800 dark:text-brand-beige text-base mb-1">
            Brownies Mais Vendidos
          </h3>
          <p className="text-xs text-neutral-400 dark:text-neutral-500 font-light mb-6">
            Relação de quantidade de brownies encomendados.
          </p>
          <div className="h-72">
            {topProductsData.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 border-2 border-dashed border-neutral-100 dark:border-neutral-800 rounded-xl">
                <p className="text-xs text-neutral-400 font-light">Nenhuma venda de brownie cadastrada no mês.</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topProductsData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E5E5E5" />
                  <XAxis type="number" stroke="#999999" fontSize={11} tickLine={false} />
                  <YAxis type="category" dataKey="name" stroke="#999999" fontSize={9} width={80} tickLine={false} />
                  <Tooltip />
                  <Bar name="Quantidade vendida (un)" dataKey="quantidade" fill="#6B4226" radius={[0, 4, 4, 0]}>
                    {topProductsData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Secondary Charts Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Monthly cash flow */}
        <div className="bg-white dark:bg-brand-dark-card border border-brand-beige dark:border-neutral-800 rounded-2xl p-5 shadow-sm">
          <h3 className="font-display font-bold text-neutral-800 dark:text-brand-beige text-base mb-1">
            Fluxo Mensal Histórico
          </h3>
          <p className="text-xs text-neutral-400 dark:text-neutral-500 font-light mb-6">
            Comparação macro de receitas e despesas por mês.
          </p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyFlowData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E5" vertical={false} />
                <XAxis dataKey="month" stroke="#999999" fontSize={11} tickLine={false} />
                <YAxis stroke="#999999" fontSize={11} tickLine={false} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar name="Receitas" dataKey="receitas" fill="#10B981" radius={[4, 4, 0, 0]} />
                <Bar name="Despesas" dataKey="despesas" fill="#EF4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category distribution */}
        <div className="bg-white dark:bg-brand-dark-card border border-brand-beige dark:border-neutral-800 rounded-2xl p-5 shadow-sm">
          <h3 className="font-display font-bold text-neutral-800 dark:text-brand-beige text-base mb-1">
            Receitas por Categoria
          </h3>
          <p className="text-xs text-neutral-400 dark:text-neutral-500 font-light mb-6">
            Detalhamento do caixa por centro de custo/receita.
          </p>
          <div className="h-56 flex items-center justify-center">
            {categoryDistributionData.length === 0 ? (
              <p className="text-xs text-neutral-400 font-light">Sem transações registradas.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Tooltip formatter={(value) => formatCurrency(value as number)} />
                  <Pie
                    data={categoryDistributionData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={75}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {categoryDistributionData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Legend verticalAlign="bottom" height={36} wrapperStyle={{ fontSize: '9px' }} iconSize={8} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Profit Evolution */}
        <div className="bg-white dark:bg-brand-dark-card border border-brand-beige dark:border-neutral-800 rounded-2xl p-5 shadow-sm">
          <h3 className="font-display font-bold text-neutral-800 dark:text-brand-beige text-base mb-1">
            Evolução do Lucro
          </h3>
          <p className="text-xs text-neutral-400 dark:text-neutral-500 font-light mb-6">
            Acompanhamento contínuo da margem líquida total.
          </p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={profitEvolutionData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E5" vertical={false} />
                <XAxis dataKey="date" stroke="#999999" fontSize={11} tickLine={false} />
                <YAxis stroke="#999999" fontSize={11} tickLine={false} />
                <Tooltip />
                <Line 
                  name="Lucro Acumulado" 
                  type="monotone" 
                  dataKey="lucro" 
                  stroke="#6B4226" 
                  strokeWidth={2.5} 
                  dot={{ r: 3 }} 
                  activeDot={{ r: 5 }} 
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
export default DashboardView;
