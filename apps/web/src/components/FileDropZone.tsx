import { useRef, useState } from "react";

interface FileDropZoneProps {
  file: File | null;
  disabled: boolean;
  onFileSelected(file: File): void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function FileDropZone({ file, disabled, onFileSelected }: FileDropZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  return (
    <section className="card">
      <h2>1. Dosya seçin</h2>
      <p className="muted">
        Bu sürümde CSV, pipe-delimited metin ve CSV içeren ZIP dosyaları işlenir. Dosya cihazınızdan
        çıkmaz.
      </p>
      <div
        className={`drop-zone${dragging ? " drop-zone--active" : ""}${disabled ? " drop-zone--disabled" : ""}`}
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          if (disabled) return;
          const dropped = event.dataTransfer.files.item(0);
          if (dropped) onFileSelected(dropped);
        }}
        onClick={() => {
          if (!disabled) inputRef.current?.click();
        }}
        onKeyDown={(event) => {
          if ((event.key === "Enter" || event.key === " ") && !disabled) {
            inputRef.current?.click();
          }
        }}
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label="CSV dosyası seçin veya sürükleyip bırakın"
      >
        <input
          ref={inputRef}
          type="file"
          accept=".csv,.txt,.zip,text/csv,text/plain,application/zip"
          hidden
          disabled={disabled}
          onClick={(event) => event.stopPropagation()}
          onChange={(event) => {
            const selected = event.target.files?.item(0);
            if (selected) onFileSelected(selected);
            event.target.value = "";
          }}
        />
        <strong>Dosyayı buraya bırakın</strong>
        <span className="muted">veya seçmek için tıklayın</span>
      </div>
      {file ? (
        <div className="file-info" aria-live="polite">
          <span className="file-info__name">{file.name}</span>
          <span className="muted">{formatBytes(file.size)}</span>
        </div>
      ) : null}
    </section>
  );
}
