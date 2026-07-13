import * as XLSX from 'xlsx';

/**
 * Clean data keys to make them more human-readable for Excel export
 */
function cleanDataForExport(data: any[]): any[] {
  return data.map(item => {
    const cleaned: any = {};
    for (const key in item) {
      if (typeof item[key] === 'object' && item[key] !== null) {
        // Handle array of products or nested objects
        if (Array.isArray(item[key])) {
          cleaned[key] = item[key].map((sub: any) => `${sub.name || sub.productName || ''} (${sub.quantity || ''}x)`).join(', ');
        } else {
          cleaned[key] = JSON.stringify(item[key]);
        }
      } else {
        cleaned[key] = item[key];
      }
    }
    return cleaned;
  });
}

/**
 * Export data to CSV format
 */
export function exportToCSV(data: any[], filename: string) {
  if (data.length === 0) return;
  const cleaned = cleanDataForExport(data);
  const worksheet = XLSX.utils.json_to_sheet(cleaned);
  const csvOutput = XLSX.utils.sheet_to_csv(worksheet);
  const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csvOutput], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Export data to XLSX (Excel) format
 */
export function exportToXLSX(data: any[], filename: string) {
  if (data.length === 0) return;
  const cleaned = cleanDataForExport(data);
  const worksheet = XLSX.utils.json_to_sheet(cleaned);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Dados');
  
  // Write and download
  const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}.xlsx`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Parse uploaded Excel or CSV file to JSON array
 */
export function importFromExcelOrCSV(file: File): Promise<any[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        if (!data) {
          reject(new Error('Não foi possível ler o arquivo.'));
          return;
        }
        const workbook = XLSX.read(data, { type: 'binary' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);
        resolve(jsonData);
      } catch (error) {
        reject(error);
      }
    };
    reader.onerror = (error) => reject(error);
    reader.readAsBinaryString(file);
  });
}
