import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import Navbar from '../components/Navbar';
import BoardColumn from '../components/BoardColumn';
import TaskModal from '../components/TaskModal';
import Modal from '../components/Modal';

export default function BoardPage() {
  const { projectId } = useParams();

  const [project, setProject] = useState(null);
  const [boards, setBoards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');

  // Task modal state
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [defaultBoardId, setDefaultBoardId] = useState('');
  const [submittingTask, setSubmittingTask] = useState(false);

  // Board modal state (add/rename column)
  const [boardModalOpen, setBoardModalOpen] = useState(false);
  const [editingBoard, setEditingBoard] = useState(null);
  const [boardTitleInput, setBoardTitleInput] = useState('');
  const [submittingBoard, setSubmittingBoard] = useState(false);

  // Drag-and-drop state
  const [draggedTask, setDraggedTask] = useState(null);

  const fetchBoardData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axiosClient.get(`/projects/${projectId}`);
      const projectData = res.data?.data;
      setProject(projectData);
      setBoards(projectData?.boards || []);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Gagal memuat data Kanban board.'
      );
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchBoardData();
  }, [fetchBoardData]);

  // Reload only boards/tasks silently after mutations
  const refreshBoards = async () => {
    const res = await axiosClient.get(`/projects/${projectId}/boards`);
    setBoards(res.data?.data || []);
  };

  // Filtered tasks helper
  const getFilteredTasks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return (tasks = []) =>
      tasks.filter((task) => {
        const matchesPriority =
          priorityFilter === 'all' || task.priority === priorityFilter;
        const matchesQuery =
          !query ||
          task.title.toLowerCase().includes(query) ||
          (task.description || '').toLowerCase().includes(query);
        return matchesPriority && matchesQuery;
      });
  }, [searchQuery, priorityFilter]);

  // Task handlers
  const handleOpenAddTask = (boardId = '') => {
    setEditingTask(null);
    setDefaultBoardId(boardId || (boards[0]?.id ?? ''));
    setTaskModalOpen(true);
  };

  const handleOpenEditTask = (task) => {
    setEditingTask(task);
    setDefaultBoardId(task.board_id);
    setTaskModalOpen(true);
  };

  const handleSubmitTask = async (payload) => {
    setSubmittingTask(true);
    try {
      if (editingTask) {
        await axiosClient.put(`/tasks/${editingTask.id}`, payload);
      } else {
        await axiosClient.post('/tasks', payload);
      }
      setTaskModalOpen(false);
      await refreshBoards();
    } finally {
      setSubmittingTask(false);
    }
  };

  const handleDeleteTask = async (task) => {
    const confirmed = window.confirm(`Hapus task "${task.title}"?`);
    if (!confirmed) return;
    setError('');
    try {
      await axiosClient.delete(`/tasks/${task.id}`);
      await refreshBoards();
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal menghapus task.');
    }
  };

  const handleMoveTask = async (taskId, targetBoardId) => {
    setError('');
    try {
      await axiosClient.patch(`/tasks/${taskId}/move`, {
        board_id: targetBoardId,
      });
      await refreshBoards();
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal memindahkan task.');
    }
  };

  // Drag-and-drop handlers
  const handleDragStart = (e, task) => {
    setDraggedTask(task);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(task.id));
  };

  const handleDropTask = async (targetBoardId) => {
    if (!draggedTask) return;
    const taskToMove = draggedTask;
    setDraggedTask(null);

    if (taskToMove.board_id === targetBoardId) return;
    await handleMoveTask(taskToMove.id, targetBoardId);
  };

  // Board column handlers
  const handleOpenAddBoard = () => {
    setEditingBoard(null);
    setBoardTitleInput('');
    setBoardModalOpen(true);
  };

  const handleOpenRenameBoard = (board) => {
    setEditingBoard(board);
    setBoardTitleInput(board.title);
    setBoardModalOpen(true);
  };

  const handleSubmitBoard = async (e) => {
    e.preventDefault();
    if (!boardTitleInput.trim()) return;
    setSubmittingBoard(true);
    setError('');
    try {
      if (editingBoard) {
        await axiosClient.put(
          `/projects/${projectId}/boards/${editingBoard.id}`,
          { title: boardTitleInput.trim() }
        );
      } else {
        await axiosClient.post(`/projects/${projectId}/boards`, {
          title: boardTitleInput.trim(),
        });
      }
      setBoardModalOpen(false);
      await refreshBoards();
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal menyimpan kolom board.');
    } finally {
      setSubmittingBoard(false);
    }
  };

  const handleDeleteBoard = async (board) => {
    const confirmed = window.confirm(
      `Hapus kolom "${board.title}" beserta seluruh task di dalamnya?`
    );
    if (!confirmed) return;
    setError('');
    try {
      await axiosClient.delete(`/projects/${projectId}/boards/${board.id}`);
      await refreshBoards();
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal menghapus kolom board.');
    }
  };

  const totalTasks = boards.reduce(
    (sum, board) => sum + (board.tasks?.length || 0),
    0
  );

  return (
    <>
      <Navbar />
      <main className="page-container">
        <div className="board-header">
          <div>
            <div className="breadcrumb">
              <Link to="/projects">Projects</Link>
              <span>/</span>
              <span>{project?.name || 'Kanban Board'}</span>
            </div>
            <h1 className="page-title">{project?.name || 'Memuat...'}</h1>
            {project?.description && (
              <p className="page-subtitle">{project.description}</p>
            )}
          </div>

          <div className="board-toolbar">
            <input
              type="search"
              className="input input-sm"
              style={{ width: '190px' }}
              placeholder="Cari task..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <select
              className="select input-sm"
              style={{ width: '140px' }}
              aria-label="Filter prioritas"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
            >
              <option value="all">Semua Prioritas</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleOpenAddBoard}
            >
              + Kolom
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => handleOpenAddTask()}
              disabled={boards.length === 0}
            >
              + Task Baru
            </button>
          </div>
        </div>

        {error && (
          <div className="alert alert-error">
            <span>{error}</span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setError('')}
            >
              Tutup
            </button>
          </div>
        )}

        {loading ? (
          <div className="loading-screen">
            <span className="spinner" />
            <span>Memuat Kanban board...</span>
          </div>
        ) : !project ? (
          <div className="empty-state">
            <h2 className="empty-state-title">Project tidak ditemukan</h2>
            <p className="empty-state-desc">
              Project mungkin sudah dihapus atau Anda tidak memiliki akses.
            </p>
            <Link to="/projects" className="btn btn-primary">
              Kembali ke Projects
            </Link>
          </div>
        ) : (
          <>
            <p
              className="page-subtitle"
              style={{ marginBottom: '14px', fontSize: '12.5px' }}
            >
              {boards.length} kolom • {totalTasks} total task — Tarik kartu
              antar kolom atau gunakan dropdown status untuk memindahkan task.
            </p>

            <div className="kanban-wrapper">
              {boards.map((board, index) => (
                <BoardColumn
                  key={board.id}
                  board={board}
                  boardIndex={index}
                  allBoards={boards}
                  tasks={getFilteredTasks(board.tasks)}
                  onAddTask={handleOpenAddTask}
                  onEditTask={handleOpenEditTask}
                  onDeleteTask={handleDeleteTask}
                  onMoveTask={handleMoveTask}
                  onRenameBoard={handleOpenRenameBoard}
                  onDeleteBoard={handleDeleteBoard}
                  draggedTaskId={draggedTask?.id}
                  onDragStart={handleDragStart}
                  onDropTask={handleDropTask}
                />
              ))}

              <div className="add-column-box">
                <button
                  type="button"
                  className="btn btn-secondary btn-block"
                  style={{ borderStyle: 'dashed', padding: '14px' }}
                  onClick={handleOpenAddBoard}
                >
                  + Tambah Kolom Board
                </button>
              </div>
            </div>
          </>
        )}
      </main>

      <TaskModal
        isOpen={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        onSubmit={handleSubmitTask}
        boards={boards}
        defaultBoardId={defaultBoardId}
        initialData={editingTask}
        submitting={submittingTask}
      />

      <Modal
        isOpen={boardModalOpen}
        title={editingBoard ? 'Ubah Nama Kolom' : 'Tambah Kolom Board'}
        onClose={() => setBoardModalOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setBoardModalOpen(false)}
              disabled={submittingBoard}
            >
              Batal
            </button>
            <button
              type="submit"
              form="board-form"
              className="btn btn-primary"
              disabled={submittingBoard}
            >
              {submittingBoard ? 'Menyimpan...' : 'Simpan'}
            </button>
          </>
        }
      >
        <form id="board-form" onSubmit={handleSubmitBoard}>
          <div className="form-group">
            <label htmlFor="board-title" className="form-label">
              Judul Kolom *
            </label>
            <input
              id="board-title"
              type="text"
              className="input"
              placeholder="Contoh: Review, Backlog, QA"
              value={boardTitleInput}
              onChange={(e) => setBoardTitleInput(e.target.value)}
              required
              autoFocus
            />
          </div>
        </form>
      </Modal>
    </>
  );
}
