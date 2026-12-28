'use strict';

const bcrypt = require('bcryptjs');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();
    const passwordHash = await bcrypt.hash('password123', 10);

    // 1. Akun demo
    await queryInterface.bulkInsert('users', [
      {
        name: 'Demo User',
        email: 'demo@taskflow.app',
        password_hash: passwordHash,
        created_at: now,
        updated_at: now,
      },
    ]);

    const [users] = await queryInterface.sequelize.query(
      `SELECT id FROM users WHERE email = 'demo@taskflow.app' LIMIT 1;`
    );
    const demoUserId = users[0].id;

    // 2. 1 Project contoh
    await queryInterface.bulkInsert('projects', [
      {
        user_id: demoUserId,
        name: 'TaskFlow MVP Launch',
        description:
          'Roadmap pengembangan dan peluncuran versi pertama aplikasi manajemen tugas TaskFlow.',
        created_at: now,
        updated_at: now,
      },
    ]);

    const [projects] = await queryInterface.sequelize.query(
      `SELECT id FROM projects WHERE user_id = ${demoUserId} ORDER BY id DESC LIMIT 1;`
    );
    const projectId = projects[0].id;

    // 3. 3 Board ("To Do", "In Progress", "Done")
    await queryInterface.bulkInsert('boards', [
      {
        project_id: projectId,
        title: 'To Do',
        position: 0,
        created_at: now,
        updated_at: now,
      },
      {
        project_id: projectId,
        title: 'In Progress',
        position: 1,
        created_at: now,
        updated_at: now,
      },
      {
        project_id: projectId,
        title: 'Done',
        position: 2,
        created_at: now,
        updated_at: now,
      },
    ]);

    const [boards] = await queryInterface.sequelize.query(
      `SELECT id, title FROM boards WHERE project_id = ${projectId} ORDER BY position ASC;`
    );
    const boardMap = Object.fromEntries(boards.map((b) => [b.title, b.id]));

    // 4. 5 Task contoh
    await queryInterface.bulkInsert('tasks', [
      {
        board_id: boardMap['To Do'],
        title: 'Tulis dokumentasi API & Postman collection',
        description:
          'Pastikan seluruh endpoint auth, projects, boards, dan tasks terdokumentasi lengkap dengan contoh payload.',
        priority: 'medium',
        due_date: '2026-01-18',
        position: 0,
        created_at: now,
        updated_at: now,
      },
      {
        board_id: boardMap['To Do'],
        title: 'Tambahkan filter prioritas pada Kanban Board',
        description:
          'Pengguna dapat memfilter kartu tugas berdasarkan prioritas low, medium, atau high.',
        priority: 'low',
        due_date: '2026-01-22',
        position: 1,
        created_at: now,
        updated_at: now,
      },
      {
        board_id: boardMap['In Progress'],
        title: 'Implementasi drag-and-drop antar kolom',
        description:
          'Integrasikan perpindahan task ke endpoint PATCH /api/tasks/:id/move dengan pembaruan posisi otomatis.',
        priority: 'high',
        due_date: '2026-01-12',
        position: 0,
        created_at: now,
        updated_at: now,
      },
      {
        board_id: boardMap['In Progress'],
        title: 'Review tampilan responsif halaman Project',
        description:
          'Cek grid kartu project dan modal form di ukuran layar laptop maupun mobile.',
        priority: 'medium',
        due_date: '2026-01-15',
        position: 1,
        created_at: now,
        updated_at: now,
      },
      {
        board_id: boardMap['Done'],
        title: 'Setup skema database PostgreSQL & Sequelize',
        description:
          'Relasi User -> Project -> Board -> Task berhasil dibuat dengan migration dan seeder.',
        priority: 'high',
        due_date: '2026-01-05',
        position: 0,
        created_at: now,
        updated_at: now,
      },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('tasks', null, {});
    await queryInterface.bulkDelete('boards', null, {});
    await queryInterface.bulkDelete('projects', null, {});
    await queryInterface.bulkDelete('users', { email: 'demo@taskflow.app' }, {});
  },
};
