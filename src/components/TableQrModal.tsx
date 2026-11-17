'use client';

import { useState, useEffect, useMemo } from 'react';
import { Printer, Copy, Check, ExternalLink, Armchair } from 'lucide-react';
import type { DiningTable } from '../domain/types';
import { generateQrSvg } from '../lib/qrcode';
import { Button, Modal } from './ui';

interface TableQrModalProps {
  tables: DiningTable[];
  onClose: () => void;
  initialTableId?: string | null;
  onSelectTable?: (table: DiningTable) => void;
}

export function TableQrModal({
  tables,
  onClose,
  initialTableId = null,
  onSelectTable,
}: TableQrModalProps) {
  const [selectedTableId, setSelectedTableId] = useState<string | null>(initialTableId);
  const [baseUrl, setBaseUrl] = useState('');
  const [currentSvg, setCurrentSvg] = useState<string>('');
  const [allSvgs, setAllSvgs] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);
  const [printMode, setPrintMode] = useState<'single' | 'all'>('single');

  // Deteksi origin browser saat komponen dimuat
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setBaseUrl(window.location.origin);
    }
  }, []);

  const activeOrigin = baseUrl || 'https://pos.tecnofocus.web.id';
  const selectedTable = useMemo(
    () => tables.find((t) => t.id === selectedTableId) ?? null,
    [tables, selectedTableId]
  );

  // URL yang akan di-encode ke QR
  const currentUrl = useMemo(() => {
    if (!selectedTable) return `${activeOrigin}/order`;
    return `${activeOrigin}/order?table=${selectedTable.number}`;
  }, [activeOrigin, selectedTable]);

  // Generate SVG untuk QR yang sedang aktif
  useEffect(() => {
    let active = true;
    void generateQrSvg(currentUrl, { width: 220, margin: 1 }).then((svg) => {
      if (active) setCurrentSvg(svg);
    });
    return () => {
      active = false;
    };
  }, [currentUrl]);

  // Pre-generate SVG untuk semua meja untuk keperluan cetak batch
  useEffect(() => {
    let active = true;
    const generateAll = async () => {
      const record: Record<string, string> = {};
      for (const t of tables) {
        const u = `${activeOrigin}/order?table=${t.number}`;
        record[t.id] = await generateQrSvg(u, { width: 180, margin: 1 });
      }
      if (active) setAllSvgs(record);
    };
    void generateAll();
    return () => {
      active = false;
    };
  }, [activeOrigin, tables]);

  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(currentUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const handlePrint = (mode: 'single' | 'all') => {
    setPrintMode(mode);
    if (typeof window !== 'undefined') {
      document.body.classList.add('printing-table-cards');
      window.scrollTo(0, 0);
      setTimeout(() => {
        window.print();
        document.body.classList.remove('printing-table-cards');
      }, 200);
    }
  };

  return (
    <>
      <Modal title="QR Code Menu & Meja Customer" onClose={onClose}>
        <div className="no-print">
          {/* Pemilih Meja */}
          <div className="mb-4">
            <label className="block font-bold text-sm mb-2">Pilih Meja / Tampilan:</label>
            <div className="flex gap-2 pb-2" style={{ overflowX: 'auto', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="chip text-sm"
                aria-pressed={selectedTableId === null}
                onClick={() => setSelectedTableId(null)}
              >
                Menu Utama (Semua)
              </button>
              {tables.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className="chip text-sm"
                  aria-pressed={selectedTableId === t.id}
                  onClick={() => setSelectedTableId(t.id)}
                >
                  <Armchair size={15} aria-hidden="true" />
                  Meja {String(t.number).padStart(2, '0')}
                </button>
              ))}
            </div>
          </div>

          {/* Kartu Preview QR Code */}
          <div
            className="card flex flex-col items-center p-6 text-center my-3"
            style={{
              backgroundColor: '#fff',
              color: '#2b1810',
              border: '2px solid var(--border)',
              borderRadius: 20,
            }}
          >
            <p className="font-display font-bold text-xl m-0 tracking-wide" style={{ color: '#2b1810' }}>
              ☕ KOPI &amp; RASA
            </p>
            <span
              className="badge my-2"
              style={{
                backgroundColor: 'var(--primary)',
                color: 'var(--on-primary)',
                fontSize: 14,
                padding: '4px 14px',
              }}
            >
              {selectedTable ? `MEJA ${String(selectedTable.number).padStart(2, '0')}` : 'MENU UTAMA'}
            </span>

            {/* Render SVG QR Code */}
            <div
              className="my-3 flex justify-center"
              style={{ minHeight: 220 }}
              dangerouslySetInnerHTML={{ __html: currentSvg }}
            />

            <p className="text-sm font-semibold m-0" style={{ color: '#555', maxWidth: 300 }}>
              {selectedTable
                ? `Scan QR ini untuk langsung memesan di Meja ${String(selectedTable.number).padStart(2, '0')}`
                : 'Scan QR ini untuk melihat katalog menu dan memesan'}
            </p>

            <div className="mt-3 flex items-center gap-2 text-xs muted">
              <span className="font-mono" style={{ wordBreak: 'break-all' }}>{currentUrl}</span>
            </div>
          </div>

          {/* Action Buttons */}
          {onSelectTable && selectedTable && (
            <div className="mb-2">
              <Button
                block
                onClick={() => {
                  onSelectTable(selectedTable);
                  onClose();
                }}
              >
                <Armchair size={18} /> Pasang Meja {String(selectedTable.number).padStart(2, '0')} ke Pesanan
              </Button>
            </div>
          )}
          <div className="grid gap-2 mt-4" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <Button variant="outline" onClick={() => void copyUrl()}>
              {copied ? <Check size={18} style={{ color: 'var(--success)' }} /> : <Copy size={18} />}
              {copied ? 'Tersalin!' : 'Salin URL'}
            </Button>
            <a
              href={currentUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-outline"
              style={{ textDecoration: 'none' }}
            >
              <ExternalLink size={18} /> Buka Web ↗
            </a>
          </div>

          {/* Tombol Cetak */}
          <div className="mt-4 pt-3 border-t border-border flex flex-col gap-2">
            <p className="font-bold text-sm m-0">Cetak Stand Meja / Akrilik Meja:</p>
            <div className="grid gap-2" style={{ gridTemplateColumns: '1fr 1fr' }}>
              <Button onClick={() => handlePrint('single')}>
                <Printer size={18} /> Cetak Meja Ini
              </Button>
              <Button variant="outline" onClick={() => handlePrint('all')}>
                <Printer size={18} /> Cetak Semua (1–10)
              </Button>
            </div>
          </div>
        </div>
      </Modal>

      {/* Kontainer Cetak Fisik — Hanya Aktif Saat window.print() dengan kelas printing-table-cards */}
      <div className="print-only-cards" style={{ display: 'none' }}>
        {printMode === 'single' ? (
          <div className="print-table-card">
            <div>
              <h2 style={{ fontFamily: 'Georgia, serif', fontSize: 20, margin: '0 0 4px', fontWeight: 'bold' }}>
                KOPI &amp; RASA
              </h2>
              <div
                style={{
                  display: 'inline-block',
                  backgroundColor: '#b45309',
                  color: '#ffffff',
                  padding: '4px 16px',
                  borderRadius: 20,
                  fontWeight: 'bold',
                  fontSize: 16,
                  letterSpacing: '0.05em',
                }}
              >
                {selectedTable ? `MEJA ${String(selectedTable.number).padStart(2, '0')}` : 'MENU & PESANAN'}
              </div>
            </div>

            <div
              style={{ width: 170, height: 170, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              dangerouslySetInnerHTML={{ __html: currentSvg }}
            />

            <div>
              <p style={{ fontSize: 12, fontWeight: 600, margin: '0 0 4px', lineHeight: 1.4, color: '#333' }}>
                Pindai QR Code dengan kamera ponsel Anda untuk memesan langsung
              </p>
              <p style={{ fontSize: 10, margin: 0, color: '#777', fontFamily: 'monospace' }}>
                {activeOrigin.replace(/^https?:\/\//, '')}
              </p>
            </div>
          </div>
        ) : (
          tables.map((t) => (
            <div key={t.id} className="print-table-card">
              <div>
                <h2 style={{ fontFamily: 'Georgia, serif', fontSize: 20, margin: '0 0 4px', fontWeight: 'bold' }}>
                  KOPI &amp; RASA
                </h2>
                <div
                  style={{
                    display: 'inline-block',
                    backgroundColor: '#b45309',
                    color: '#ffffff',
                    padding: '4px 16px',
                    borderRadius: 20,
                    fontWeight: 'bold',
                    fontSize: 16,
                    letterSpacing: '0.05em',
                  }}
                >
                  MEJA {String(t.number).padStart(2, '0')}
                </div>
              </div>

              <div
                style={{ width: 170, height: 170, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                dangerouslySetInnerHTML={{ __html: allSvgs[t.id] || currentSvg }}
              />

              <div>
                <p style={{ fontSize: 12, fontWeight: 600, margin: '0 0 4px', lineHeight: 1.4, color: '#333' }}>
                  Pindai QR Code dengan kamera ponsel Anda untuk memesan langsung
                </p>
                <p style={{ fontSize: 10, margin: 0, color: '#777', fontFamily: 'monospace' }}>
                  {activeOrigin.replace(/^https?:\/\//, '')}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </>
  );
}
