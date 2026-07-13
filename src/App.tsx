import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, 
  Trash2, 
  RotateCcw, 
  Download, 
  Upload, 
  Settings, 
  Database,
  Search,
  Sparkles,
  AlertTriangle,
  LogOut,
  Moon,
  Sun,
  X
} from 'lucide-react';
import { Sidebar, ScreenType } from './components/Sidebar';
import { ToastContainer, Toast, ToastType } from './components/Toast';
import { LoginView } from './components/LoginView';
import { DashboardView } from './components/DashboardView';
import { CrudTable, Column } from './components/CrudTable';
import { EntityForm } from './components/Forms';
import { ReportView } from './components/ReportView';

// Import Types
import { 
  Category, 
  Product, 
  InventoryItem, 
  Customer, 
  Supplier, 
  Sale, 
  Revenue, 
  Expense, 
  CashFlow, 
  SystemConfig,
  AppState
} from './types';

// Import Initial Data
import { 
  initialCategories, 
  initialProducts, 
  initialInventory, 
  initialCustomers, 
  initialSuppliers, 
  initialSales, 
  initialRevenues, 
  initialExpenses, 
  initialCashFlow, 
  initialConfig 
} from './initialData';

export default function App() {
  
  // 1. Core ERP States
  const [categories, setCategories] = useState<Category[]>(() => {
    const saved = localStorage.getItem('ar_categories');
    return saved ? JSON.parse(saved) : initialCategories;
  });

  const [products, setProducts] = useState<Product[]>(() => {
    const saved = localStorage.getItem('ar_products');
    return saved ? JSON.parse(saved) : initialProducts;
  });

  const [inventory, setInventory] = useState<InventoryItem[]>(() => {
    const saved = localStorage.getItem('ar_inventory');
    return saved ? JSON.parse(saved) : initialInventory;
  });

  const [customers, setCustomers] = useState<Customer[]>(() => {
    const saved = localStorage.getItem('ar_customers');
    return saved ? JSON.parse(saved) : initialCustomers;
  });

  const [suppliers, setSuppliers] = useState<Supplier[]>(() => {
    const saved = localStorage.getItem('ar_suppliers');
    return saved ? JSON.parse(saved) : initialSuppliers;
  });

  const [sales, setSales] = useState<Sale[]>(() => {
    const saved = localStorage.getItem('ar_sales');
    return saved ? JSON.parse(saved) : initialSales;
  });

  const [revenues, setRevenues] = useState<Revenue[]>(() => {
    const saved = localStorage.getItem('ar_revenues');
    return saved ? JSON.parse(saved) : initialRevenues;
  });

  const [expenses, setExpenses] = useState<Expense[]>(() => {
    const saved = localStorage.getItem('ar_expenses');
    return saved ? JSON.parse(saved) : initialExpenses;
  });

  const [cashFlow, setCashFlow] = useState<CashFlow[]>(() => {
    const saved = localStorage.getItem('ar_cashflow');
    return saved ? JSON.parse(saved) : initialCashFlow;
  });

  const [config, setConfig] = useState<SystemConfig>(() => {
    const saved = localStorage.getItem('ar_config');
    return saved ? JSON.parse(saved) : initialConfig;
  });

  // 2. Authentication & UI Control States
  const [userEmail, setUserEmail] = useState<string | null>(() => {
    return localStorage.getItem('ar_user_email');
  });

  const [activeScreen, setActiveScreen] = useState<ScreenType>('dashboard');
  const [toasts, setToasts] = useState<Toast[]>([]);
  
  // Global search & filters modal state
  const [globalSearchTerm, setGlobalSearchTerm] = useState('');
  const [showGlobalSearch, setShowGlobalSearch] = useState(false);

  // Modal forms controller
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formInitialData, setFormInitialData] = useState<any | null>(null);

  // 3. Sync states to localStorage
  useEffect(() => {
    localStorage.setItem('ar_categories', JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    localStorage.setItem('ar_products', JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem('ar_inventory', JSON.stringify(inventory));
  }, [inventory]);

  useEffect(() => {
    localStorage.setItem('ar_customers', JSON.stringify(customers));
  }, [customers]);

  useEffect(() => {
    localStorage.setItem('ar_suppliers', JSON.stringify(suppliers));
  }, [suppliers]);

  useEffect(() => {
    localStorage.setItem('ar_sales', JSON.stringify(sales));
  }, [sales]);

  useEffect(() => {
    localStorage.setItem('ar_revenues', JSON.stringify(revenues));
  }, [revenues]);

  useEffect(() => {
    localStorage.setItem('ar_expenses', JSON.stringify(expenses));
  }, [expenses]);

  useEffect(() => {
    localStorage.setItem('ar_cashflow', JSON.stringify(cashFlow));
  }, [cashFlow]);

  useEffect(() => {
    localStorage.setItem('ar_config', JSON.stringify({ ...config, theme: 'light' }));
    // Always enforce light mode globally
    document.documentElement.classList.remove('dark');
  }, [config]);

  // Toast notifier helper
  const addToast = (message: string, type: ToastType = 'success') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // 4. Handle Login & Logout
  const handleLogin = (email: string) => {
    setUserEmail(email);
    localStorage.setItem('ar_user_email', email);
    addToast('Bem-vinda, Ana Reis! Autenticação realizada com sucesso.', 'success');
  };

  const handleLogout = () => {
    setUserEmail(null);
    localStorage.removeItem('ar_user_email');
    addToast('Sessão encerrada com segurança.', 'info');
  };

  // 5. Dynamic Currency Formatting
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: config.currency || 'BRL',
    }).format(val);
  };

  // 6. State Modification Handlers (Save / Delete / Duplicate / Import)
  const saveRecord = (entityType: ScreenType, data: any) => {
    let message = 'Registro salvo com sucesso!';
    const isEdit = !!data.id;
    const finalData = isEdit ? data : { ...data, id: `rec_${Math.random().toString(36).substring(2, 9)}` };

    // Primary action routers
    switch (entityType) {
      case 'categories':
        setCategories((prev) => 
          isEdit ? prev.map((item) => (item.id === data.id ? finalData : item)) : [...prev, finalData]
        );
        break;

      case 'products':
        setProducts((prev) => 
          isEdit ? prev.map((item) => (item.id === data.id ? finalData : item)) : [...prev, finalData]
        );
        // Automatically verify inventory for the product
        const existingStock = inventory.find(i => i.productId === finalData.id);
        if (!existingStock && !isEdit) {
          const newStockItem: InventoryItem = {
            id: `inv_${Math.random().toString(36).substring(2, 9)}`,
            productId: finalData.id,
            productName: finalData.name,
            quantity: 0,
            minQuantity: 5,
            unit: 'Unidade',
            costPrice: finalData.costPrice
          };
          setInventory((prev) => [...prev, newStockItem]);
        }
        break;

      case 'inventory':
        setInventory((prev) => 
          isEdit ? prev.map((item) => (item.id === data.id ? finalData : item)) : [...prev, finalData]
        );
        break;

      case 'customers':
        setCustomers((prev) => 
          isEdit ? prev.map((item) => (item.id === data.id ? finalData : item)) : [...prev, finalData]
        );
        break;

      case 'suppliers':
        setSuppliers((prev) => 
          isEdit ? prev.map((item) => (item.id === data.id ? finalData : item)) : [...prev, finalData]
        );
        break;

      case 'revenues':
        setRevenues((prev) => 
          isEdit ? prev.map((item) => (item.id === data.id ? finalData : item)) : [...prev, finalData]
        );
        // Sync to general cash flow
        if (isEdit) {
          setCashFlow((prev) => prev.map((item) => item.referenceId === finalData.id ? {
            ...item,
            date: finalData.date,
            category: finalData.category,
            description: finalData.description,
            value: finalData.value,
            paymentMethod: finalData.paymentMethod
          } : item));
        } else {
          const newFlow: CashFlow = {
            id: `cf_${Math.random().toString(36).substring(2, 9)}`,
            date: finalData.date,
            type: 'ENTRADA',
            category: finalData.category,
            description: finalData.description,
            value: finalData.value,
            paymentMethod: finalData.paymentMethod,
            referenceId: finalData.id
          };
          setCashFlow((prev) => [...prev, newFlow]);
        }
        break;

      case 'expenses':
        setExpenses((prev) => 
          isEdit ? prev.map((item) => (item.id === data.id ? finalData : item)) : [...prev, finalData]
        );
        // Sync to general cash flow
        if (isEdit) {
          setCashFlow((prev) => prev.map((item) => item.referenceId === finalData.id ? {
            ...item,
            date: finalData.date,
            category: finalData.category,
            description: finalData.description,
            value: finalData.value,
            paymentMethod: finalData.paymentMethod
          } : item));
        } else {
          const newFlow: CashFlow = {
            id: `cf_${Math.random().toString(36).substring(2, 9)}`,
            date: finalData.date,
            type: 'SAIDA',
            category: finalData.category,
            description: finalData.description,
            value: finalData.value,
            paymentMethod: finalData.paymentMethod,
            referenceId: finalData.id
          };
          setCashFlow((prev) => [...prev, newFlow]);
        }
        break;

      case 'cashFlow':
        setCashFlow((prev) => 
          isEdit ? prev.map((item) => (item.id === data.id ? finalData : item)) : [...prev, finalData]
        );
        break;

      case 'sales':
        setSales((prev) => 
          isEdit ? prev.map((item) => (item.id === data.id ? finalData : item)) : [...prev, finalData]
        );

        // Core dynamic automation logic on Sales save:
        // Update Inventory & CashFlow
        if (!isEdit) {
          // A. Decrement product inventory for each items sold
          const updatedInv = [...inventory];
          let lowStockNotified = false;

          finalData.products.forEach((saleProd: any) => {
            const stockIndex = updatedInv.findIndex(i => i.productId === saleProd.productId);
            if (stockIndex !== -1) {
              const currentStock = updatedInv[stockIndex].quantity;
              const newQty = Math.max(0, currentStock - saleProd.quantity);
              updatedInv[stockIndex].quantity = newQty;

              // Fire warning toast if stock dips below minimum
              if (newQty <= updatedInv[stockIndex].minQuantity && !lowStockNotified) {
                addToast(`Estoque baixo para o produto: ${updatedInv[stockIndex].productName}! Restam apenas ${newQty} un.`, 'warning');
                lowStockNotified = true;
              }
            }
          });
          setInventory(updatedInv);

          // B. Append automatically to Revenues state
          const newRevenue: Revenue = {
            id: `rev_${Math.random().toString(36).substring(2, 9)}`,
            date: finalData.date,
            description: `Venda de Brownies #${finalData.id.split('_').slice(-1)}`,
            category: 'Venda de Brownies',
            customerId: finalData.customerId,
            customerName: finalData.customerName,
            paymentMethod: finalData.paymentMethod,
            value: finalData.totalValue,
            observations: finalData.observations
          };
          setRevenues((prev) => [...prev, newRevenue]);

          // C. Append automatically to CashFlow state
          const newFlow: CashFlow = {
            id: `cf_${Math.random().toString(36).substring(2, 9)}`,
            date: finalData.date,
            type: 'ENTRADA',
            category: 'Venda de Brownies',
            description: `Venda de Brownies #${finalData.id.split('_').slice(-1)}`,
            value: finalData.totalValue,
            paymentMethod: finalData.paymentMethod,
            referenceId: finalData.id
          };
          setCashFlow((prev) => [...prev, newFlow]);

          // D. Register to customer purchase history
          if (finalData.customerId) {
            setCustomers((prev) => prev.map((cust) => {
              if (cust.id === finalData.customerId) {
                return {
                  ...cust,
                  purchaseHistory: [
                    ...cust.purchaseHistory,
                    { saleId: finalData.id, date: finalData.date, value: finalData.totalValue }
                  ]
                };
              }
              return cust;
            }));
          }

          message = 'Venda registrada! Estoque, caixa e indicadores atualizados automaticamente.';
        }
        break;
    }

    addToast(message, 'success');
    setIsFormOpen(false);
    setFormInitialData(null);
  };

  const deleteRecord = (entityType: ScreenType, recordId: string) => {
    switch (entityType) {
      case 'categories':
        setCategories((prev) => prev.filter((item) => item.id !== recordId));
        break;
      case 'products':
        setProducts((prev) => prev.filter((item) => item.id !== recordId));
        break;
      case 'inventory':
        setInventory((prev) => prev.filter((item) => item.id !== recordId));
        break;
      case 'customers':
        setCustomers((prev) => prev.filter((item) => item.id !== recordId));
        break;
      case 'suppliers':
        setSuppliers((prev) => prev.filter((item) => item.id !== recordId));
        break;
      case 'revenues':
        setRevenues((prev) => prev.filter((item) => item.id !== recordId));
        setCashFlow((prev) => prev.filter((item) => item.referenceId !== recordId));
        break;
      case 'expenses':
        setExpenses((prev) => prev.filter((item) => item.id !== recordId));
        setCashFlow((prev) => prev.filter((item) => item.referenceId !== recordId));
        break;
      case 'cashFlow':
        setCashFlow((prev) => prev.filter((item) => item.id !== recordId));
        break;
      case 'sales':
        setSales((prev) => prev.filter((item) => item.id !== recordId));
        setCashFlow((prev) => prev.filter((item) => item.referenceId !== recordId));
        break;
    }
    addToast('Registro excluído com sucesso.', 'info');
  };

  const deleteBatchRecords = (entityType: ScreenType, items: any[]) => {
    const idsToDelete = new Set(items.map((i) => i.id));
    switch (entityType) {
      case 'categories':
        setCategories((prev) => prev.filter((item) => !idsToDelete.has(item.id)));
        break;
      case 'products':
        setProducts((prev) => prev.filter((item) => !idsToDelete.has(item.id)));
        break;
      case 'inventory':
        setInventory((prev) => prev.filter((item) => !idsToDelete.has(item.id)));
        break;
      case 'customers':
        setCustomers((prev) => prev.filter((item) => !idsToDelete.has(item.id)));
        break;
      case 'suppliers':
        setSuppliers((prev) => prev.filter((item) => !idsToDelete.has(item.id)));
        break;
      case 'revenues':
        setRevenues((prev) => prev.filter((item) => !idsToDelete.has(item.id)));
        setCashFlow((prev) => prev.filter((item) => !item.referenceId || !idsToDelete.has(item.referenceId)));
        break;
      case 'expenses':
        setExpenses((prev) => prev.filter((item) => !idsToDelete.has(item.id)));
        setCashFlow((prev) => prev.filter((item) => !item.referenceId || !idsToDelete.has(item.referenceId)));
        break;
      case 'cashFlow':
        setCashFlow((prev) => prev.filter((item) => !idsToDelete.has(item.id)));
        break;
      case 'sales':
        setSales((prev) => prev.filter((item) => !idsToDelete.has(item.id)));
        setCashFlow((prev) => prev.filter((item) => !item.referenceId || !idsToDelete.has(item.referenceId)));
        break;
    }
    addToast(`${items.length} registros excluídos com sucesso.`, 'info');
  };

  const duplicateRecord = (entityType: ScreenType, item: any) => {
    const duplicated = {
      ...item,
      id: `rec_${Math.random().toString(36).substring(2, 9)}`,
      name: item.name ? `${item.name} (Cópia)` : undefined,
      description: item.description ? `${item.description} (Cópia)` : undefined,
      code: item.code ? `${item.code}-C` : undefined,
    };
    saveRecord(entityType, duplicated);
  };

  const handleImportedData = (entityType: ScreenType, parsedList: any[]) => {
    // Basic automatic key translation mapping
    const parsedWithIds = parsedList.map(item => {
      const mapped: any = { id: `rec_${Math.random().toString(36).substring(2, 9)}` };
      for (const key in item) {
        let cleanKey = key.trim().toLowerCase();
        // Simple mapping table rules
        if (cleanKey.includes('nome') || cleanKey.includes('razão')) mapped.name = item[key];
        else if (cleanKey.includes('código') || cleanKey.includes('sku')) mapped.code = item[key];
        else if (cleanKey.includes('categoria')) mapped.category = item[key];
        else if (cleanKey.includes('preço de custo') || cleanKey.includes('custo')) mapped.costPrice = Number(item[key]);
        else if (cleanKey.includes('preço de venda') || cleanKey.includes('venda')) mapped.salePrice = Number(item[key]);
        else if (cleanKey.includes('quantidade') || cleanKey.includes('qtd')) mapped.quantity = Number(item[key]);
        else if (cleanKey.includes('descrição')) mapped.description = item[key];
        else if (cleanKey.includes('status')) mapped.status = item[key];
        else if (cleanKey.includes('valor')) mapped.value = Number(item[key]);
        else if (cleanKey.includes('data')) mapped.date = item[key];
        else mapped[key] = item[key];
      }
      return mapped;
    });

    switch (entityType) {
      case 'categories': setCategories((prev) => [...prev, ...parsedWithIds]); break;
      case 'products': setProducts((prev) => [...prev, ...parsedWithIds]); break;
      case 'inventory': setInventory((prev) => [...prev, ...parsedWithIds]); break;
      case 'customers': setCustomers((prev) => [...prev, ...parsedWithIds]); break;
      case 'suppliers': setSuppliers((prev) => [...prev, ...parsedWithIds]); break;
      case 'revenues': setRevenues((prev) => [...prev, ...parsedWithIds]); break;
      case 'expenses': setExpenses((prev) => [...prev, ...parsedWithIds]); break;
      case 'cashFlow': setCashFlow((prev) => [...prev, ...parsedWithIds]); break;
      case 'sales': setSales((prev) => [...prev, ...parsedWithIds]); break;
    }
    addToast(`${parsedList.length} registros importados com sucesso!`, 'success');
  };

  // 7. System Backup download & Restore helpers
  const handleDownloadBackup = () => {
    const fullState: AppState = {
      categories,
      products,
      inventory,
      customers,
      suppliers,
      sales,
      revenues,
      expenses,
      cashFlow,
      config
    };
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(fullState, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `ana_reis_brownies_backup_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    addToast('Backup do banco de dados baixado com sucesso!', 'success');
  };

  const handleRestoreBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const fileReader = new FileReader();
    fileReader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string) as AppState;
        
        // Overwrite standard tables if present
        if (json.categories) setCategories(json.categories);
        if (json.products) setProducts(json.products);
        if (json.inventory) setInventory(json.inventory);
        if (json.customers) setCustomers(json.customers);
        if (json.suppliers) setSuppliers(json.suppliers);
        if (json.sales) setSales(json.sales);
        if (json.revenues) setRevenues(json.revenues);
        if (json.expenses) setExpenses(json.expenses);
        if (json.cashFlow) setCashFlow(json.cashFlow);
        if (json.config) setConfig(json.config);

        addToast('Banco de dados restaurado com sucesso! Todos os dados foram atualizados.', 'success');
      } catch (err) {
        addToast('Arquivo de backup inválido ou corrompido.', 'error');
      }
    };
    fileReader.readAsText(file);
  };

  const handleResetData = () => {
    if (window.confirm('Aviso: Isso irá redefinir todo o sistema para os dados padrões de demonstração. Deseja continuar?')) {
      setCategories(initialCategories);
      setProducts(initialProducts);
      setInventory(initialInventory);
      setCustomers(initialCustomers);
      setSuppliers(initialSuppliers);
      setSales(initialSales);
      setRevenues(initialRevenues);
      setExpenses(initialExpenses);
      setCashFlow(initialCashFlow);
      setConfig(initialConfig);
      addToast('Sistema resetado para dados padrões de demonstração.', 'info');
    }
  };

  const handleClearForProduction = () => {
    if (window.confirm('⚠️ ATENÇÃO: Isso irá apagar permanentemente todos os produtos, estoques, clientes, fornecedores, vendas, despesas, receitas e lançamentos de fluxo de caixa para iniciar o sistema completamente limpo para uso em produção. Deseja continuar?')) {
      setProducts([]);
      setInventory([]);
      setCustomers([]);
      setSuppliers([]);
      setSales([]);
      setRevenues([]);
      setExpenses([]);
      setCashFlow([]);
      addToast('Banco de dados zerado com sucesso! Sistema pronto para produção.', 'success');
    }
  };

  // 8. Global Cross-Entity Search Results Calculation
  const globalSearchResults = useMemo(() => {
    if (!globalSearchTerm) return [];
    const lower = globalSearchTerm.toLowerCase();
    const results: { type: string; title: string; subtitle: string; screen: ScreenType }[] = [];

    // Search products
    products.forEach(p => {
      if (p.name.toLowerCase().includes(lower) || p.code.toLowerCase().includes(lower)) {
        results.push({ type: 'Produto', title: p.name, subtitle: `Código: ${p.code} - Preço: ${formatCurrency(p.salePrice)}`, screen: 'products' });
      }
    });

    // Search clients
    customers.forEach(c => {
      if (c.name.toLowerCase().includes(lower) || c.email.toLowerCase().includes(lower)) {
        results.push({ type: 'Cliente', title: c.name, subtitle: `Instagram: ${c.instagram} - Telefone: ${c.phone}`, screen: 'customers' });
      }
    });

    // Search sales
    sales.forEach(s => {
      if (s.customerName.toLowerCase().includes(lower) || s.id.toLowerCase().includes(lower)) {
        results.push({ type: 'Venda', title: `Venda ${s.id}`, subtitle: `Cliente: ${s.customerName} - Total: ${formatCurrency(s.totalValue)}`, screen: 'sales' });
      }
    });

    // Search cash flow
    cashFlow.forEach(cf => {
      if (cf.description.toLowerCase().includes(lower) || cf.category.toLowerCase().includes(lower)) {
        results.push({ type: 'Fluxo de Caixa', title: cf.description, subtitle: `Categoria: ${cf.category} - Valor: ${formatCurrency(cf.value)}`, screen: 'cashFlow' });
      }
    });

    return results;
  }, [globalSearchTerm, products, customers, sales, cashFlow]);

  // Protected Auth Route Guard
  if (!userEmail) {
    return (
      <>
        <LoginView 
          onLogin={handleLogin} 
          currency={config.currency} 
          expectedEmail={config.loginEmail || 'contato@anareis.com.br'}
          expectedPassword={config.loginPassword || 'brownie123'}
        />
        <ToastContainer toasts={toasts} removeToast={removeToast} />
      </>
    );
  }

  // 9. Columns Configurations for CRUD Tables
  const cashFlowColumns: Column<CashFlow>[] = [
    { key: 'date', label: 'Data', sortable: true },
    { 
      key: 'type', 
      label: 'Tipo', 
      sortable: true,
      render: (item) => (
        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${item.type === 'ENTRADA' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400' : 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400'}`}>
          {item.type}
        </span>
      )
    },
    { key: 'category', label: 'Categoria', sortable: true },
    { key: 'description', label: 'Descrição', sortable: true },
    { 
      key: 'value', 
      label: 'Valor', 
      sortable: true,
      render: (item) => (
        <span className={`font-mono font-bold ${item.type === 'ENTRADA' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600'}`}>
          {item.type === 'ENTRADA' ? '+' : '-'}{formatCurrency(item.value)}
        </span>
      )
    },
    { key: 'paymentMethod', label: 'Forma de Pagto' },
    { key: 'observations', label: 'Observações' }
  ];

  const revenueColumns: Column<Revenue>[] = [
    { key: 'date', label: 'Data', sortable: true },
    { key: 'description', label: 'Descrição', sortable: true },
    { key: 'category', label: 'Categoria', sortable: true },
    { key: 'customerName', label: 'Cliente', sortable: true },
    { key: 'paymentMethod', label: 'Forma de Pagto' },
    { 
      key: 'value', 
      label: 'Valor', 
      sortable: true,
      render: (item) => <span className="font-mono font-bold text-emerald-600">{formatCurrency(item.value)}</span>
    }
  ];

  const expenseColumns: Column<Expense>[] = [
    { key: 'date', label: 'Data', sortable: true },
    { key: 'description', label: 'Descrição', sortable: true },
    { key: 'category', label: 'Categoria', sortable: true },
    { key: 'supplierName', label: 'Fornecedor', sortable: true },
    { key: 'paymentMethod', label: 'Forma de Pagto' },
    { 
      key: 'value', 
      label: 'Valor', 
      sortable: true,
      render: (item) => <span className="font-mono font-bold text-rose-600">{formatCurrency(item.value)}</span>
    },
    { 
      key: 'status', 
      label: 'Status', 
      sortable: true,
      render: (item) => (
        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${item.status === 'PAGO' ? 'bg-emerald-50 text-emerald-700' : item.status === 'PENDENTE' ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-700'}`}>
          {item.status}
        </span>
      )
    }
  ];

  const productColumns: Column<Product>[] = [
    { key: 'code', label: 'Código SKU', sortable: true },
    { key: 'name', label: 'Nome do Brownie', sortable: true },
    { key: 'category', label: 'Categoria', sortable: true },
    { 
      key: 'salePrice', 
      label: 'Preço Venda', 
      sortable: true,
      render: (item) => <span className="font-mono font-semibold">{formatCurrency(item.salePrice)}</span>
    },
    { 
      key: 'costPrice', 
      label: 'Preço Custo', 
      sortable: true,
      render: (item) => <span className="font-mono text-neutral-500">{formatCurrency(item.costPrice)}</span>
    },
    { 
      key: 'margin', 
      label: 'Margem (%)', 
      sortable: true,
      render: (item) => <span className="font-mono font-bold text-emerald-600">+{item.margin}%</span>
    },
    { 
      key: 'status', 
      label: 'Status', 
      sortable: true,
      render: (item) => (
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${item.status === 'ATIVO' ? 'bg-emerald-50 text-emerald-700' : 'bg-neutral-100 text-neutral-500'}`}>
          {item.status}
        </span>
      )
    }
  ];

  const inventoryColumns: Column<InventoryItem>[] = [
    { key: 'productName', label: 'Brownie/Insumo', sortable: true },
    { 
      key: 'quantity', 
      label: 'Qtd Estoque', 
      sortable: true,
      render: (item) => (
        <span className={`font-mono font-bold ${item.quantity <= item.minQuantity ? 'text-rose-600 animate-pulse' : ''}`}>
          {item.quantity} {item.unit}
        </span>
      )
    },
    { key: 'minQuantity', label: 'Qtd Mínima', sortable: true },
    { key: 'supplierName', label: 'Fornecedor', sortable: true },
    { key: 'lastPurchaseDate', label: 'Última Compra' },
    { 
      key: 'costPrice', 
      label: 'Custo Un.', 
      render: (item) => <span className="font-mono">{formatCurrency(item.costPrice)}</span>
    }
  ];

  const customerColumns: Column<Customer>[] = [
    { key: 'name', label: 'Nome Cliente', sortable: true },
    { key: 'phone', label: 'Telefone' },
    { key: 'whatsapp', label: 'WhatsApp' },
    { key: 'instagram', label: 'Instagram', render: (item) => <span className="font-mono text-neutral-500">{item.instagram}</span> },
    { key: 'email', label: 'E-mail' },
    { key: 'createdAt', label: 'Cadastro', sortable: true },
    { 
      key: 'totalBought', 
      label: 'Histórico Compras',
      render: (item) => {
        const total = item.purchaseHistory?.reduce((acc, h) => acc + h.value, 0) || 0;
        return <span className="font-mono font-bold text-emerald-600">{formatCurrency(total)}</span>;
      }
    }
  ];

  const supplierColumns: Column<Supplier>[] = [
    { key: 'name', label: 'Fornecedor', sortable: true },
    { key: 'cnpj', label: 'CNPJ' },
    { key: 'contactPerson', label: 'Contato Principal' },
    { key: 'phone', label: 'Telefone' },
    { key: 'email', label: 'E-mail' },
    { key: 'productsSupplied', label: 'Insumos Fornecidos' }
  ];

  const categoryColumns: Column<Category>[] = [
    { key: 'name', label: 'Nome da Categoria', sortable: true },
    { 
      key: 'type', 
      label: 'Tipo de Categoria', 
      sortable: true,
      render: (item) => (
        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${item.type === 'RECEITA' ? 'bg-emerald-50 text-emerald-700' : item.type === 'DESPESA' ? 'bg-rose-50 text-rose-700' : 'bg-brand-brown/10 text-brand-brown'}`}>
          {item.type}
        </span>
      )
    }
  ];

  const saleColumns: Column<Sale>[] = [
    { key: 'id', label: 'ID Pedido', sortable: true, render: (item) => <span className="font-mono font-bold">{item.id.split('_').slice(-1)}</span> },
    { key: 'date', label: 'Data', sortable: true },
    { key: 'customerName', label: 'Cliente', sortable: true },
    { 
      key: 'products', 
      label: 'Itens Pedidos',
      render: (item) => (
        <div className="flex flex-col gap-0.5">
          {item.products.map((p, idx) => (
            <span key={idx} className="text-[11px] text-neutral-500">
              • {p.name} ({p.quantity}x)
            </span>
          ))}
        </div>
      )
    },
    { 
      key: 'discount', 
      label: 'Desconto', 
      render: (item) => <span className="font-mono text-rose-600">-{formatCurrency(item.discount)}</span>
    },
    { 
      key: 'totalValue', 
      label: 'Valor Líquido', 
      sortable: true,
      render: (item) => <span className="font-mono font-bold text-emerald-600">{formatCurrency(item.totalValue)}</span>
    },
    { key: 'paymentMethod', label: 'Forma Pagto' },
    { 
      key: 'status', 
      label: 'Status', 
      sortable: true,
      render: (item) => (
        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${item.status === 'PAGO' ? 'bg-emerald-50 text-emerald-700' : item.status === 'PENDENTE' ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-750'}`}>
          {item.status}
        </span>
      )
    }
  ];

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#FAF8F5] dark:bg-brand-dark transition-colors duration-300">
      
      {/* Sidebar navigation */}
      <Sidebar 
        activeScreen={activeScreen} 
        setActiveScreen={setActiveScreen} 
        onLogout={handleLogout}
        companyName={config.companyName}
      />

      {/* Main Panel Frame */}
      <main className="flex-1 p-4 md:p-8 overflow-y-auto no-scrollbar max-w-7xl mx-auto w-full space-y-6">
        
        {/* Top bar with quick utility search & indicators */}
        <div className="flex items-center justify-between pb-4 border-b border-brand-beige/30 dark:border-neutral-800/60 print:hidden gap-4">
          <div className="relative max-w-md w-full">
            <button
              onClick={() => setShowGlobalSearch(true)}
              className="w-full text-left pl-10 pr-4 py-2 bg-white dark:bg-brand-dark-card border border-brand-beige dark:border-neutral-800 text-xs text-neutral-400 hover:text-neutral-500 rounded-2xl flex items-center gap-2 shadow-inner"
            >
              <Search className="w-4 h-4 absolute left-3.5 text-neutral-400" />
              Pesquisa global inteligente...
            </button>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="text-right hidden md:block">
              <div className="text-[11px] font-bold text-neutral-800 dark:text-brand-beige">Ana Reis Brownies</div>
              <div className="text-[9px] uppercase tracking-widest text-neutral-400">Atelier Online</div>
            </div>
          </div>
        </div>

        {/* SCREEN ROUTER */}
        {activeScreen === 'dashboard' && (
          <DashboardView state={{ categories, products, inventory, customers, suppliers, sales, revenues, expenses, cashFlow, config }} currency={config.currency} />
        )}

        {activeScreen === 'cashFlow' && (
          <CrudTable
            title="Fluxo de Caixa"
            subtitle="Controle e lançamentos gerais de entradas e saídas do caixa"
            columns={cashFlowColumns}
            data={cashFlow}
            entityName="Fluxo de Caixa"
            onAddClick={() => { setIsFormOpen(true); setFormEntityType('cashFlow'); setFormInitialData(null); }}
            onEditClick={(item) => { setIsFormOpen(true); setFormEntityType('cashFlow'); setFormInitialData(item); }}
            onDelete={(item) => deleteRecord('cashFlow', item.id)}
            onDeleteBatch={(items) => deleteBatchRecords('cashFlow', items)}
            onDuplicate={(item) => duplicateRecord('cashFlow', item)}
            onImport={(list) => handleImportedData('cashFlow', list)}
            searchPlaceholder="Pesquisar transações..."
            filterFields={[
              { key: 'type', label: 'Tipo', type: 'select', options: [{ value: 'ENTRADA', label: 'Entradas' }, { value: 'SAIDA', label: 'Saídas' }] },
              { key: 'category', label: 'Categoria', type: 'select', options: categories.map(c => ({ value: c.name, label: c.name })) },
              { key: 'paymentMethod', label: 'Forma Pagto', type: 'select', options: [{ value: 'PIX', label: 'PIX' }, { value: 'Cartão de Crédito', label: 'Crédito' }, { value: 'Dinheiro', label: 'Dinheiro' }] }
            ]}
          />
        )}

        {activeScreen === 'revenues' && (
          <CrudTable
            title="Controle de Receitas"
            subtitle="Visualização e lançamento de receitas extras e vendas integradas"
            columns={revenueColumns}
            data={revenues}
            entityName="Receitas"
            onAddClick={() => { setIsFormOpen(true); setFormEntityType('revenues'); setFormInitialData(null); }}
            onEditClick={(item) => { setIsFormOpen(true); setFormEntityType('revenues'); setFormInitialData(item); }}
            onDelete={(item) => deleteRecord('revenues', item.id)}
            onDeleteBatch={(items) => deleteBatchRecords('revenues', items)}
            onDuplicate={(item) => duplicateRecord('revenues', item)}
            onImport={(list) => handleImportedData('revenues', list)}
            searchPlaceholder="Pesquisar receitas..."
            filterFields={[
              { key: 'category', label: 'Categoria', type: 'select', options: categories.filter(c => c.type === 'RECEITA').map(c => ({ value: c.name, label: c.name })) },
              { key: 'paymentMethod', label: 'Forma Pagto', type: 'select', options: [{ value: 'PIX', label: 'PIX' }, { value: 'Cartão de Crédito', label: 'Crédito' }, { value: 'Dinheiro', label: 'Dinheiro' }] }
            ]}
          />
        )}

        {activeScreen === 'expenses' && (
          <CrudTable
            title="Controle de Despesas"
            subtitle="Acompanhamento de custos de ingredientes, embalagens e contas"
            columns={expenseColumns}
            data={expenses}
            entityName="Despesas"
            onAddClick={() => { setIsFormOpen(true); setFormEntityType('expenses'); setFormInitialData(null); }}
            onEditClick={(item) => { setIsFormOpen(true); setFormEntityType('expenses'); setFormInitialData(item); }}
            onDelete={(item) => deleteRecord('expenses', item.id)}
            onDeleteBatch={(items) => deleteBatchRecords('expenses', items)}
            onDuplicate={(item) => duplicateRecord('expenses', item)}
            onImport={(list) => handleImportedData('expenses', list)}
            searchPlaceholder="Pesquisar despesas..."
            filterFields={[
              { key: 'category', label: 'Categoria', type: 'select', options: categories.filter(c => c.type === 'DESPESA').map(c => ({ value: c.name, label: c.name })) },
              { key: 'status', label: 'Status', type: 'select', options: [{ value: 'PAGO', label: 'Pago' }, { value: 'PENDENTE', label: 'Pendente' }, { value: 'ATRASADO', label: 'Atrasado' }] }
            ]}
          />
        )}

        {activeScreen === 'products' && (
          <CrudTable
            title="Menu de Brownies &amp; Produtos"
            subtitle="Cadastro e definição de custos, preços de venda e margens de lucro"
            columns={productColumns}
            data={products}
            entityName="Produtos"
            onAddClick={() => { setIsFormOpen(true); setFormEntityType('products'); setFormInitialData(null); }}
            onEditClick={(item) => { setIsFormOpen(true); setFormEntityType('products'); setFormInitialData(item); }}
            onDelete={(item) => deleteRecord('products', item.id)}
            onDeleteBatch={(items) => deleteBatchRecords('products', items)}
            onDuplicate={(item) => duplicateRecord('products', item)}
            onImport={(list) => handleImportedData('products', list)}
            searchPlaceholder="Pesquisar brownies..."
            filterFields={[
              { key: 'category', label: 'Categoria', type: 'select', options: categories.filter(c => c.type === 'PRODUTO').map(c => ({ value: c.name, label: c.name })) },
              { key: 'status', label: 'Status', type: 'select', options: [{ value: 'ATIVO', label: 'Ativo' }, { value: 'INATIVO', label: 'Inativo' }] }
            ]}
          />
        )}

        {activeScreen === 'inventory' && (
          <CrudTable
            title="Controle de Estoque"
            subtitle="Quantidade de brownies em estoque e ingredientes de produção"
            columns={inventoryColumns}
            data={inventory}
            entityName="Estoque"
            onAddClick={() => { setIsFormOpen(true); setFormEntityType('inventory'); setFormInitialData(null); }}
            onEditClick={(item) => { setIsFormOpen(true); setFormEntityType('inventory'); setFormInitialData(item); }}
            onDelete={(item) => deleteRecord('inventory', item.id)}
            onDeleteBatch={(items) => deleteBatchRecords('inventory', items)}
            onDuplicate={(item) => duplicateRecord('inventory', item)}
            onImport={(list) => handleImportedData('inventory', list)}
            searchPlaceholder="Pesquisar estoque..."
          />
        )}

        {activeScreen === 'sales' && (
          <CrudTable
            title="Registro de Vendas"
            subtitle="Histórico e cadastro de novos pedidos com atualização integrada de estoque"
            columns={saleColumns}
            data={sales}
            entityName="Vendas"
            onAddClick={() => { setIsFormOpen(true); setFormEntityType('sales'); setFormInitialData(null); }}
            onEditClick={(item) => { setIsFormOpen(true); setFormEntityType('sales'); setFormInitialData(item); }}
            onDelete={(item) => deleteRecord('sales', item.id)}
            onDeleteBatch={(items) => deleteBatchRecords('sales', items)}
            onDuplicate={(item) => duplicateRecord('sales', item)}
            onImport={(list) => handleImportedData('sales', list)}
            searchPlaceholder="Pesquisar vendas..."
            filterFields={[
              { key: 'status', label: 'Status', type: 'select', options: [{ value: 'PAGO', label: 'Pago' }, { value: 'PENDENTE', label: 'Pendente' }] },
              { key: 'paymentMethod', label: 'Forma Pagto', type: 'select', options: [{ value: 'PIX', label: 'PIX' }, { value: 'Cartão de Crédito', label: 'Crédito' }] }
            ]}
          />
        )}

        {activeScreen === 'customers' && (
          <CrudTable
            title="Carteira de Clientes"
            subtitle="Cadastro, dados de contato e histórico de compras"
            columns={customerColumns}
            data={customers}
            entityName="Clientes"
            onAddClick={() => { setIsFormOpen(true); setFormEntityType('customers'); setFormInitialData(null); }}
            onEditClick={(item) => { setIsFormOpen(true); setFormEntityType('customers'); setFormInitialData(item); }}
            onDelete={(item) => deleteRecord('customers', item.id)}
            onDeleteBatch={(items) => deleteBatchRecords('customers', items)}
            onDuplicate={(item) => duplicateRecord('customers', item)}
            onImport={(list) => handleImportedData('customers', list)}
            searchPlaceholder="Pesquisar clientes por nome..."
          />
        )}

        {activeScreen === 'suppliers' && (
          <CrudTable
            title="Fornecedores Homologados"
            subtitle="Registro de distribuidoras de cacau, embalagens e açúcar"
            columns={supplierColumns}
            data={suppliers}
            entityName="Fornecedores"
            onAddClick={() => { setIsFormOpen(true); setFormEntityType('suppliers'); setFormInitialData(null); }}
            onEditClick={(item) => { setIsFormOpen(true); setFormEntityType('suppliers'); setFormInitialData(item); }}
            onDelete={(item) => deleteRecord('suppliers', item.id)}
            onDeleteBatch={(items) => deleteBatchRecords('suppliers', items)}
            onDuplicate={(item) => duplicateRecord('suppliers', item)}
            onImport={(list) => handleImportedData('suppliers', list)}
            searchPlaceholder="Pesquisar fornecedores..."
          />
        )}

        {activeScreen === 'categories' && (
          <CrudTable
            title="Categorias Operacionais"
            subtitle="Configuração de centros de custo para despesas e tipos de receita"
            columns={categoryColumns}
            data={categories}
            entityName="Categorias"
            onAddClick={() => { setIsFormOpen(true); setFormEntityType('categories'); setFormInitialData(null); }}
            onEditClick={(item) => { setIsFormOpen(true); setFormEntityType('categories'); setFormInitialData(item); }}
            onDelete={(item) => deleteRecord('categories', item.id)}
            onDeleteBatch={(items) => deleteBatchRecords('categories', items)}
            onDuplicate={(item) => duplicateRecord('categories', item)}
            onImport={(list) => handleImportedData('categories', list)}
            searchPlaceholder="Pesquisar categorias..."
            filterFields={[
              { key: 'type', label: 'Tipo', type: 'select', options: [{ value: 'RECEITA', label: 'Receita' }, { value: 'DESPESA', label: 'Despesa' }, { value: 'PRODUTO', label: 'Produto' }] }
            ]}
          />
        )}

        {activeScreen === 'reports' && (
          <ReportView state={{ categories, products, inventory, customers, suppliers, sales, revenues, expenses, cashFlow, config }} currency={config.currency} />
        )}

        {activeScreen === 'config' && (
          <div className="bg-white dark:bg-brand-dark-card border border-brand-beige dark:border-neutral-800 rounded-3xl p-6 md:p-8 shadow-sm space-y-6">
            <div>
              <h3 className="font-display font-bold text-neutral-800 dark:text-brand-beige text-lg tracking-tight">Configurações do ERP</h3>
              <p className="text-xs text-neutral-400 dark:text-neutral-500 font-light">Customize a moeda, identidade visual do seu atelier e preferências globais.</p>
            </div>
            
            <div className="h-[1px] bg-brand-beige/40 dark:bg-neutral-800/60"></div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs font-semibold">
              <div className="space-y-1.5">
                <label className="block text-neutral-600 dark:text-neutral-400">Nome da Empresa</label>
                <input
                  type="text"
                  value={config.companyName}
                  onChange={(e) => setConfig({ ...config, companyName: e.target.value })}
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:outline-none dark:text-white font-bold"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-neutral-600 dark:text-neutral-400">Moeda Padrão</label>
                <select
                  value={config.currency}
                  onChange={(e) => setConfig({ ...config, currency: e.target.value })}
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:outline-none dark:text-white font-bold"
                >
                  <option value="BRL">Real Brasileiro (R$ - BRL)</option>
                  <option value="USD">Dólar Americano ($ - USD)</option>
                  <option value="EUR">Euro (€ - EUR)</option>
                </select>
              </div>

              {/* Theme selection removed to keep always light mode */}

              <div className="space-y-1.5 md:col-span-2">
                <h4 className="font-display font-semibold text-neutral-800 dark:text-brand-beige text-sm mt-4">Credenciais de Acesso (Segurança de Produção)</h4>
                <p className="text-[10px] text-neutral-400 font-light mb-2">Personalize o e-mail e a senha de login do seu ERP para garantir a privacidade dos seus dados em produção.</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="block text-neutral-600 dark:text-neutral-400 text-xs">E-mail de Acesso</label>
                    <input
                      type="email"
                      value={config.loginEmail || 'contato@anareis.com.br'}
                      onChange={(e) => setConfig({ ...config, loginEmail: e.target.value })}
                      placeholder="contato@anareis.com.br"
                      className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:outline-none dark:text-white font-semibold"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-neutral-600 dark:text-neutral-400 text-xs">Senha de Segurança</label>
                    <input
                      type="text"
                      value={config.loginPassword || 'brownie123'}
                      onChange={(e) => setConfig({ ...config, loginPassword: e.target.value })}
                      placeholder="Sua senha secreta"
                      className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:outline-none dark:text-white font-semibold"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 flex flex-col sm:flex-row justify-between items-center gap-3 border-t">
              <button 
                onClick={handleClearForProduction} 
                className="w-full sm:w-auto py-2.5 px-4 bg-amber-50 text-amber-800 dark:bg-amber-950/20 dark:text-amber-400 border border-amber-200 dark:border-amber-900/40 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-amber-100 transition-all shadow-sm"
              >
                <Database className="w-4 h-4" /> Zerar Banco para Produção
              </button>
              <button 
                onClick={handleResetData} 
                className="w-full sm:w-auto py-2.5 px-4 bg-rose-50 text-rose-700 dark:bg-rose-950/20 dark:text-rose-400 border border-rose-200 dark:border-rose-900/40 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-rose-100 transition-all"
              >
                <RotateCcw className="w-4 h-4" /> Restaurar Padrões de Fábrica
              </button>
            </div>
          </div>
        )}

        {activeScreen === 'backup' && (
          <div className="bg-white dark:bg-brand-dark-card border border-brand-beige dark:border-neutral-800 rounded-3xl p-6 md:p-8 shadow-sm space-y-6">
            <div>
              <h3 className="font-display font-bold text-neutral-800 dark:text-brand-beige text-lg tracking-tight">Painel de Backups</h3>
              <p className="text-xs text-neutral-400 dark:text-neutral-500 font-light">Exporte todo o seu banco de dados financeiro local ou restaure arquivos de salvamentos anteriores.</p>
            </div>

            <div className="h-[1px] bg-brand-beige/40 dark:bg-neutral-800/60"></div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-6 border border-brand-beige dark:border-neutral-800 rounded-2xl bg-brand-beige-light/40 dark:bg-neutral-900/40 text-center space-y-4 flex flex-col items-center justify-center">
                <Database className="w-10 h-10 text-brand-brown" />
                <div className="space-y-1">
                  <h4 className="font-display font-bold text-sm text-neutral-800 dark:text-brand-beige">Exportar Salva-Vidas</h4>
                  <p className="text-[11px] text-neutral-400 font-light">Baixe a imagem completa do banco contendo clientes, vendas, despesas, categorias e configurações atuais.</p>
                </div>
                <button
                  onClick={handleDownloadBackup}
                  className="py-2.5 px-4 bg-brand-brown hover:bg-brand-brown-hover text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-brand-brown/10 transition-all"
                >
                  <Download className="w-4 h-4" /> Download do Backup (.json)
                </button>
              </div>

              <div className="p-6 border border-brand-beige dark:border-neutral-800 rounded-2xl bg-neutral-50 dark:bg-neutral-900/30 text-center space-y-4 flex flex-col items-center justify-center relative">
                <Upload className="w-10 h-10 text-neutral-400" />
                <div className="space-y-1">
                  <h4 className="font-display font-bold text-sm text-neutral-800 dark:text-brand-beige">Restaurar de Backup</h4>
                  <p className="text-[11px] text-neutral-400 font-light">Faça upload do arquivo .json de backup gerado anteriormente para sobrescrever a base atual de forma instantânea.</p>
                </div>
                <div className="relative">
                  <input
                    type="file"
                    accept=".json"
                    onChange={handleRestoreBackup}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full"
                  />
                  <button className="py-2.5 px-4 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-800 rounded-xl text-xs font-semibold text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 transition-all pointer-events-none">
                    Selecionar Arquivo .json
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

      </main>

      {/* Global Form Modal Window Overlay */}
      {isFormOpen && (
        <EntityForm
          entityType={formEntityType}
          initialData={formInitialData}
          categories={categories}
          products={products}
          customers={customers}
          suppliers={suppliers}
          onSave={(data) => saveRecord(formEntityType, data)}
          onCancel={() => { setIsFormOpen(false); setFormInitialData(null); }}
          currency={config.currency}
        />
      )}

      {/* Global search overlay menu */}
      {showGlobalSearch && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-start justify-center z-50 p-4 pt-16">
          <div className="bg-white dark:bg-brand-dark-card border border-brand-beige dark:border-neutral-800 rounded-3xl w-full max-w-xl p-6 relative shadow-2xl animate-fade-in">
            <button
              onClick={() => { setShowGlobalSearch(false); setGlobalSearchTerm(''); }}
              className="absolute top-4 right-4 text-neutral-400 hover:text-neutral-600 rounded-full p-1"
            >
              <X className="w-5 h-5" />
            </button>
            
            <h3 className="font-display font-bold text-neutral-800 dark:text-brand-beige text-base mb-4 flex items-center gap-1.5">
              <Search className="w-4.5 h-4.5 text-brand-brown" /> Pesquisador Global Inteligente
            </h3>

            <input
              type="text"
              autoFocus
              value={globalSearchTerm}
              onChange={(e) => setGlobalSearchTerm(e.target.value)}
              placeholder="Digite o nome de um brownie, cliente, pedido ou categoria..."
              className="w-full text-xs p-3.5 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:outline-none focus:ring-1.5 focus:ring-brand-brown dark:text-white"
            />

            <div className="mt-4 max-h-60 overflow-y-auto divide-y divide-neutral-100 dark:divide-neutral-800 no-scrollbar">
              {globalSearchTerm && globalSearchResults.length === 0 ? (
                <div className="py-8 text-center text-xs text-neutral-400 font-light">Nenhum registro correspondente encontrado.</div>
              ) : (
                globalSearchResults.map((res, idx) => (
                  <div
                    key={idx}
                    onClick={() => {
                      setActiveScreen(res.screen);
                      setShowGlobalSearch(false);
                      setGlobalSearchTerm('');
                    }}
                    className="py-3 px-1 hover:bg-brand-beige/20 dark:hover:bg-neutral-800 rounded-lg cursor-pointer transition-colors flex items-center justify-between"
                  >
                    <div className="text-left">
                      <div className="text-xs font-bold text-neutral-800 dark:text-brand-beige">{res.title}</div>
                      <div className="text-[10px] text-neutral-400 font-light mt-0.5">{res.subtitle}</div>
                    </div>
                    <span className="text-[9px] uppercase font-bold tracking-wider bg-brand-beige text-brand-brown dark:bg-neutral-800 dark:text-brand-beige px-2 py-0.5 rounded-full">
                      {res.type}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Helper state for form context */}
      {(() => {
        // Just keeping typescript references tidy
        return null;
      })()}

      {/* Global Toasts Container */}
      <ToastContainer toasts={toasts} removeToast={removeToast} />

    </div>
  );
}

// Temporary formEntityType context holder
let formEntityType: 'categories' | 'products' | 'inventory' | 'customers' | 'suppliers' | 'sales' | 'revenues' | 'expenses' | 'cashFlow' = 'products';
function setFormEntityType(type: typeof formEntityType) {
  formEntityType = type;
}
