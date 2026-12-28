import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import Navbar from '../components/Navbar';
import ProjectModal from '../components/ProjectModal';

export default function ProjectsPage() {
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axiosClient.get('/projects');
      setProjects(res.data?.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Gagal memuat daftar project.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const handleOpenCreate = () => {
    setEditingProject(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (e, project) => {
    e.stopPropagation();
    setEditingProject(project);
    setModalOpen(true);
  };

  const handleSubmitProject = async (payload) => {
    setSubmitting(true);
    try {
      if (editingProject) {
        await axiosClient.put(`/projects/${editingProject.id}`, payload);
      } else {
        await axiosClient.post('/projects', payload);
      }
      setModalOpen(false);
      await fetchProjects();
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteProject = async (e, project) => {
    e.stopPropagation();
    const confirmed = window.confirm(
      `Hapus project "${project.name}" beserta seluruh board dan task di dalamnya?`
    );
    if (!confirmed) return;

    try {
      await axiosClient.delete(`/projects/${project.id}`);
      setProjects((prev) => prev.filter((item) => item.id !== project.id));
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal menghapus project.');
    }
  };

  return (
    <>
      <Navbar />
      <main className="page-container">
        <div className="page-header">
          <div>
            <h1 className="page-title">Projects</h1>
            <p className="page-subtitle">
              Pilih project untuk membuka Kanban board dan mengelola task.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleOpenCreate}
          >
            + Project Baru
          </button>
        </div>

        {error && (
          <div className="alert alert-error">
            <span>{error}</span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={fetchProjects}
            >
              Coba Lagi
            </button>
          </div>
        )}

        {loading ? (
          <div className="loading-screen">
            <span className="spinner" />
            <span>Memuat daftar project...</span>
          </div>
        ) : projects.length === 0 ? (
          <div className="empty-state">
            <h2 className="empty-state-title">Belum ada project</h2>
            <p className="empty-state-desc">
              Buat project pertama Anda untuk mulai menyusun kolom To Do, In
              Progress, dan Done.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleOpenCreate}
            >
              + Buat Project Pertama
            </button>
          </div>
        ) : (
          <div className="projects-grid">
            {projects.map((project) => {
              const totalTasks = project.stats?.tasks_count || 0;
              const completedTasks = project.stats?.completed_tasks_count || 0;
              const boardsCount = project.stats?.boards_count || 0;
              const progress =
                totalTasks > 0
                  ? Math.round((completedTasks / totalTasks) * 100)
                  : 0;

              return (
                <article
                  key={project.id}
                  className="project-card"
                  onClick={() => navigate(`/projects/${project.id}`)}
                >
                  <div className="project-card-top">
                    <h2 className="project-card-title">{project.name}</h2>
                    <div className="project-card-actions">
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon"
                        title="Edit project"
                        onClick={(e) => handleOpenEdit(e, project)}
                      >
                        ✎
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger-ghost btn-icon"
                        title="Hapus project"
                        onClick={(e) => handleDeleteProject(e, project)}
                      >
                        🗑
                      </button>
                    </div>
                  </div>

                  <p className="project-card-desc">
                    {project.description || 'Tidak ada deskripsi project.'}
                  </p>

                  <div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '11.5px',
                        color: 'var(--text-muted)',
                        marginBottom: '6px',
                      }}
                    >
                      <span>Progres selesai</span>
                      <span>{progress}%</span>
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>

                  <div className="project-stats">
                    <span>{boardsCount} kolom</span>
                    <span>•</span>
                    <span>{totalTasks} task</span>
                    <span>•</span>
                    <span>{completedTasks} selesai</span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <ProjectModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmitProject}
        initialData={editingProject}
        submitting={submitting}
      />
    </>
  );
}
