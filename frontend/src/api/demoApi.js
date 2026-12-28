const DEMO_STORAGE_KEY = 'taskflow_demo_state';

const demoUser = {
  id: 1,
  name: 'TaskFlow Demo',
  email: 'demo@taskflow.app',
};

const seedState = () => ({
  projects: [
    {
      id: 1,
      name: 'Website Redesign',
      description: 'Contoh project untuk mencoba alur Kanban TaskFlow.',
      boards: [
        {
          id: 1,
          project_id: 1,
          title: 'To Do',
          position: 0,
          tasks: [
            {
              id: 1,
              board_id: 1,
              title: 'Riset referensi landing page',
              description: 'Kumpulkan referensi visual dan kompetitor.',
              priority: 'medium',
              due_date: null,
              position: 0,
            },
          ],
        },
        {
          id: 2,
          project_id: 1,
          title: 'In Progress',
          position: 1,
          tasks: [
            {
              id: 2,
              board_id: 2,
              title: 'Desain wireframe utama',
              description: 'Buat wireframe untuk halaman utama dan project.',
              priority: 'high',
              due_date: null,
              position: 0,
            },
          ],
        },
        {
          id: 3,
          project_id: 1,
          title: 'Done',
          position: 2,
          tasks: [
            {
              id: 3,
              board_id: 3,
              title: 'Setup proyek frontend',
              description: 'Siapkan struktur aplikasi dan konfigurasi build.',
              priority: 'low',
              due_date: null,
              position: 0,
            },
          ],
        },
      ],
    },
  ],
});

const readState = () => {
  try {
    const saved = localStorage.getItem(DEMO_STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch {
    // Fall through to a fresh demo state when storage is invalid.
  }
  const seeded = seedState();
  localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(seeded));
  return seeded;
};

const writeState = (state) =>
  localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));

const nextId = (items) =>
  items.reduce((highest, item) => Math.max(highest, Number(item.id) || 0), 0) + 1;

const projectWithStats = (project) => ({
  ...project,
  stats: {
    boards_count: project.boards.length,
    tasks_count: project.boards.reduce(
      (total, board) => total + board.tasks.length,
      0
    ),
    completed_tasks_count:
      project.boards.find((board) => board.title.toLowerCase() === 'done')
        ?.tasks.length || 0,
  },
});

const parseBody = (config) => {
  if (!config.data) return {};
  if (typeof config.data === 'string') {
    try {
      return JSON.parse(config.data);
    } catch {
      return {};
    }
  }
  return config.data;
};

const normalizePath = (url = '') => {
  const pathname = url.split('?')[0];
  const apiIndex = pathname.indexOf('/api');
  const relative = apiIndex >= 0 ? pathname.slice(apiIndex + 4) : pathname;
  return relative.startsWith('/') ? relative : `/${relative}`;
};

const response = (config, data, status = 200) => ({
  data,
  status,
  statusText: status >= 400 ? 'Error' : 'OK',
  headers: {},
  config,
  request: {},
});

const rejectResponse = (config, status, message) => {
  const error = new Error(message);
  error.config = config;
  error.response = {
    data: { success: false, message },
    status,
    statusText: 'Error',
    headers: {},
    config,
  };
  throw error;
};

