import {useEffect, type ReactNode} from 'react';

interface DialogProps {
  terbuka: boolean;
  judul: string;
  onTutup: () => void;
  aksiTambahan?: ReactNode;
  lebar?: 'sedang' | 'lebar';
  labelTutup?: string;
  children: ReactNode;
}

export function Dialog({
  terbuka,
  judul,
  onTutup,
  aksiTambahan,
  lebar = 'sedang',
  labelTutup = 'Tutup',
  children,
}: DialogProps) {
  useEffect(() => {
    if (!terbuka) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onTutup();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [terbuka, onTutup]);

  if (!terbuka) {
    return null;
  }

  return (
    <div
      className="dialog-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dialog-judul"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onTutup();
        }
      }}
    >
      <div className="dialog-box" data-size={lebar}>
        <h2 id="dialog-judul" className="t-h2">
          {judul}
        </h2>
        <div className="dialog-body">{children}</div>
        <div className="dialog-actions">
          {aksiTambahan}
          <button type="button" className="pid-btn" onClick={onTutup}>
            {labelTutup}
          </button>
        </div>
      </div>
    </div>
  );
}
