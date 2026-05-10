const Task = require('../models/Task');

// @route   POST /api/tasks
// @access  Private/Admin
const createTask = async (req, res) => {
  try {
    const { title, project, assignee, dueDate, priority } = req.body;
    const task = await Task.create({
      title,
      project,
      assignee,
      dueDate,
      priority
    });
    
    const populatedTask = await Task.findById(task._id).populate('assignee', 'name email').populate('project', 'name');
    res.status(201).json(populatedTask);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @route   GET /api/tasks
// @access  Private
const getTasks = async (req, res) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { assignee: req.user._id };
    
    // Optional query param for project filter
    if (req.query.project) {
      filter.project = req.query.project;
    }

    const tasks = await Task.find(filter).populate('assignee', 'name email photo').populate('project', 'name');
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @route   PUT /api/tasks/:id/status
// @access  Private
const updateTaskStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    // Members can only update their own tasks, Admins can update any
    if (req.user.role !== 'admin' && task.assignee.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized to update this task' });
    }

    task.status = status;
    await task.save();

    res.json(task);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { createTask, getTasks, updateTaskStatus };
