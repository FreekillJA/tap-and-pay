import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

function toTableId(x: string | undefined) {
  const n = Number(x);
  return Number.isFinite(n) && n > 0 ? n : 1;
}

export default function HistoryPage() {
  const { tableId: tableIdRaw } = useParams();
  const tableId = useMemo(() => toTableId(tableIdRaw), [tableIdRaw]);
  const nav = useNavigate();

  return (
    <div className="page">
      <div className="container" style={{ maxWidth: 520 }}>
        <button className="pill" onClick={() => nav(`/t/${tableId}`)}>← Back</button>
        <div className="h1" style={{ marginTop: 12 }}>Sifariş tarixiçəsi</div>
        <div className="sub">Next step: orders history endpoint əlavə edəcəyik.</div>
      </div>
    </div>
  );
}
