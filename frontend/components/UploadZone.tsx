'use client';

import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { uploadPDFs } from '@/lib/api';
import type { UploadResponse } from '@/types/ponto';

interface Props {
  onSuccess?: (result: UploadResponse) => void;
}

export default function UploadZone({ onSuccess }: Props) {
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<UploadResponse | null>(null);
  const [error, setError] = useState('');

  const onDrop = useCallback((accepted: File[]) => {
    setFiles((prev) => [...prev, ...accepted]);
    setResult(null);
    setError('');
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'] },
    multiple: true,
  });

  async function handleUpload() {
    if (files.length === 0) return;
    setUploading(true);
    setProgress(0);
    setError('');
    setResult(null);
    try {
      const res = await uploadPDFs(files, setProgress);
      setResult(res);
      setFiles([]);
      onSuccess?.(res);
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail ?? 'Erro ao enviar arquivos.';
      setError(msg);
    } finally {
      setUploading(false);
    }
  }

  function removeFile(idx: number) {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  }

  return (
    <div className="space-y-4">
      {/* Dropzone */}
      <div
        {...getRootProps()}
        className={`cursor-pointer rounded-2xl border-2 border-dashed p-12 text-center transition-colors ${
          isDragActive
            ? 'border-sky-500 bg-sky-900/20'
            : 'border-slate-700 hover:border-slate-500 hover:bg-slate-800/30'
        }`}
      >
        <input {...getInputProps()} />
        <svg className="mx-auto mb-4 h-12 w-12 text-slate-500" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 16.5V9.75m0 0 3 3m-3-3-3 3M6.75 19.5a4.5 4.5 0 01-1.41-8.775 5.25 5.25 0 0110.233-2.33 3 3 0 013.758 3.848A3.752 3.752 0 0118 19.5H6.75z" />
        </svg>
        {isDragActive ? (
          <p className="text-sky-400 font-medium">Solte os arquivos aqui…</p>
        ) : (
          <>
            <p className="text-slate-300 font-medium">Arraste os PDFs ou clique para selecionar</p>
            <p className="text-slate-500 text-sm mt-1">Múltiplos arquivos aceitos • Máx. 20 MB cada</p>
          </>
        )}
      </div>

      {/* Lista de arquivos selecionados */}
      {files.length > 0 && (
        <div className="rounded-xl border border-slate-800 divide-y divide-slate-800">
          {files.map((f, i) => (
            <div key={i} className="flex items-center justify-between px-4 py-3">
              <div className="flex items-center gap-3">
                <svg className="h-5 w-5 text-slate-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                </svg>
                <span className="text-sm text-slate-300">{f.name}</span>
                <span className="text-xs text-slate-500">{(f.size / 1024).toFixed(0)} KB</span>
              </div>
              <button
                onClick={() => removeFile(i)}
                className="text-slate-500 hover:text-red-400 transition-colors"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Progresso */}
      {uploading && (
        <div className="space-y-2">
          <div className="flex justify-between text-sm text-slate-400">
            <span>Processando via IA…</span>
            <span>{progress}%</span>
          </div>
          <div className="h-2 rounded-full bg-slate-800">
            <div
              className="h-2 rounded-full bg-sky-600 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-xs text-slate-500">A extração via Claude pode levar alguns segundos por arquivo.</p>
        </div>
      )}

      {/* Botão enviar */}
      {files.length > 0 && !uploading && (
        <button
          onClick={handleUpload}
          className="w-full bg-sky-600 hover:bg-sky-500 text-white font-semibold rounded-xl px-6 py-3 text-sm transition-colors"
        >
          Processar {files.length} arquivo{files.length > 1 ? 's' : ''}
        </button>
      )}

      {/* Resultado */}
      {result && (
        <div className={`rounded-xl border p-5 space-y-3 ${result.erros.length > 0 ? 'border-yellow-700 bg-yellow-900/20' : 'border-emerald-700 bg-emerald-900/20'}`}>
          <p className={`font-semibold ${result.erros.length > 0 ? 'text-yellow-300' : 'text-emerald-300'}`}>
            {result.message}
          </p>
          {result.colaboradores.length > 0 && (
            <div>
              <p className="text-xs text-slate-400 mb-1">Colaboradores processados:</p>
              <ul className="space-y-1">
                {result.colaboradores.map((c, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm text-slate-300">
                    <span className="text-emerald-400">✓</span> {c}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {result.erros.length > 0 && (
            <div>
              <p className="text-xs text-yellow-400 mb-1">Avisos:</p>
              <ul className="space-y-1">
                {result.erros.map((e, i) => (
                  <li key={i} className="text-sm text-yellow-300">• {e}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Erro geral */}
      {error && (
        <div className="rounded-xl border border-red-800 bg-red-900/20 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}
    </div>
  );
}
