import { useEffect, useState } from 'react';
import Modal from './Modal';

export default function TaskModal({
  isOpen,
  onClose,
  onSubmit,
  boards = [],
  defaultBoardId = '',
  initialData = null,
  submitting = false,
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [dueDate, setDueDate] = useState('');
  const [boardId, setBoardId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setTitle(initialData?.title || '');
      setDescription(initialData?.description || '');
      setPriority(initialData?.priority || 'medium');
      setDueDate(initialData?.due_date || '');
      setBoardId(
        initialData?.board_id ||
          defaultBoardId ||
          (boards.length > 0 ? boards[0].id : '')
      );
      setError('');
    }
  }, [isOpen, initialData, defaultBoardId, boards]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Judul task wajib diisi.');
      return;
    }
    if (!boardId) {
      setError('Silakan pilih kolom board.');
      return;
    }
    setError('');
    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim(),
        priority,
        due_date: dueDate || null,
        board_id: Number(boardId),
      });
    } catch (err) {
      setError(
        err.response?.data?.message || 'Gagal menyimpan task. Coba lagi.'
      );
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      title={initialData ? 'Edit Task' : 'Tambah Task Baru'}
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={submitting}
          >
            Batal
          </button>
          <button
            type="submit"
            form="task-form"
            className="btn btn-primary"
            disabled={submitting}
          >
            {submitting
              ? 'Menyimpan...'
              : initialData
                ? 'Simpan Perubahan'
                : 'Tambah Task'}
          </button>
        </>
      }
    >
      <form id="task-form" onSubmit={handleSubmit}>
        {error && <div className="alert alert-error">{error}</div>}

        <div className="form-group">
          <label htmlFor="task-title" className="form-label">
            Judul Task *
          </label>
          <input
            id="task-title"
            type="text"
            className="input"
            placeholder="Contoh: Integrasi endpoint login dengan JWT"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            autoFocus
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="task-desc" className="form-label">
            Deskripsi
          </label>
          <textarea
            id="task-desc"
            className="textarea"
            placeholder="Tambahkan detail atau kriteria selesai..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="task-priority" className="form-label">
              Prioritas
            </label>
            <select
              id="task-priority"
              className="select"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="task-due" className="form-label">
              Tenggat Waktu
            </label>
            <input
              id="task-due"
              type="date"
              className="input"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="task-board" className="form-label">
            Status / Kolom Board
          </label>
          <select
            id="task-board"
            className="select"
            value={boardId}
            onChange={(e) => setBoardId(e.target.value)}
          >
            {boards.map((board) => (
              <option key={board.id} value={board.id}>
                {board.title}
              </option>
            ))}
          </select>
        </div>
      </form>
    </Modal>
  );
}
