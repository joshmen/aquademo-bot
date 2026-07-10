'use client';

import { useState } from 'react';
import { Modal } from './Modal';

export type KbDocDraft = { title: string; category: string; content: string };

type Props = {
  busy: boolean;
  onClose: () => void;
  onSubmit: (draft: KbDocDraft) => void;
};

/** Alta de documento de la base de conocimiento. El servidor lo trocea e indexa al guardar. */
export function KbDocModal({ busy, onClose, onSubmit }: Props) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [content, setContent] = useState('');

  const valid = title.trim().length > 0 && content.trim().length > 0;

  return (
    <Modal
      title="Agregar documento"
      subtitle="El bot lo usa para responder · se indexa al guardar"
      onClose={onClose}
      footer={
        <>
          <button className="bclose" onClick={onClose} disabled={busy}>Cancelar</button>
          <button
            className="btake"
            disabled={busy || !valid}
            onClick={() => onSubmit({ title: title.trim(), category: category.trim() || 'general', content: content.trim() })}
          >
            {busy ? 'Indexando…' : 'Guardar e indexar'}
          </button>
        </>
      }
    >
      <div className="fx gap12" style={{ marginTop: 2 }}>
        <div style={{ flex: 2 }}>
          <span className="fld">Título</span>
          <input className="cin w100 bbox" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ej. Promociones de temporada" />
        </div>
        <div style={{ flex: 1 }}>
          <span className="fld">Categoría</span>
          <input className="cin w100 bbox" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="general" />
        </div>
      </div>

      <span className="fld">Contenido</span>
      <textarea
        className="ta"
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Lo que el bot debe saber y poder responder…"
      />
    </Modal>
  );
}