export const createDemoAdapter = () => async (config) => {
  const method = (config.method || 'get').toLowerCase();
  const path = normalizePath(config.url);
  const body = parseBody(config);
  const state = readState();

  if (path === '/auth/login' && method === 'post') {
    if (
      body.email !== 'demo@taskflow.app' ||
      body.password !== 'password123'
    ) {
      rejectResponse(config, 401, 'Email atau password demo tidak sesuai.');
    }
    localStorage.setItem('taskflow_demo_mode', 'true');
    return response(config, {
      success: true,
      data: { token: 'taskflow-demo-token', user: demoUser },
    });
  }

  if (path === '/auth/register' && method === 'post') {
    const user = {
      id: 1,
      name: body.name || 'TaskFlow Demo',
      email: body.email || demoUser.email,
    };
    return response(config, {
      success: true,
      data: { token: 'taskflow-demo-token', user },
    });
  }

  if (path === '/auth/me' && method === 'get') {
    return response(config, { success: true, data: { user: demoUser } });
  }

  if (path === '/projects' && method === 'get') {
    return response(config, {
      success: true,
      data: state.projects.map(projectWithStats),
    });
  }

  if (path === '/projects' && method === 'post') {
    const project = {
      id: nextId(state.projects),
      name: String(body.name || '').trim(),
      description: body.description ? String(body.description).trim() : null,
      boards: body.create_default_boards === false
        ? []
        : ['To Do', 'In Progress', 'Done'].map((title, index) => ({
            id: nextId(state.projects.flatMap((item) => item.boards)),
            project_id: 0,
            title,
            position: index,
            tasks: [],
          })),
    };
    project.boards.forEach((board, index) => {
      board.id = nextId(state.projects.flatMap((item) => item.boards).concat(project.boards.slice(0, index)));
      board.project_id = project.id;
    });
    state.projects.push(project);
    writeState(state);
    return response(config, { success: true, data: project }, 201);
  }

  const projectMatch = path.match(/^\/projects\/([^/]+)$/);
  if (projectMatch) {
    const project = state.projects.find(
      (item) => String(item.id) === projectMatch[1]
    );
    if (!project) rejectResponse(config, 404, 'Project tidak ditemukan.');
    if (method === 'get') {
      return response(config, { success: true, data: project });
    }
    if (method === 'put') {
      if (body.name !== undefined) project.name = String(body.name).trim();
      if (body.description !== undefined) {
        project.description = body.description
          ? String(body.description).trim()
          : null;
      }
      writeState(state);
      return response(config, { success: true, data: project });
    }
    if (method === 'delete') {
      state.projects = state.projects.filter((item) => item !== project);
      writeState(state);
      return response(config, { success: true });
    }
  }

  const boardsMatch = path.match(/^\/projects\/([^/]+)\/boards$/);
  if (boardsMatch) {
    const project = state.projects.find(
      (item) => String(item.id) === boardsMatch[1]
    );
    if (!project) rejectResponse(config, 404, 'Project tidak ditemukan.');
    if (method === 'get') {
      return response(config, { success: true, data: project.boards });
    }
    if (method === 'post') {
      const board = {
        id: nextId(state.projects.flatMap((item) => item.boards)),
        project_id: project.id,
        title: String(body.title || '').trim(),
        position:
          body.position ?? project.boards.length,
        tasks: [],
      };
      project.boards.push(board);
      writeState(state);
      return response(config, { success: true, data: { ...board } }, 201);
    }
  }

  const boardMatch = path.match(/^\/projects\/([^/]+)\/boards\/([^/]+)$/);
  if (boardMatch) {
    const project = state.projects.find(
      (item) => String(item.id) === boardMatch[1]
    );
    const board = project?.boards.find(
      (item) => String(item.id) === boardMatch[2]
    );
    if (!board) rejectResponse(config, 404, 'Board tidak ditemukan.');
    if (method === 'put') {
      if (body.title !== undefined) board.title = String(body.title).trim();
      if (body.position !== undefined) board.position = Number(body.position);
      writeState(state);
      return response(config, { success: true, data: board });
    }
    if (method === 'delete') {
      project.boards = project.boards.filter((item) => item !== board);
      writeState(state);
      return response(config, { success: true });
    }
  }

  if (path === '/tasks' && method === 'post') {
    const board = state.projects
      .flatMap((project) => project.boards)
      .find((item) => String(item.id) === String(body.board_id));
    if (!board) rejectResponse(config, 404, 'Board tidak ditemukan.');
    const task = {
      id: nextId(state.projects.flatMap((project) => project.boards).flatMap((item) => item.tasks)),
      board_id: board.id,
      title: String(body.title || '').trim(),
      description: body.description ? String(body.description).trim() : null,
      priority: body.priority || 'medium',
      due_date: body.due_date || null,
      position:
        body.position ?? board.tasks.length,
    };
    board.tasks.push(task);
    writeState(state);
    return response(config, { success: true, data: task }, 201);
  }

  const taskMatch = path.match(/^\/tasks\/([^/]+)$/);
  if (taskMatch) {
    const taskLocation = state.projects
      .flatMap((project) => project.boards)
      .flatMap((board) => board.tasks.map((task) => ({ board, task })))
      .find(({ task }) => String(task.id) === taskMatch[1]);
    if (!taskLocation) rejectResponse(config, 404, 'Task tidak ditemukan.');
    const { board, task } = taskLocation;
    if (method === 'put') {
      if (body.title !== undefined) task.title = String(body.title).trim();
      if (body.description !== undefined) {
        task.description = body.description
          ? String(body.description).trim()
          : null;
      }
      if (body.priority !== undefined) task.priority = body.priority;
      if (body.due_date !== undefined) task.due_date = body.due_date || null;
      if (body.board_id !== undefined && String(body.board_id) !== String(task.board_id)) {
        const target = state.projects
          .flatMap((project) => project.boards)
          .find((item) => String(item.id) === String(body.board_id));
        if (!target) rejectResponse(config, 404, 'Board tidak ditemukan.');
        board.tasks = board.tasks.filter((item) => item !== task);
        task.board_id = target.id;
        target.tasks.push(task);
      }
      writeState(state);
      return response(config, { success: true, data: task });
    }
    if (method === 'delete') {
      board.tasks = board.tasks.filter((item) => item !== task);
      writeState(state);
      return response(config, { success: true });
    }
  }

  const moveMatch = path.match(/^\/tasks\/([^/]+)\/move$/);
  if (moveMatch && method === 'patch') {
    const taskLocation = state.projects
      .flatMap((project) => project.boards)
      .flatMap((source) => source.tasks.map((task) => ({ source, task })))
      .find(({ task }) => String(task.id) === moveMatch[1]);
    if (!taskLocation) rejectResponse(config, 404, 'Task tidak ditemukan.');
    const destination = state.projects
      .flatMap((project) => project.boards)
      .find((board) => String(board.id) === String(body.board_id ?? body.target_board_id));
    if (!destination) rejectResponse(config, 404, 'Board tidak ditemukan.');
    taskLocation.source.tasks = taskLocation.source.tasks.filter(
      (task) => task !== taskLocation.task
    );
    taskLocation.task.board_id = destination.id;
    destination.tasks.push(taskLocation.task);
    writeState(state);
    return response(config, { success: true, data: taskLocation.task });
  }

  rejectResponse(config, 404, `Demo API tidak mendukung ${method.toUpperCase()} ${path}`);
};
