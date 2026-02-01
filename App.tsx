import React, { useState, useRef, useEffect } from 'react';
import * as XLSX from 'xlsx';
import { 
  FileText, 
  Settings, 
  UploadCloud, 
  Loader2, 
  AlertCircle, 
  Download, 
  Copy, 
  CheckCircle2, 
  Trash2,
  Table as TableIcon 
} from 'lucide-react';
import { extractDataFromPdf } from './geminiService';
import { ExtractedItem, ProcessingStatus } from './types';

export default function App() {
  // --- State ---
  const [apiKey, setApiKey] = useState<string>('');
  const [showConfig, setShowConfig] = useState<boolean>(false);
  const [status, setStatus] = useState<ProcessingStatus>({ loading: false, step: 'idle' });
  const [items, setItems] = useState<ExtractedItem[]>([]);
  const [totalValue, setTotalValue] = useState<number>(0);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- Effects ---
  useEffect(() => {
    // Load API Key from local storage on mount
    const savedKey = localStorage.getItem('gemini_api_key');
    if (savedKey) {
      setApiKey(savedKey);
    } else {
      setShowConfig(true);
    }
  }, []);

  useEffect(() => {
    // Calculate total whenever items change
    const total = items.reduce((acc, item) => {
      // Clean string currency to number (e.g. "R$ 1.000,00" -> 1000.00)
      const cleanVal = String(item.precoTotal || "0")
        .replace(/[^\d.,-]/g, '')
        .replace(/\./g, '')
        .replace(',', '.');
      const val = parseFloat(cleanVal);
      return acc + (isNaN(val) ? 0 : val);
    }, 0);
    setTotalValue(total);
  }, [items]);

  // --- Handlers ---

  const handleSaveKey = () => {
    if (apiKey.trim()) {
      localStorage.setItem('gemini_api_key', apiKey.trim());
      setShowConfig(false);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!apiKey) {
      setStatus({ loading: false, step: 'error', message: 'Por favor, configure sua Chave API primeiro.' });
      setShowConfig(true);
      return;
    }

    setStatus({ loading: true, step: 'reading', message: 'Lendo arquivo PDF...' });

    try {
      const base64 = await readFileAsBase64(file);
      
      setStatus({ loading: true, step: 'processing', message: 'Enviando para o Gemini (Isso pode levar alguns segundos)...' });
      
      const extractedItems = await extractDataFromPdf(apiKey, base64);
      
      if (extractedItems.length === 0) {
        throw new Error("Nenhum item foi encontrado no PDF.");
      }

      setItems(extractedItems);
      setStatus({ loading: false, step: 'complete' });

    } catch (error: any) {
      setStatus({ 
        loading: false, 
        step: 'error', 
        message: error.message || 'Ocorreu um erro desconhecido.' 
      });
    } finally {
      // Reset input so same file can be selected again if needed
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const readFileAsBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        // Remove data URL prefix to get raw base64
        const base64 = result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = (err) => reject(err);
      reader.readAsDataURL(file);
    });
  };

  const handleReset = () => {
    setItems([]);
    setStatus({ loading: false, step: 'idle' });
  };

  const handleDownloadExcel = () => {
    if (items.length === 0) return;

    // 1. Preparar os dados para o formato Excel
    const excelData = items.map(item => ({
      'Item': item.item,
      'Produto': item.produto,
      'Modelo': item.modelo,
      // Tentar converter quantidade para número para o Excel somar corretamente
      'Quantidade': typeof item.quantidade === 'number' 
        ? item.quantidade 
        : parseFloat(String(item.quantidade).replace(',', '.')) || 0,
      'Unidade': item.unidade,
      'Preço Unit.': item.precoUnitario,
      'Preço Total': item.precoTotal,
      'Fornecedor': item.fornecedor,
      'Proposta': item.proposta
    }));

    // 2. Criar a Planilha (Worksheet)
    const worksheet = XLSX.utils.json_to_sheet(excelData);

    // Ajustar larguras das colunas automaticamente
    const wscols = [
      { wch: 6 },  // Item
      { wch: 40 }, // Produto
      { wch: 15 }, // Modelo
      { wch: 10 }, // Qtd
      { wch: 8 },  // Unid
      { wch: 15 }, // Preço Unit
      { wch: 15 }, // Preço Total
      { wch: 20 }, // Fornecedor
      { wch: 15 }, // Proposta
    ];
    worksheet['!cols'] = wscols;

    // 3. Criar o Arquivo (Workbook)
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Orçamento Extraído");

    // 4. Baixar o arquivo com extensão .xlsm
    XLSX.writeFile(workbook, `orcamento_export_${new Date().toISOString().slice(0,10)}.xlsm`);
  };

  const handleCopyToClipboard = () => {
    if (items.length === 0) return;

    const headers = ['Item', 'Produto', 'Modelo', 'Quantidade', 'Unidade', 'Preço Unit.', 'Preço Total', 'Fornecedor', 'Proposta'];
    const tsvContent = [
      headers.join('\t'),
      ...items.map(item => [
        item.item, item.produto, item.modelo, item.quantidade, item.unidade, item.precoUnitario, item.precoTotal, item.fornecedor, item.proposta
      ].join('\t'))
    ].join('\n');

    navigator.clipboard.writeText(tsvContent).then(() => {
      alert('Dados copiados para a área de transferência! Pode colar direto no Excel/Planilhas.');
    });
  };

  // --- Render ---

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans p-4 md:p-8 flex justify-center">
      <div className="w-full max-w-2xl">
        
        {/* Header */}
        <header className="flex items-center justify-between mb-8 animate-fade-in">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-600 p-2.5 rounded-xl shadow-lg shadow-indigo-200">
              <FileText className="text-white w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Organizador IA</h1>
              <p className="text-xs font-medium text-slate-500">Powered by Gemini 2.5 Flash</p>
            </div>
          </div>
          <button 
            onClick={() => setShowConfig(!showConfig)}
            className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-full transition-all"
            title="Configurações da API"
          >
            <Settings className="w-5 h-5" />
          </button>
        </header>

        {/* Config Panel */}
        {showConfig && (
          <div className="mb-6 bg-white p-5 rounded-2xl shadow-sm border border-slate-200 border-l-4 border-l-indigo-600 animate-fade-in">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-2">
              Chave da API (Gemini)
            </label>
            <div className="flex gap-2">
              <input 
                type="password" 
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="Cole sua chave AIza..."
                className="flex-1 p-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
              />
              <button 
                onClick={handleSaveKey}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
              >
                Salvar
              </button>
            </div>
            <p className="text-[11px] text-slate-400 mt-2">
              Sua chave é armazenada localmente no seu navegador. 
              <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="text-indigo-500 hover:underline ml-1">
                Gerar chave gratuita.
              </a>
            </p>
          </div>
        )}

        {/* Upload Area */}
        {items.length === 0 && (
          <div className="mb-8 animate-fade-in">
            <input 
              type="file" 
              accept=".pdf" 
              ref={fileInputRef}
              onChange={handleFileSelect}
              className="hidden" 
              id="file-upload"
              disabled={status.loading}
            />
            <label 
              htmlFor="file-upload" 
              className={`
                group flex flex-col items-center justify-center w-full h-56 
                border-2 border-dashed rounded-2xl cursor-pointer transition-all
                ${status.loading 
                  ? 'border-indigo-200 bg-indigo-50/30 cursor-wait' 
                  : 'border-slate-300 bg-white hover:bg-slate-50 hover:border-indigo-400 shadow-sm hover:shadow-md'
                }
              `}
            >
              {status.loading ? (
                <div className="flex flex-col items-center p-6 text-center">
                  <Loader2 className="w-10 h-10 text-indigo-600 animate-spin mb-4" />
                  <p className="text-sm font-semibold text-indigo-900">{status.message}</p>
                  <p className="text-xs text-indigo-400 mt-1">Processando PDF com IA...</p>
                </div>
              ) : (
                <div className="flex flex-col items-center p-6 text-center">
                  <div className="bg-indigo-50 p-4 rounded-full mb-4 group-hover:scale-110 transition-transform duration-300">
                    <UploadCloud className="w-8 h-8 text-indigo-600" />
                  </div>
                  <p className="text-base font-bold text-slate-700">Clique para selecionar PDF</p>
                  <p className="text-sm text-slate-400 mt-1">Orçamentos, Faturas ou Cotações</p>
                </div>
              )}
            </label>
          </div>
        )}

        {/* Error Message */}
        {status.step === 'error' && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3 animate-fade-in text-sm text-red-700">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <p>{status.message}</p>
          </div>
        )}

        {/* Results Area */}
        {items.length > 0 && (
          <div className="animate-fade-in">
            {/* Summary Card */}
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 mb-6">
              <div className="flex justify-between items-center pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  <span className="text-sm font-semibold text-slate-700">Extração Concluída</span>
                </div>
                <span className="bg-slate-100 text-slate-600 px-3 py-1 rounded-full text-xs font-bold">
                  {items.length} Itens
                </span>
              </div>
              <div className="flex justify-between items-center pt-4">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Estimado</span>
                <span className="text-2xl font-bold text-emerald-600">
                  {totalValue.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-6">
              <button 
                onClick={handleDownloadExcel}
                className="flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white py-3 px-4 rounded-xl font-semibold transition-all shadow-md hover:shadow-lg active:scale-95"
              >
                <Download className="w-4 h-4" />
                Baixar Excel (.xlsm)
              </button>
              
              <button 
                onClick={handleCopyToClipboard}
                className="flex items-center justify-center gap-2 bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 py-3 px-4 rounded-xl font-semibold transition-all hover:border-indigo-300 active:scale-95"
              >
                <Copy className="w-4 h-4" />
                Copiar para Colar
              </button>
            </div>

            {/* Data Preview Table */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm mb-6">
              <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex items-center gap-2">
                <TableIcon className="w-4 h-4 text-slate-400" />
                <h3 className="text-xs font-bold text-slate-500 uppercase">Pré-visualização</h3>
              </div>
              <div className="overflow-x-auto max-h-64 scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 sticky top-0">
                    <tr>
                      <th className="px-4 py-3 font-semibold text-slate-600">Item</th>
                      <th className="px-4 py-3 font-semibold text-slate-600">Produto</th>
                      <th className="px-4 py-3 font-semibold text-slate-600">Qtd</th>
                      <th className="px-4 py-3 font-semibold text-slate-600 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-3 text-slate-500 font-mono">{item.item || '-'}</td>
                        <td className="px-4 py-3 text-slate-700 font-medium truncate max-w-[150px]" title={item.produto}>
                          {item.produto}
                        </td>
                        <td className="px-4 py-3 text-slate-500">{item.quantidade} {item.unidade}</td>
                        <td className="px-4 py-3 text-slate-700 font-medium text-right">{item.precoTotal}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Reset Button */}
            <button 
              onClick={handleReset}
              className="w-full flex items-center justify-center gap-2 text-slate-400 hover:text-red-500 hover:bg-red-50 py-3 rounded-xl transition-colors text-sm font-medium"
            >
              <Trash2 className="w-4 h-4" />
              Descartar e novo arquivo
            </button>
          </div>
        )}
      </div>
    </div>
  );
}