export interface ExtractedItem {
  item: string;
  produto: string;
  modelo: string;
  quantidade: number | string;
  unidade: string;
  precoUnitario: string;
  precoTotal: string;
  fornecedor: string;
  proposta: string;
}

export interface ProcessingStatus {
  loading: boolean;
  step: 'idle' | 'reading' | 'processing' | 'complete' | 'error';
  message?: string;
}