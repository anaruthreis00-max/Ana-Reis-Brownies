import React, { useState, useEffect, useMemo } from 'react';
import { X, Plus, Trash2, Calendar, Sparkles } from 'lucide-react';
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
  SaleProduct 
} from '../types';

interface EntityFormProps {
  entityType: 'categories' | 'products' | 'inventory' | 'customers' | 'suppliers' | 'sales' | 'revenues' | 'expenses' | 'cashFlow';
  initialData?: any;
  categories: Category[];
  products: Product[];
  customers: Customer[];
  suppliers: Supplier[];
  onSave: (data: any) => void;
  onCancel: () => void;
  currency: string;
}

export function EntityForm({
  entityType,
  initialData,
  categories,
  products,
  customers,
  suppliers,
  onSave,
  onCancel,
  currency
}: EntityFormProps) {
  
  const isEdit = !!initialData;

  // Initialize unified form state helper
  const [formData, setFormData] = useState<any>({});

  // 1. Initial State Loading
  useEffect(() => {
    if (initialData) {
      setFormData({ ...initialData });
    } else {
      // Default configurations for new entries
      const todayStr = new Date().toISOString().split('T')[0];
      switch (entityType) {
        case 'categories':
          setFormData({ name: '', type: 'RECEITA' });
          break;
        case 'products':
          setFormData({ code: `PROD-${Math.floor(1000 + Math.random() * 9000)}`, name: '', category: '', costPrice: 0, salePrice: 0, margin: 0, description: '', photo: '', status: 'ATIVO' });
          break;
        case 'inventory':
          setFormData({ productId: '', productName: '', quantity: 0, minQuantity: 5, unit: 'Unidade', supplierId: '', supplierName: '', lastPurchaseDate: todayStr, costPrice: 0 });
          break;
        case 'customers':
          setFormData({ name: '', phone: '', whatsapp: '', instagram: '', email: '', createdAt: todayStr, observations: '', purchaseHistory: [] });
          break;
        case 'suppliers':
          setFormData({ name: '', phone: '', email: '', contactPerson: '', productsSupplied: '', cnpj: '', address: '', observations: '' });
          break;
        case 'sales':
          setFormData({ customerId: '', customerName: '', products: [] as SaleProduct[], discount: 0, totalValue: 0, paymentMethod: 'PIX', status: 'PAGO', date: todayStr, observations: '' });
          break;
        case 'revenues':
          setFormData({ date: todayStr, description: '', category: '', customerId: '', customerName: '', paymentMethod: 'PIX', value: 0, observations: '' });
          break;
        case 'expenses':
          setFormData({ date: todayStr, description: '', category: '', supplierId: '', supplierName: '', paymentMethod: 'PIX', value: 0, status: 'PAGO', observations: '' });
          break;
        case 'cashFlow':
          setFormData({ date: todayStr, type: 'ENTRADA', category: '', description: '', value: 0, paymentMethod: 'PIX', observations: '' });
          break;
      }
    }
  }, [entityType, initialData]);

  // Calculations for specific fields on fly
  // For products: auto calculate margin
  useEffect(() => {
    if (entityType === 'products') {
      const cost = Number(formData.costPrice || 0);
      const sale = Number(formData.salePrice || 0);
      if (cost > 0) {
        const marginPct = ((sale - cost) / cost) * 100;
        if (formData.margin !== marginPct) {
          setFormData((prev: any) => ({ ...prev, margin: parseFloat(marginPct.toFixed(2)) }));
        }
      }
    }
  }, [formData.costPrice, formData.salePrice, entityType]);

  // For inventory: auto fetch cost price and supplier info if product changes
  const handleInventoryProductChange = (productId: string) => {
    const matchedProd = products.find(p => p.id === productId);
    if (matchedProd) {
      setFormData((prev: any) => ({
        ...prev,
        productId,
        productName: matchedProd.name,
        costPrice: matchedProd.costPrice
      }));
    }
  };

  // For sales: dynamic calculation of total value
  const saleTotalCalculated = useMemo(() => {
    if (entityType !== 'sales' || !formData.products) return 0;
    const subtotal = (formData.products as SaleProduct[]).reduce((acc, curr) => acc + (curr.price * curr.quantity), 0);
    const discount = Number(formData.discount || 0);
    return Math.max(0, subtotal - discount);
  }, [formData.products, formData.discount, entityType]);

  // Save submit handler
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Auto populate read-only computed metrics before save
    let finalData = { ...formData };
    if (entityType === 'sales') {
      finalData.totalValue = saleTotalCalculated;
      const client = customers.find(c => c.id === finalData.customerId);
      if (client) {
        finalData.customerName = client.name;
      } else {
        finalData.customerName = 'Consumidor Final';
      }
    }

    if (entityType === 'inventory') {
      const sup = suppliers.find(s => s.id === finalData.supplierId);
      if (sup) finalData.supplierName = sup.name;
    }

    if (entityType === 'revenues' && finalData.customerId) {
      const client = customers.find(c => c.id === finalData.customerId);
      if (client) finalData.customerName = client.name;
    }

    if (entityType === 'expenses' && finalData.supplierId) {
      const sup = suppliers.find(s => s.id === finalData.supplierId);
      if (sup) finalData.supplierName = sup.name;
    }

    onSave(finalData);
  };

  // Helper selectors for layout categories
  const categoryOptions = useMemo(() => {
    if (entityType === 'revenues') return categories.filter(c => c.type === 'RECEITA');
    if (entityType === 'expenses') return categories.filter(c => c.type === 'DESPESA');
    if (entityType === 'products') return categories.filter(c => c.type === 'PRODUTO');
    if (entityType === 'cashFlow') {
      return formData.type === 'ENTRADA' 
        ? categories.filter(c => c.type === 'RECEITA') 
        : categories.filter(c => c.type === 'DESPESA');
    }
    return [];
  }, [categories, entityType, formData.type]);

  // Sale product item management
  const addProductToSale = () => {
    const itemToAdd: SaleProduct = {
      productId: products[0]?.id || '',
      name: products[0]?.name || '',
      quantity: 1,
      price: products[0]?.salePrice || 0
    };
    setFormData((prev: any) => ({
      ...prev,
      products: [...(prev.products || []), itemToAdd]
    }));
  };

  const handleSaleProductChange = (index: number, field: keyof SaleProduct, val: any) => {
    const updatedProducts = [...(formData.products || [])];
    if (field === 'productId') {
      const selected = products.find(p => p.id === val);
      if (selected) {
        updatedProducts[index] = {
          ...updatedProducts[index],
          productId: val,
          name: selected.name,
          price: selected.salePrice
        };
      }
    } else {
      updatedProducts[index] = {
        ...updatedProducts[index],
        [field]: val
      };
    }
    setFormData((prev: any) => ({ ...prev, products: updatedProducts }));
  };

  const removeProductFromSale = (index: number) => {
    const updatedProducts = (formData.products || []).filter((_: any, idx: number) => idx !== index);
    setFormData((prev: any) => ({ ...prev, products: updatedProducts }));
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: currency || 'BRL',
    }).format(val);
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white dark:bg-brand-dark-card border border-brand-beige dark:border-neutral-800 rounded-3xl w-full max-w-2xl p-6 md:p-8 relative shadow-2xl my-8 transition-all animate-fade-in max-h-[90vh] overflow-y-auto no-scrollbar">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-brand-beige/30 dark:border-neutral-800/50 mb-6">
          <div>
            <span className="text-[10px] uppercase font-bold text-brand-brown tracking-widest bg-brand-beige px-2 py-0.5 rounded-full dark:bg-neutral-800 dark:text-brand-beige">
              {entityType.toUpperCase()}
            </span>
            <h3 className="font-display font-bold text-neutral-800 dark:text-brand-beige text-xl mt-1 tracking-tight">
              {isEdit ? 'Editar Registro' : 'Novo Cadastro'}
            </h3>
          </div>
          <button
            onClick={onCancel}
            className="p-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-full transition-colors text-neutral-400 hover:text-neutral-600"
          >
            <X className="w-5.5 h-5.5" />
          </button>
        </div>

        {/* Dynamic Forms Switch */}
        <form onSubmit={handleSubmit} className="space-y-6">
          
          {/* CATEGORIES FORM */}
          {entityType === 'categories' && (
            <div className="grid grid-cols-1 gap-5">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Nome da Categoria</label>
                <input
                  type="text"
                  required
                  value={formData.name || ''}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Ex: Brownies Especiais, Cacau, Fornecedores"
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Tipo de Aplicação</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['RECEITA', 'DESPESA', 'PRODUTO'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setFormData({ ...formData, type: t })}
                      className={`p-3 rounded-xl text-xs font-semibold border transition-all ${
                        formData.type === t 
                          ? 'bg-brand-brown text-white border-brand-brown' 
                          : 'bg-neutral-50 dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* PRODUCTS FORM */}
          {entityType === 'products' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Código SKU</label>
                <input
                  type="text"
                  required
                  value={formData.code || ''}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Nome do Brownie/Produto</label>
                <input
                  type="text"
                  required
                  value={formData.name || ''}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Ex: Brownie de Nutella Especial"
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Categoria</label>
                <select
                  required
                  value={formData.category || ''}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                >
                  <option value="">Selecione...</option>
                  {categories.filter(c => c.type === 'PRODUTO').map((cat) => (
                    <option key={cat.id} value={cat.name}>{cat.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Status</label>
                <select
                  value={formData.status || 'ATIVO'}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                >
                  <option value="ATIVO">Ativo</option>
                  <option value="INATIVO">Inativo</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Preço de Custo ({currency})</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={formData.costPrice || 0}
                  onChange={(e) => setFormData({ ...formData, costPrice: Number(e.target.value) })}
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Preço de Venda ({currency})</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={formData.salePrice || 0}
                  onChange={(e) => setFormData({ ...formData, salePrice: Number(e.target.value) })}
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                />
              </div>
              <div className="md:col-span-2">
                <div className="p-3 bg-brand-beige/45 dark:bg-neutral-800/40 border border-brand-beige/80 dark:border-neutral-800 rounded-2xl flex items-center justify-between text-xs font-semibold text-brand-brown dark:text-brand-beige">
                  <span>Margem de Lucro Calculada:</span>
                  <span className="font-mono text-sm font-bold bg-white dark:bg-neutral-900 px-3 py-1 rounded-lg">
                    {formData.margin || 0}%
                  </span>
                </div>
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Descrição Curta</label>
                <textarea
                  value={formData.description || ''}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={2}
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                />
              </div>
            </div>
          )}

          {/* INVENTORY FORM */}
          {entityType === 'inventory' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Produto Vinculado</label>
                <select
                  required
                  value={formData.productId || ''}
                  onChange={(e) => handleInventoryProductChange(e.target.value)}
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                >
                  <option value="">Selecione...</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Unidade de Medida</label>
                <select
                  value={formData.unit || 'Unidade'}
                  onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                >
                  <option value="Unidade">Unidade (un)</option>
                  <option value="Pacote">Pacote (pct)</option>
                  <option value="Caixa">Caixa (cx)</option>
                  <option value="kg">Quilo (kg)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Quantidade Atual</label>
                <input
                  type="number"
                  required
                  value={formData.quantity || 0}
                  onChange={(e) => setFormData({ ...formData, quantity: Number(e.target.value) })}
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Quantidade Mínima (Alerta)</label>
                <input
                  type="number"
                  required
                  value={formData.minQuantity || 5}
                  onChange={(e) => setFormData({ ...formData, minQuantity: Number(e.target.value) })}
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Fornecedor Preferencial</label>
                <select
                  value={formData.supplierId || ''}
                  onChange={(e) => setFormData({ ...formData, supplierId: e.target.value })}
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                >
                  <option value="">Selecione...</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Data da Última Compra</label>
                <input
                  type="date"
                  value={formData.lastPurchaseDate || ''}
                  onChange={(e) => setFormData({ ...formData, lastPurchaseDate: e.target.value })}
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                />
              </div>
            </div>
          )}

          {/* CUSTOMERS FORM */}
          {entityType === 'customers' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Nome Completo</label>
                <input
                  type="text"
                  required
                  value={formData.name || ''}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Ex: Mariana Silva"
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">E-mail</label>
                <input
                  type="email"
                  value={formData.email || ''}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="mariana@gmail.com"
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Telefone</label>
                <input
                  type="text"
                  value={formData.phone || ''}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="(21) 99999-9999"
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">WhatsApp</label>
                <input
                  type="text"
                  value={formData.whatsapp || ''}
                  onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                  placeholder="(21) 99999-9999"
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Instagram (@)</label>
                <input
                  type="text"
                  value={formData.instagram || ''}
                  onChange={(e) => setFormData({ ...formData, instagram: e.target.value })}
                  placeholder="@mari_silva"
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Data de Cadastro</label>
                <input
                  type="date"
                  value={formData.createdAt || ''}
                  onChange={(e) => setFormData({ ...formData, createdAt: e.target.value })}
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Observações</label>
                <textarea
                  value={formData.observations || ''}
                  onChange={(e) => setFormData({ ...formData, observations: e.target.value })}
                  rows={2}
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                />
              </div>
            </div>
          )}

          {/* SUPPLIERS FORM */}
          {entityType === 'suppliers' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Razão Social / Nome</label>
                <input
                  type="text"
                  required
                  value={formData.name || ''}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Ex: Embalagens Finas Ltda"
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">CNPJ</label>
                <input
                  type="text"
                  value={formData.cnpj || ''}
                  onChange={(e) => setFormData({ ...formData, cnpj: e.target.value })}
                  placeholder="00.000.000/0001-00"
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Contato Principal</label>
                <input
                  type="text"
                  value={formData.contactPerson || ''}
                  onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                  placeholder="Renata Souza"
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Telefone</label>
                <input
                  type="text"
                  value={formData.phone || ''}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="(11) 99999-9999"
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">E-mail</label>
                <input
                  type="email"
                  value={formData.email || ''}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="vendas@fornecedor.com"
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Insumos/Produtos Fornecidos</label>
                <input
                  type="text"
                  value={formData.productsSupplied || ''}
                  onChange={(e) => setFormData({ ...formData, productsSupplied: e.target.value })}
                  placeholder="Ex: Cacau Belga, Manteiga, Caixas de Papel Kraft"
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Endereço Completo</label>
                <input
                  type="text"
                  value={formData.address || ''}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Rua das Acácias, 100 - Campinas/SP"
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                />
              </div>
            </div>
          )}

          {/* SALES FORM */}
          {entityType === 'sales' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Cliente</label>
                  <select
                    required
                    value={formData.customerId || ''}
                    onChange={(e) => setFormData({ ...formData, customerId: e.target.value })}
                    className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                  >
                    <option value="">Consumidor Final (Sem Cadastro)</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Data da Venda</label>
                  <input
                    type="date"
                    required
                    value={formData.date || ''}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                  />
                </div>
              </div>

              {/* Multiple products list */}
              <div className="border border-brand-beige dark:border-neutral-800 rounded-2xl p-4 bg-brand-beige-light/35 dark:bg-neutral-900/30">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-display font-bold text-xs text-brand-brown flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" /> Brownies &amp; Itens da Venda
                  </h4>
                  <button
                    type="button"
                    onClick={addProductToSale}
                    className="py-1 px-3 bg-white dark:bg-neutral-800 border border-brand-brown/10 rounded-lg text-[10px] font-bold text-brand-brown dark:text-brand-beige hover:bg-brand-beige/20 flex items-center gap-1 transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" /> Adicionar Brownie
                  </button>
                </div>

                {(!formData.products || formData.products.length === 0) ? (
                  <div className="py-6 text-center text-[11px] text-neutral-400 font-light">
                    Nenhum brownie adicionado a esta venda. Adicione um para calcular os valores.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {(formData.products as SaleProduct[]).map((prod, index) => (
                      <div key={index} className="grid grid-cols-12 gap-2 items-center">
                        <div className="col-span-5">
                          <select
                            value={prod.productId}
                            onChange={(e) => handleSaleProductChange(index, 'productId', e.target.value)}
                            className="w-full text-[11px] p-2 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg focus:outline-none"
                          >
                            {products.map(p => (
                              <option key={p.id} value={p.id}>{p.name} ({formatCurrency(p.salePrice)})</option>
                            ))}
                          </select>
                        </div>
                        <div className="col-span-3">
                          <input
                            type="number"
                            min="1"
                            value={prod.quantity}
                            onChange={(e) => handleSaleProductChange(index, 'quantity', Number(e.target.value))}
                            className="w-full text-center text-[11px] p-2 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg font-mono"
                            placeholder="Qtd"
                          />
                        </div>
                        <div className="col-span-3">
                          <input
                            type="number"
                            step="0.01"
                            value={prod.price}
                            onChange={(e) => handleSaleProductChange(index, 'price', Number(e.target.value))}
                            className="w-full text-right text-[11px] p-2 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg font-mono"
                            placeholder="Preço"
                          />
                        </div>
                        <div className="col-span-1 text-center">
                          <button
                            type="button"
                            onClick={() => removeProductFromSale(index)}
                            className="p-1.5 text-neutral-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Bottom sales configurations */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Desconto ({currency})</label>
                  <input
                    type="number"
                    step="0.1"
                    value={formData.discount || 0}
                    onChange={(e) => setFormData({ ...formData, discount: Number(e.target.value) })}
                    className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Forma de Pagamento</label>
                  <select
                    value={formData.paymentMethod || 'PIX'}
                    onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                    className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                  >
                    <option value="PIX">PIX</option>
                    <option value="Cartão de Crédito">Cartão de Crédito</option>
                    <option value="Cartão de Débito">Cartão de Débito</option>
                    <option value="Dinheiro">Dinheiro</option>
                    <option value="Transferência Bancária">Transferência Bancária</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Status da Venda</label>
                  <select
                    value={formData.status || 'PAGO'}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                  >
                    <option value="PAGO">Pago / Concluído</option>
                    <option value="PENDENTE">Aguardando Pagamento</option>
                    <option value="CANCELADO">Cancelado</option>
                  </select>
                </div>
              </div>

              <div className="p-4 bg-brand-brown text-white rounded-2xl flex items-center justify-between shadow-lg">
                <span className="text-xs font-medium uppercase tracking-wider">Valor Final Líquido a Receber</span>
                <span className="font-display font-bold text-xl font-mono">
                  {formatCurrency(saleTotalCalculated)}
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Observações da Venda</label>
                <textarea
                  value={formData.observations || ''}
                  onChange={(e) => setFormData({ ...formData, observations: e.target.value })}
                  rows={2}
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                />
              </div>
            </div>
          )}

          {/* REVENUES FORM */}
          {entityType === 'revenues' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Data</label>
                <input
                  type="date"
                  required
                  value={formData.date || ''}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Descrição</label>
                <input
                  type="text"
                  required
                  value={formData.description || ''}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Ex: Venda avulsa brownie de café"
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Categoria de Receita</label>
                <select
                  required
                  value={formData.category || ''}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                >
                  <option value="">Selecione...</option>
                  {categoryOptions.map((c) => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Cliente Vinculado (Opcional)</label>
                <select
                  value={formData.customerId || ''}
                  onChange={(e) => setFormData({ ...formData, customerId: e.target.value })}
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                >
                  <option value="">Nenhum</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Forma de Pagamento</label>
                <select
                  value={formData.paymentMethod || 'PIX'}
                  onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                >
                  <option value="PIX">PIX</option>
                  <option value="Cartão de Crédito">Cartão de Crédito</option>
                  <option value="Cartão de Débito">Cartão de Débito</option>
                  <option value="Dinheiro">Dinheiro</option>
                  <option value="Transferência Bancária">Transferência Bancária</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Valor Total Recebido ({currency})</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={formData.value || 0}
                  onChange={(e) => setFormData({ ...formData, value: Number(e.target.value) })}
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white font-mono"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Observações</label>
                <textarea
                  value={formData.observations || ''}
                  onChange={(e) => setFormData({ ...formData, observations: e.target.value })}
                  rows={2}
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                />
              </div>
            </div>
          )}

          {/* EXPENSES FORM */}
          {entityType === 'expenses' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Data de Vencimento/Pagamento</label>
                <input
                  type="date"
                  required
                  value={formData.date || ''}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Descrição da Despesa</label>
                <input
                  type="text"
                  required
                  value={formData.description || ''}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Ex: Compra de chocolate em pó 100%"
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Categoria de Despesa</label>
                <select
                  required
                  value={formData.category || ''}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                >
                  <option value="">Selecione...</option>
                  {categoryOptions.map((c) => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Fornecedor Vinculado</label>
                <select
                  value={formData.supplierId || ''}
                  onChange={(e) => setFormData({ ...formData, supplierId: e.target.value })}
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                >
                  <option value="">Nenhum</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Forma de Pagamento</label>
                <select
                  value={formData.paymentMethod || 'PIX'}
                  onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                >
                  <option value="PIX">PIX</option>
                  <option value="Boleto Bancário">Boleto Bancário</option>
                  <option value="Cartão de Crédito">Cartão de Crédito</option>
                  <option value="Dinheiro">Dinheiro</option>
                  <option value="Débito Automático">Débito Automático</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Valor da Despesa ({currency})</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={formData.value || 0}
                  onChange={(e) => setFormData({ ...formData, value: Number(e.target.value) })}
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Status de Pagamento</label>
                <select
                  value={formData.status || 'PAGO'}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white font-semibold"
                >
                  <option value="PAGO">Pago</option>
                  <option value="PENDENTE">Pendente / Aberto</option>
                  <option value="ATRASADO">Atrasado</option>
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Observações / Detalhes</label>
                <textarea
                  value={formData.observations || ''}
                  onChange={(e) => setFormData({ ...formData, observations: e.target.value })}
                  rows={2}
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                />
              </div>
            </div>
          )}

          {/* CASHFLOW FORM */}
          {entityType === 'cashFlow' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Data do Lançamento</label>
                <input
                  type="date"
                  required
                  value={formData.date || ''}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Tipo de Movimentação</label>
                <select
                  value={formData.type || 'ENTRADA'}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                >
                  <option value="ENTRADA">Entrada / Recebimento</option>
                  <option value="SAIDA">Saída / Pagamento</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Descrição</label>
                <input
                  type="text"
                  required
                  value={formData.description || ''}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Ex: Recebimento de encomenda de brownie"
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Categoria</label>
                <select
                  required
                  value={formData.category || ''}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                >
                  <option value="">Selecione...</option>
                  {categoryOptions.map((c) => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Forma de Pagamento</label>
                <select
                  value={formData.paymentMethod || 'PIX'}
                  onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                >
                  <option value="PIX">PIX</option>
                  <option value="Cartão de Crédito">Cartão de Crédito</option>
                  <option value="Cartão de Débito">Cartão de Débito</option>
                  <option value="Dinheiro">Dinheiro</option>
                  <option value="Boleto Bancário">Boleto Bancário</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Valor ({currency})</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={formData.value || 0}
                  onChange={(e) => setFormData({ ...formData, value: Number(e.target.value) })}
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white font-mono"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider mb-2">Observações</label>
                <textarea
                  value={formData.observations || ''}
                  onChange={(e) => setFormData({ ...formData, observations: e.target.value })}
                  rows={2}
                  className="w-full text-xs p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-1.5 focus:ring-brand-brown focus:outline-none dark:text-white"
                />
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-6 border-t border-brand-beige/30 dark:border-neutral-800/50 mt-8">
            <button
              type="button"
              onClick={onCancel}
              className="py-2.5 px-5 bg-neutral-100 dark:bg-neutral-900 hover:bg-neutral-200 text-neutral-700 dark:text-neutral-300 rounded-xl text-xs font-semibold transition-all"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="py-2.5 px-6 bg-brand-brown hover:bg-brand-brown-hover text-white rounded-xl text-xs font-semibold shadow-lg shadow-brand-brown/15 transition-all active:scale-[0.98]"
            >
              Salvar Registro
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}
export default EntityForm;
