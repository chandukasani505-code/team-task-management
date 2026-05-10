const Project = require('../models/Project');
const User = require('../models/User');

// @route   POST /api/projects
// @access  Private/Admin
const createProject = async (req, res) => {
  try {
    const { name, description, members } = req.body;
    const project = await Project.create({
      name,
      description,
      members: members || []
    });
    
    // Populate member details before returning
    const populatedProject = await Project.findById(project._id).populate('members', 'name email employeeId photo');
    res.status(201).json(populatedProject);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @route   GET /api/projects
// @access  Private
const getProjects = async (req, res) => {
  try {
    // If Admin, get all projects. If Member, get only their projects.
    const filter = req.user.role === 'admin' ? {} : { members: req.user._id };
    
    const projects = await Project.find(filter).populate('members', 'name email employeeId photo percent');
    res.json(projects);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @route   POST /api/projects/:id/members
// @access  Private/Admin
const addMemberToProject = async (req, res) => {
  try {
    const { memberId } = req.body;
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    if (!project.members.includes(memberId)) {
      project.members.push(memberId);
      await project.save();
    }

    const updatedProject = await Project.findById(req.params.id).populate('members', 'name email employeeId photo');
    res.json(updatedProject);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { createProject, getProjects, addMemberToProject };
