export type TransactionType = 'ENTRADA' | 'SAIDA';

export interface Category {
  id: string;
  name: string;
  type: 'RECEITA' | 'DESPESA' | 'PRODUTO';
}

export interface Product {
  id: string;
  code: string;
  name: string;
  category: string; // references Category name or id
  salePrice: number;
  costPrice: number;
  margin: number; // percentage
  description: string;
  photo?: string;
  status: 'ATIVO' | 'INATIVO';
}

export interface InventoryItem {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  minQuantity: number;
  unit: string; // e.g., 'Unidade', 'Pacote', 'kg'
  supplierId?: string;
  supplierName?: string;
  lastPurchaseDate?: string;
  costPrice: number;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  whatsapp: string;
  instagram: string;
  email: string;
  createdAt: string;
  observations: string;
  purchaseHistory: {
    saleId: string;
    date: string;
    value: number;
  }[];
}

export interface Supplier {
  id: string;
  name: string;
  phone: string;
  email: string;
  contactPerson: string;
  productsSupplied: string; // text list or IDs
  cnpj: string;
  address: string;
  observations: string;
}

export interface SaleProduct {
  productId: string;
  name: string;
  quantity: number;
  price: number;
}

export interface Sale {
  id: string;
  customerId: string;
  customerName: string;
  products: SaleProduct[];
  discount: number;
  totalValue: number;
  paymentMethod: string;
  status: 'PAGO' | 'PENDENTE' | 'CANCELADO';
  date: string;
  observations?: string;
}

export interface Revenue {
  id: string;
  date: string;
  description: string;
  category: string;
  customerId?: string;
  customerName?: string;
  paymentMethod: string;
  value: number;
  observations?: string;
}

export interface Expense {
  id: string;
  date: string;
  description: string;
  category: string;
  supplierId?: string;
  supplierName?: string;
  paymentMethod: string;
  value: number;
  status: 'PAGO' | 'PENDENTE' | 'ATRASADO';
  observations?: string;
}

export interface CashFlow {
  id: string;
  date: string;
  type: TransactionType;
  category: string;
  description: string;
  value: number;
  paymentMethod: string;
  observations?: string;
  referenceId?: string; // ID of the Sale, Revenue, or Expense
}

export interface SystemConfig {
  companyName: string;
  currency: string; // e.g., 'BRL'
  theme: 'light' | 'dark';
  logoUrl?: string;
  loginEmail?: string;
  loginPassword?: string;
}

export interface AppState {
  categories: Category[];
  products: Product[];
  inventory: InventoryItem[];
  customers: Customer[];
  suppliers: Supplier[];
  sales: Sale[];
  revenues: Revenue[];
  expenses: Expense[];
  cashFlow: CashFlow[];
  config: SystemConfig;
}
