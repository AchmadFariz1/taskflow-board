import { useEffect, useState } from 'react';
import Modal from './Modal';

export default function ProjectModal({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
  submitting = false,
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setName(initialData?.name || '');
      setDescription(initialData?.description || '');
      setError('');
    }
  }, [isOpen, initialData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Nama project wajib diisi.');
      return;
    }
    setError('');
    try {
      await onSubmit({
        name: name.trim(),
        description: description.trim(),
      });
    } catch (err) {
      setError(
        err.response?.data?.message || 'Gagal menyimpan project. Coba lagi.'
      );
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      title={initialData ? 'Edit Project' : 'Buat Project Baru'}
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
            form="project-form"
            className="btn btn-primary"
            disabled={submitting}
          >
            {submitting
              ? 'Menyimpan...'
              : initialData
                ? 'Simpan Perubahan'
                : 'Buat Project'}
          </button>
        </>
      }
    >
      <form id="project-form" onSubmit={handleSubmit}>
        {error && <div className="alert alert-error">{error}</div>}

        <div className="form-group">
          <label htmlFor="project-name" className="form-label">
            Nama Project *
          </label>
          <input
            id="project-name"
            type="text"
            className="input"
            placeholder="Contoh: Redesign Website Perusahaan"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="project-desc" className="form-label">
            Deskripsi
          </label>
          <textarea
            id="project-desc"
            className="textarea"
            placeholder="Jelaskan ruang lingkup atau tujuan project..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        {!initialData && (
          <p className="page-subtitle" style={{ fontSize: '12px', marginTop: '8px' }}>
            Kolom default <strong>To Do</strong>, <strong>In Progress</strong>,
            dan <strong>Done</strong> akan dibuat otomatis.
          </p>
        )}
      </form>
    </Modal>
  );
}
