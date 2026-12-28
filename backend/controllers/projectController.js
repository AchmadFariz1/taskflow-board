'use strict';

const { Project, Board, Task, sequelize } = require('../models');

const DEFAULT_BOARD_TITLES = ['To Do', 'In Progress', 'Done'];

const getAllProjects = async (req, res, next) => {
  try {
    const projects = await Project.findAll({
      where: { user_id: req.user.id },
      include: [
        {
          model: Board,
          as: 'boards',
          attributes: ['id', 'title', 'position'],
          include: [
            {
              model: Task,
              as: 'tasks',
              attributes: ['id', 'priority'],
            },
          ],
        },
      ],
      order: [
        ['created_at', 'DESC'],
        [{ model: Board, as: 'boards' }, 'position', 'ASC'],
      ],
    });

    const formatted = projects.map((project) => {
      const json = project.toJSON();
      const totalTasks = json.boards.reduce(
        (sum, board) => sum + board.tasks.length,
        0
      );
      const doneBoard = json.boards.find(
        (b) => b.title.toLowerCase() === 'done'
      );
      const completedTasks = doneBoard ? doneBoard.tasks.length : 0;

      return {
        ...json,
        stats: {
          boards_count: json.boards.length,
          tasks_count: totalTasks,
          completed_tasks_count: completedTasks,
        },
      };
    });

    return res.status(200).json({
      success: true,
      data: formatted,
    });
  } catch (err) {
    return next(err);
  }
};

const getProjectById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const project = await Project.findOne({
      where: { id, user_id: req.user.id },
      include: [
        {
          model: Board,
          as: 'boards',
          include: [
            {
              model: Task,
              as: 'tasks',
            },
          ],
        },
      ],
      order: [
        [{ model: Board, as: 'boards' }, 'position', 'ASC'],
        [{ model: Board, as: 'boards' }, 'id', 'ASC'],
        [
          { model: Board, as: 'boards' },
          { model: Task, as: 'tasks' },
          'position',
          'ASC',
        ],
        [
          { model: Board, as: 'boards' },
          { model: Task, as: 'tasks' },
          'id',
          'ASC',
        ],
      ],
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project tidak ditemukan.',
      });
    }

    return res.status(200).json({
      success: true,
      data: project,
    });
  } catch (err) {
    return next(err);
  }
};

const createProject = async (req, res, next) => {
  const transaction = await sequelize.transaction();
  try {
    const { name, description, create_default_boards = true } = req.body;

    if (!name || !String(name).trim()) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'Nama project wajib diisi.',
      });
    }

    const project = await Project.create(
      {
        user_id: req.user.id,
        name: String(name).trim(),
        description: description ? String(description).trim() : null,
      },
      { transaction }
    );

    if (create_default_boards) {
      await Board.bulkCreate(
        DEFAULT_BOARD_TITLES.map((title, index) => ({
          project_id: project.id,
          title,
          position: index,
        })),
        { transaction }
      );
    }

    await transaction.commit();

    const createdProject = await Project.findByPk(project.id, {
      include: [
        {
          model: Board,
          as: 'boards',
          include: [{ model: Task, as: 'tasks' }],
        },
      ],
      order: [[{ model: Board, as: 'boards' }, 'position', 'ASC']],
    });

    return res.status(201).json({
      success: true,
      message: 'Project berhasil dibuat.',
      data: createdProject,
    });
  } catch (err) {
    await transaction.rollback();
    return next(err);
  }
};

const updateProject = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;

    const project = await Project.findOne({
      where: { id, user_id: req.user.id },
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project tidak ditemukan.',
      });
    }

    if (name !== undefined && !String(name).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Nama project tidak boleh kosong.',
      });
    }

    await project.update({
      name: name !== undefined ? String(name).trim() : project.name,
      description:
        description !== undefined
          ? description
            ? String(description).trim()
            : null
          : project.description,
    });

    return res.status(200).json({
      success: true,
      message: 'Project berhasil diperbarui.',
      data: project,
    });
  } catch (err) {
    return next(err);
  }
};

const deleteProject = async (req, res, next) => {
  try {
    const { id } = req.params;
    const project = await Project.findOne({
      where: { id, user_id: req.user.id },
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project tidak ditemukan.',
      });
    }

    await project.destroy();

    return res.status(200).json({
      success: true,
      message: 'Project berhasil dihapus.',
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getAllProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
};
