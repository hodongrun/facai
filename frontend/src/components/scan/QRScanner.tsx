'use client';

import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';

interface QRScannerProps {
  onScan: (result: string) => void;
  onError?: (error: string) => void;
}

export default function QRScanner({ onScan, onError }: QRScannerProps) {
  const [isScanning, setIsScanning] = useState(false);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const startScanner = async () => {
      if (!containerRef.current) return;

      try {
        scannerRef.current = new Html5Qrcode('qr-reader');

        await scannerRef.current.start(
          { facingMode: 'environment' },
          {
            fps: 10,
            qrbox: { width: 250, height: 250 },
          },
          (decodedText) => {
            // Extract room code from URL or use directly
            const match = decodedText.match(/code=([A-Za-z0-9]+)/);
            const code = match ? match[1] : decodedText;
            onScan(code);
          },
          () => {
            // Ignore scan errors (no QR code found)
          }
        );

        setIsScanning(true);
      } catch (err) {
        console.error('Failed to start scanner:', err);
        onError?.('无法启动摄像头，请检查权限设置');
      }
    };

    startScanner();

    return () => {
      if (scannerRef.current && isScanning) {
        scannerRef.current.stop().catch(console.error);
      }
    };
  }, []);

  return (
    <div className="relative w-full max-w-sm mx-auto">
      <div
        id="qr-reader"
        ref={containerRef}
        className="w-full aspect-square rounded-2xl overflow-hidden bg-gray-900"
      />
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-64 h-64 border-2 border-white/50 rounded-lg" />
        </div>
      </div>
    </div>
  );
}
