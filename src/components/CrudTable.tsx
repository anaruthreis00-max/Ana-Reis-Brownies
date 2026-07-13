import React, { useState, useMemo } from 'react';
import { 
  Search, 
  ChevronDown, 
  ChevronUp, 
  ChevronsUpDown, 
  Plus, 
  Trash2, 
  Copy, 
  Edit, 
  Download, 
  Upload, 
  ChevronLeft, 
  ChevronRight,
  Filter,
  RefreshCw,
  X,
  FileSpreadsheet
} from 'lucide-react';
import { exportToCSV, exportToXLSX, importFromExcelOrCSV } from '../utils/excel';

export interface Column<T> {
  key: keyof T | string;
  label: string;
  render?: (item: T) => React.ReactNode;
  sortable?: boolean;
}

interface CrudTableProps<T> {
  title: string;
  subtitle: string;
  columns: Column<T>[];
  data: T[];
  onAddClick?: () => void;
  onEditClick?: (item: T) => void;
  onDelete?: (item: T) => void;
  onDeleteBatch?: (items: T[]) => void;
  onDuplicate?: (item: T) => void;
  onImport?: (importedData: any[]) => void;
  entityName: string; // for filenames and translation messages (e.g., 'Produtos')
  
  // Custom quick filters mapping
  searchPlaceholder?: string;
  filterFields?: {
    key: string;
    label: string;
    type: 'select' | 'date' | 'number' | 'text';
    options?: { value: string; label: string }[];
  }[];
}

