const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, 'Course code is required'],
      unique: true,
      uppercase: true,
      trim: true,
      match: [/^[A-Z]{2,5}\d{2,4}[A-Z]?$/, 'Course code must look like CS101'],
    },
    name: {
      type: String,
      required: [true, 'Course name is required'],
      trim: true,
      minlength: [3, 'Course name must be at least 3 characters'],
      maxlength: [120, 'Course name cannot exceed 120 characters'],
    },
    // The class / section this course is taught to, e.g. "CSE-3A".
    className: {
      type: String,
      required: [true, 'Class / section is required'],
      trim: true,
      maxlength: [40, 'Class name cannot exceed 40 characters'],
    },
    semester: {
      type: Number,
      min: [1, 'Semester must be between 1 and 12'],
      max: [12, 'Semester must be between 1 and 12'],
    },
    description: { type: String, trim: true, maxlength: [500, 'Description cannot exceed 500 characters'] },
    // Relationships: one teacher (User) and many enrolled students (User).
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'A teacher must be assigned'],
    },
    students: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    requiredPercentage: {
      type: Number,
      default: 75,
      min: [1, 'Required percentage must be between 1 and 100'],
      max: [100, 'Required percentage must be between 1 and 100'],
    },
  },
  { timestamps: true }
);

courseSchema.index({ teacher: 1 });
courseSchema.index({ students: 1 });

courseSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Course', courseSchema);
