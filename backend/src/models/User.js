const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please add a name']
  },
  email: {
    type: String,
    required: [true, 'Please add an email'],
    unique: true,
    match: [
      /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
      'Please add a valid email'
    ]
  },
  password: {
    type: String,
    required: [true, 'Please add a password'],
    minlength: 6,
    select: false // Do not return password by default
  },
  role: {
    type: String,
    enum: ['admin', 'member'],
    default: 'member'
  },
  employeeId: {
    type: String,
    required: false
  },
  photo: {
    type: String,
    default: 'https://i.pravatar.cc/150'
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('User', userSchema);