export function CrudTable<T extends { id: string; [key: string]: any }>({
  title,
  subtitle,
  columns,
  data,
  onAddClick,
  onEditClick,
  onDelete,
  onDeleteBatch,
  onDuplicate,
  onImport,
  entityName,
  searchPlaceholder = 'Pesquisar...',
  filterFields = []
}: CrudTableProps<T>) {
  
  // State variables
  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showFilters, setShowFilters] = useState(false);
  const [filterValues, setFilterValues] = useState<Record<string, string>>({});
  const [showImportModal, setShowImportModal] = useState(false);
  const [importingFile, setImportingFile] = useState<File | null>(null);
  const [importStatus, setImportStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [importError, setImportError] = useState('');

  // 1. Reset selection helper
  const resetSelection = () => setSelectedIds(new Set());

  // 2. Clear filters
  const clearFilters = () => {
    setFilterValues({});
    setSearchTerm('');
  };

  // 3. Filter and search the data
  const processedData = useMemo(() => {
    let result = [...data];

    // Global Search
    if (searchTerm) {
      const lowerSearch = searchTerm.toLowerCase();
      result = result.filter(item => {
        return Object.values(item).some(val => {
          if (val === null || val === undefined) return false;
          if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
            return String(val).toLowerCase().includes(lowerSearch);
          }
          if (Array.isArray(val)) {
            return val.some(subVal => {
              if (subVal?.name) return String(subVal.name).toLowerCase().includes(lowerSearch);
              return String(subVal).toLowerCase().includes(lowerSearch);
            });
          }
          return false;
        });
      });
    }

    // Advanced Attribute Filters
    Object.entries(filterValues).forEach(([key, value]) => {
      if (!value) return;
      
      // Min-Max limits for values
      if (key.endsWith('_min')) {
        const field = key.replace('_min', '');
        result = result.filter(item => Number(item[field]) >= Number(value));
      } else if (key.endsWith('_max')) {
        const field = key.replace('_max', '');
        result = result.filter(item => Number(item[field]) <= Number(value));
      } else {
        result = result.filter(item => {
          const itemVal = item[key];
          if (itemVal === undefined || itemVal === null) return false;
          return String(itemVal).toLowerCase() === String(value).toLowerCase();
        });
      }
    });

    // Sorting
    if (sortConfig) {
      const { key, direction } = sortConfig;
      result.sort((a, b) => {
        let aVal = a[key];
        let bVal = b[key];

        if (typeof aVal === 'string') {
          return direction === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
        }
        if (typeof aVal === 'number') {
          return direction === 'asc' ? aVal - bVal : bVal - aVal;
        }
        return 0;
      });
    }

    return result;
  }, [data, searchTerm, filterValues, sortConfig]);

  // 4. Pagination math
  const totalItems = processedData.length;
  const totalPages = Math.ceil(totalItems / pageSize);
  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return processedData.slice(startIndex, startIndex + pageSize);
  }, [processedData, currentPage, pageSize]);

  // Update current page if it exceeds maximum pages due to filtering
  React.useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  // 5. Select row handlers
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      const ids = paginatedData.map(item => item.id);
      setSelectedIds(new Set([...selectedIds, ...ids]));
    } else {
      const idsToRemove = paginatedData.map(item => item.id);
      const newSelected = new Set(selectedIds);
      idsToRemove.forEach(id => newSelected.delete(id));
      setSelectedIds(newSelected);
    }
  };

  const handleSelectRow = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const isAllSelected = paginatedData.length > 0 && paginatedData.every(item => selectedIds.has(item.id));

  // 6. Sort handler
  const handleSort = (key: string) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  // 7. Bulk Action Trigger
  const handleBulkDelete = () => {
    if (onDeleteBatch) {
      const selectedItems = data.filter(item => selectedIds.has(item.id));
      if (window.confirm(`Tem certeza de que deseja excluir ${selectedItems.length} registros selecionados de ${entityName}?`)) {
        onDeleteBatch(selectedItems);
        setSelectedIds(new Set());
      }
    }
  };

  // 8. Single Actions
  const handleDuplicateClick = (item: T) => {
    if (onDuplicate) {
      onDuplicate(item);
    }
  };

  // 9. Export helpers
  const getSelectedData = () => {
    if (selectedIds.size === 0) return processedData;
    return data.filter(item => selectedIds.has(item.id));
  };

  const handleExportCSV = (scope: 'selected' | 'filtered' | 'all') => {
    let exportData = [];
    if (scope === 'selected') {
      exportData = data.filter(item => selectedIds.has(item.id));
    } else if (scope === 'filtered') {
      exportData = processedData;
    } else {
      exportData = data;
    }
    exportToCSV(exportData, `${entityName.toLowerCase()}_export_${Date.now()}`);
  };

  const handleExportExcel = (scope: 'selected' | 'filtered' | 'all') => {
    let exportData = [];
    if (scope === 'selected') {
      exportData = data.filter(item => selectedIds.has(item.id));
    } else if (scope === 'filtered') {
      exportData = processedData;
    } else {
      exportData = data;
    }
    exportToXLSX(exportData, `${entityName.toLowerCase()}_export_${Date.now()}`);
  };

  // 10. File upload / excel import parsing
  const handleImportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setImportingFile(e.target.files[0]);
    }
  };

  const triggerImportSubmit = async () => {
    if (!importingFile || !onImport) return;
    setImportStatus('loading');
    setImportError('');
    try {
      const parsedData = await importFromExcelOrCSV(importingFile);
      if (parsedData.length === 0) {
        throw new Error('O arquivo importado está vazio.');
      }
      onImport(parsedData);
      setImportStatus('success');
      setTimeout(() => {
        setShowImportModal(false);
        setImportingFile(null);
        setImportStatus('idle');
      }, 1500);
    } catch (err: any) {
      setImportStatus('error');
      setImportError(err?.message || 'Falha ao importar planilha.');
    }
  };

  return (
    <div className="bg-white dark:bg-brand-dark-card border border-brand-beige dark:border-neutral-800 rounded-3xl overflow-hidden shadow-sm transition-all animate-fade-in">
      
      {/* Table Header Section */}
      <div className="p-6 border-b border-brand-beige/50 dark:border-neutral-800/50 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-neutral-800 dark:text-brand-beige text-lg tracking-tight">
            {title}
          </h2>
          <p className="text-xs text-neutral-400 dark:text-neutral-500 font-light mt-0.5">
            {subtitle} ({totalItems} registros)
          </p>
        </div>
        
        {/* Actions bar (Add, Import, Export) */}
        <div className="flex flex-wrap items-center gap-2">
          {onAddClick && (
            <button
              onClick={onAddClick}
              className="py-2 px-4 bg-brand-brown hover:bg-brand-brown-hover text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-brand-brown/10 transition-all active:scale-[0.98]"
            >
              <Plus className="w-4 h-4" /> Novo Registro
            </button>
          )}

          {onImport && (
            <button
              onClick={() => setShowImportModal(true)}
              className="py-2 px-3.5 bg-brand-beige/70 hover:bg-brand-beige text-brand-brown dark:bg-neutral-800 dark:hover:bg-neutral-750 dark:text-neutral-200 border border-brand-brown/10 dark:border-transparent rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all"
            >
              <Upload className="w-4 h-4" /> Importar Planilha
            </button>
          )}

          {/* Export dropdown */}
          <div className="relative group">
            <button className="py-2 px-3.5 bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-750 text-neutral-700 dark:text-neutral-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all">
              <Download className="w-4 h-4" /> Exportar <ChevronDown className="w-3.5 h-3.5" />
            </button>
            <div className="absolute right-0 top-full mt-1.5 w-48 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-xl z-20 hidden group-hover:block hover:block">
              <div className="p-1.5 space-y-1">
                <div className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider px-2.5 py-1">CSV (Texto Separado)</div>
                <button onClick={() => handleExportCSV('filtered')} className="w-full text-left text-xs px-2.5 py-2 hover:bg-brand-beige/50 dark:hover:bg-neutral-800 rounded-lg text-neutral-700 dark:text-neutral-200 flex items-center gap-1.5">
                  Filtrados ({processedData.length})
                </button>
                {selectedIds.size > 0 && (
                  <button onClick={() => handleExportCSV('selected')} className="w-full text-left text-xs px-2.5 py-2 hover:bg-brand-beige/50 dark:hover:bg-neutral-800 rounded-lg text-neutral-700 dark:text-neutral-200 flex items-center gap-1.5">
                    Selecionados ({selectedIds.size})
                  </button>
                )}
                <button onClick={() => handleExportCSV('all')} className="w-full text-left text-xs px-2.5 py-2 hover:bg-brand-beige/50 dark:hover:bg-neutral-800 rounded-lg text-neutral-700 dark:text-neutral-200 flex items-center gap-1.5">
                  Todos ({data.length})
                </button>
                <div className="h-[1px] bg-neutral-150 dark:bg-neutral-800 my-1"></div>
                <div className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider px-2.5 py-1">Excel (.xlsx)</div>
                <button onClick={() => handleExportExcel('filtered')} className="w-full text-left text-xs px-2.5 py-2 hover:bg-brand-beige/50 dark:hover:bg-neutral-800 rounded-lg text-neutral-700 dark:text-neutral-200 flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
                  <FileSpreadsheet className="w-3.5 h-3.5" /> Filtrados
                </button>
                <button onClick={() => handleExportExcel('all')} className="w-full text-left text-xs px-2.5 py-2 hover:bg-brand-beige/50 dark:hover:bg-neutral-800 rounded-lg text-neutral-700 dark:text-neutral-200 flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
                  <FileSpreadsheet className="w-3.5 h-3.5" /> Todos
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Control Bar (Search & Filter toggles) */}
      <div className="px-6 py-4 bg-neutral-50 dark:bg-brand-dark-card/50 border-b border-brand-beige/30 dark:border-neutral-800/30 flex flex-col md:flex-row gap-3 items-center">
        <div className="relative w-full md:flex-1">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-neutral-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="block w-full pl-10 pr-4 py-2.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl text-xs placeholder-neutral-400 focus:outline-none focus:ring-1.5 focus:ring-brand-brown dark:text-white transition-all shadow-inner"
            placeholder={searchPlaceholder}
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          {filterFields.length > 0 && (
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`py-2.5 px-4 rounded-2xl text-xs font-semibold flex items-center gap-1.5 border transition-all w-full justify-center md:w-auto ${
                showFilters 
                  ? 'bg-brand-beige text-brand-brown border-brand-brown/20 dark:bg-neutral-800 dark:text-brand-beige' 
                  : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50'
              }`}
            >
              <Filter className="w-4 h-4" /> Filtros {Object.keys(filterValues).filter(k => filterValues[k]).length > 0 && `(${Object.keys(filterValues).filter(k => filterValues[k]).length})`}
            </button>
          )}

          {/* Bulk actions menu */}
          {selectedIds.size > 0 && onDeleteBatch && (
            <button
              onClick={handleBulkDelete}
              className="py-2.5 px-4 bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-950/30 dark:hover:bg-rose-900/30 dark:text-rose-400 rounded-2xl text-xs font-semibold flex items-center justify-center gap-1.5 border border-rose-200 dark:border-rose-900/40 transition-all w-full md:w-auto animate-pulse"
            >
              <Trash2 className="w-4 h-4" /> Excluir em lote ({selectedIds.size})
            </button>
          )}

          {(searchTerm || Object.keys(filterValues).filter(k => filterValues[k]).length > 0) && (
            <button
              onClick={clearFilters}
              className="p-2.5 text-neutral-400 hover:text-neutral-600 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-2xl transition-all"
              title="Limpar filtros"
            >
              <X className="w-4.5 h-4.5" />
            </button>
          )}
        </div>
      </div>

      {/* Advanced Filter Drawer (if active) */}
      {showFilters && filterFields.length > 0 && (
        <div className="p-6 bg-brand-beige-light/30 dark:bg-neutral-900/30 border-b border-brand-beige/30 dark:border-neutral-800/30 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 animate-fade-in">
          {filterFields.map((field) => (
            <div key={field.key} className="space-y-1.5">
              <label className="block text-[10px] uppercase font-bold text-neutral-500 tracking-wider">
                {field.label}
              </label>
              
              {field.type === 'select' && (
                <select
                  value={filterValues[field.key] || ''}
                  onChange={(e) => setFilterValues({ ...filterValues, [field.key]: e.target.value })}
                  className="w-full text-xs p-2.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-brown dark:text-white"
                >
                  <option value="">Todos</option>
                  {field.options?.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              )}

              {field.type === 'date' && (
                <input
                  type="date"
                  value={filterValues[field.key] || ''}
                  onChange={(e) => setFilterValues({ ...filterValues, [field.key]: e.target.value })}
                  className="w-full text-xs p-2.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-brown dark:text-white"
                />
              )}

              {field.type === 'number' && (
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    placeholder="Mín"
                    value={filterValues[`${field.key}_min`] || ''}
                    onChange={(e) => setFilterValues({ ...filterValues, [`${field.key}_min`]: e.target.value })}
                    className="w-full text-xs p-2 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-brown dark:text-white"
                  />
                  <input
                    type="number"
                    placeholder="Máx"
                    value={filterValues[`${`${field.key}_max`}`] || ''}
                    onChange={(e) => setFilterValues({ ...filterValues, [`${`${field.key}_max`}`]: e.target.value })}
                    className="w-full text-xs p-2 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-brown dark:text-white"
                  />
                </div>
              )}

              {field.type === 'text' && (
                <input
                  type="text"
                  placeholder="Pesquisar..."
                  value={filterValues[field.key] || ''}
                  onChange={(e) => setFilterValues({ ...filterValues, [field.key]: e.target.value })}
                  className="w-full text-xs p-2.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-brown dark:text-white"
                />
              )}
            </div>
          ))}
        </div>
      )}

      {/* Main Table Structure */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[700px] text-left border-collapse">
          <thead>
            <tr className="bg-neutral-50 dark:bg-neutral-900/60 text-[10px] uppercase font-bold text-neutral-400 dark:text-neutral-500 tracking-wider border-b border-brand-beige/30 dark:border-neutral-800/30">
              <th className="py-4 px-6 w-12 text-center select-none">
                <input
                  type="checkbox"
                  checked={isAllSelected}
                  onChange={handleSelectAll}
                  className="rounded border-neutral-300 text-brand-brown focus:ring-brand-brown w-4 h-4"
                />
              </th>
              {columns.map((col) => (
                <th
                  key={col.key.toString()}
                  onClick={() => col.sortable !== false && handleSort(col.key.toString())}
                  className={`py-4 px-4 font-bold select-none ${col.sortable !== false ? 'cursor-pointer hover:text-brand-brown dark:hover:text-brand-beige' : ''}`}
                >
                  <div className="flex items-center gap-1">
                    {col.label}
                    {col.sortable !== false && (
                      sortConfig?.key === col.key.toString() ? (
                        sortConfig.direction === 'asc' ? <ChevronUp className="w-3.5 h-3.5 text-brand-brown" /> : <ChevronDown className="w-3.5 h-3.5 text-brand-brown" />
                      ) : (
                        <ChevronsUpDown className="w-3.5 h-3.5 text-neutral-300 hover:text-neutral-400 shrink-0" />
                      )
                    )}
                  </div>
                </th>
              ))}
              <th className="py-4 px-6 w-28 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-beige/20 dark:divide-neutral-800/40 text-xs font-medium text-neutral-700 dark:text-neutral-300">
            {paginatedData.length === 0 ? (
              <tr>
                <td colSpan={columns.length + 2} className="py-12 px-6 text-center text-neutral-400 dark:text-neutral-500 font-light">
                  Nenhum registro encontrado nesta exibição.
                </td>
              </tr>
            ) : (
              paginatedData.map((item) => (
                <tr
                  key={item.id}
                  className={`hover:bg-brand-beige/10 dark:hover:bg-neutral-800/10 transition-colors ${selectedIds.has(item.id) ? 'bg-brand-beige/20 dark:bg-neutral-800/20' : ''}`}
                >
                  <td className="py-3 px-6 text-center">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(item.id)}
                      onChange={() => handleSelectRow(item.id)}
                      className="rounded border-neutral-300 text-brand-brown focus:ring-brand-brown w-4 h-4"
                    />
                  </td>
                  {columns.map((col) => (
                    <td key={col.key.toString()} className="py-3 px-4 truncate max-w-[200px]">
                      {col.render ? col.render(item) : item[col.key.toString()]}
                    </td>
                  ))}
                  <td className="py-3 px-6 text-right">
                    <div className="flex items-center justify-end gap-1">
                      {onDuplicate && (
                        <button
                          onClick={() => handleDuplicateClick(item)}
                          className="p-1.5 text-neutral-400 hover:text-brand-brown dark:hover:text-brand-beige rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                          title="Duplicar"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                      )}
                      {onEditClick && (
                        <button
                          onClick={() => onEditClick(item)}
                          className="p-1.5 text-neutral-400 hover:text-brand-brown dark:hover:text-brand-beige rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                          title="Editar"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                      )}
                      {onDelete && (
                        <button
                          onClick={() => {
                            if (window.confirm('Tem certeza de que deseja excluir este registro de forma permanente?')) {
                              onDelete(item);
                            }
                          }}
                          className="p-1.5 text-neutral-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors"
                          title="Excluir"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Row */}
      {totalPages > 1 && (
        <div className="p-4 bg-neutral-50 dark:bg-brand-dark-card/30 border-t border-brand-beige/30 dark:border-neutral-800/30 flex items-center justify-between">
          <div className="text-xs text-neutral-400 dark:text-neutral-500 font-light">
            Exibindo {Math.min(totalItems, (currentPage - 1) * pageSize + 1)} - {Math.min(totalItems, currentPage * pageSize)} de {totalItems} registros
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-500 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-neutral-50"
            >
              <ChevronLeft className="w-4.5 h-4.5" />
            </button>
            <div className="text-xs font-semibold px-3 py-1.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg">
              {currentPage} / {totalPages}
            </div>
            <button
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-500 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-neutral-50"
            >
              <ChevronRight className="w-4.5 h-4.5" />
            </button>
          </div>
        </div>
      )}

      {/* Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-brand-dark-card border border-brand-beige dark:border-neutral-800 rounded-3xl w-full max-w-md p-6 overflow-hidden relative shadow-2xl">
            <button
              onClick={() => {
                setShowImportModal(false);
                setImportingFile(null);
                setImportStatus('idle');
              }}
              className="absolute top-4 right-4 text-neutral-400 hover:text-neutral-600 rounded-full p-1"
            >
              <X className="w-5 h-5" />
            </button>
            
            <h3 className="font-display font-bold text-neutral-800 dark:text-brand-beige text-base mb-2">
              Importar {title}
            </h3>
            <p className="text-xs text-neutral-400 dark:text-neutral-500 font-light mb-6">
              Faça upload de uma planilha Excel (.xlsx) ou arquivo CSV. O sistema irá mapear automaticamente as colunas da tabela.
            </p>

            <div className="space-y-4">
              <div className="border-2 border-dashed border-neutral-200 dark:border-neutral-800 hover:border-brand-brown dark:hover:border-brand-beige rounded-2xl p-8 flex flex-col items-center justify-center text-center cursor-pointer relative transition-all">
                <input
                  type="file"
                  accept=".csv,.xlsx"
                  onChange={handleImportFileChange}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
                <Upload className="w-10 h-10 text-brand-brown mb-3" />
                <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                  {importingFile ? importingFile.name : 'Selecionar arquivo...'}
                </span>
                <span className="text-[10px] text-neutral-400 dark:text-neutral-500 mt-1 font-light">
                  Limites: CSV ou Excel (.xlsx) de até 10MB
                </span>
              </div>

              {importStatus === 'error' && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/30 text-xs font-medium text-rose-700 dark:text-rose-300 rounded-xl">
                  {importError}
                </div>
              )}

              {importStatus === 'success' && (
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/30 text-xs font-medium text-emerald-700 dark:text-emerald-300 rounded-xl">
                  Planilha importada e integrada com sucesso!
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowImportModal(false);
                    setImportingFile(null);
                    setImportStatus('idle');
                  }}
                  className="py-2.5 px-4 bg-neutral-100 dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 rounded-xl text-xs font-semibold hover:bg-neutral-200"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={!importingFile || importStatus === 'loading' || importStatus === 'success'}
                  onClick={triggerImportSubmit}
                  className="py-2.5 px-4 bg-brand-brown hover:bg-brand-brown-hover text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {importStatus === 'loading' ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Processando...
                    </>
                  ) : (
                    'Confirmar Importação'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
export default CrudTable;
