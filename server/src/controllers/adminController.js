import { User } from '../models/User.js';
import { StudentProfile } from '../models/StudentProfile.js';
import { FacultyProfile } from '../models/FacultyProfile.js';
import { Department } from '../models/Department.js';
import { Course } from '../models/Course.js';
import { Subject } from '../models/Subject.js';
import { College } from '../models/College.js';
import { CutoffRecord } from '../models/CutoffRecord.js';
import { Attendance } from '../models/Attendance.js';
import { AcademicRecord } from '../models/AcademicRecord.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import { parsePagination, paginatedResponse } from '../utils/pagination.js';

export const listUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.isActive !== undefined) filter.isActive = req.query.isActive === 'true';
  if (req.query.search) {
    const regex = new RegExp(req.query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter)
  ]);

  res.json({
    success: true,
    data: paginatedResponse(users, total, page, limit)
  });
});

export const createUserByAdmin = asyncHandler(async (req, res) => {
  const { name, email, password, role, permissions, departmentId, courseId, semester } = req.body;
  const exists = await User.findOne({ email: email.toLowerCase() });
  if (exists) throw new ApiError(409, 'Email already exists.', 'EMAIL_EXISTS');

  const passwordHash = await User.hashPassword(password);
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    passwordHash,
    role,
    permissions: permissions || []
  });

  if (role === 'student') {
    await StudentProfile.create({
      userId: user._id,
      enrollmentNumber: `CIP-${new Date().getFullYear()}-${String(Date.now()).slice(-5)}`,
      departmentId,
      courseId,
      semester: semester || 1
    });
  } else if (role === 'faculty') {
    await FacultyProfile.create({
      userId: user._id,
      employeeId: `FAC-${String(Date.now()).slice(-6)}`,
      departmentId
    });
  }

  const clean = user.toObject();
  delete clean.passwordHash;
  res.status(201).json({ success: true, message: 'User created.', data: clean });
});

export const updateUserPermissions = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { role, isActive, permissions } = req.body;

  if (userId === req.user._id.toString() && isActive === false) {
    throw new ApiError(400, 'You cannot deactivate your own admin account.', 'SELF_DEACTIVATE');
  }

  const updates = {};
  if (role !== undefined) updates.role = role;
  if (isActive !== undefined) updates.isActive = isActive;
  if (permissions !== undefined) updates.permissions = permissions;

  const updated = await User.findByIdAndUpdate(userId, updates, { new: true });
  if (!updated) throw new ApiError(404, 'User not found.', 'USER_NOT_FOUND');

  res.json({ success: true, message: 'User permissions updated.', data: updated });
});

export const createDepartment = asyncHandler(async (req, res) => {
  const dept = await Department.create(req.body);
  res.status(201).json({ success: true, message: 'Department created.', data: dept });
});

export const createCourse = asyncHandler(async (req, res) => {
  const course = await Course.create(req.body);
  res.status(201).json({ success: true, message: 'Course created.', data: course });
});

export const createSubject = asyncHandler(async (req, res) => {
  const subject = await Subject.create(req.body);
  res.status(201).json({ success: true, message: 'Subject created.', data: subject });
});

export const getInstitutionalAnalytics = asyncHandler(async (_req, res) => {
  const [departments, attendanceSummary, marksSummary, collegesCount, cutoffsCount] =
    await Promise.all([
      Department.find().lean(),
      Attendance.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 }
          }
        }
      ]),
      AcademicRecord.aggregate([
        {
          $group: {
            _id: '$semester',
            avgPercentage: { $avg: '$percentage' },
            count: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ]),
      College.countDocuments(),
      CutoffRecord.countDocuments()
    ]);

  const deptStats = await Promise.all(
    departments.map(async (d) => {
      const studentCount = await StudentProfile.countDocuments({ departmentId: d._id });
      const courseCount = await Course.countDocuments({ departmentId: d._id });
      const subjectCount = await Subject.countDocuments({ departmentId: d._id });
      return {
        departmentId: d._id,
        name: d.name,
        code: d.code,
        studentCount,
        courseCount,
        subjectCount
      };
    })
  );

  res.json({
    success: true,
    data: {
      departmentStats: deptStats,
      attendanceSummary,
      semesterPerformanceSummary: marksSummary.map((m) => ({
        semester: `Sem ${m._id}`,
        avgPercentage: Number((m.avgPercentage || 0).toFixed(1)),
        records: m.count
      })),
      admissionDatabaseStats: {
        verifiedColleges: collegesCount,
        verifiedCutoffs: cutoffsCount
      }
    }
  });
});

export const createCollegeWithCutoffs = asyncHandler(async (req, res) => {
  const { cutoffs = [], ...collegeData } = req.body;
  const college = await College.create(collegeData);

  if (cutoffs.length > 0) {
    await CutoffRecord.insertMany(
      cutoffs.map((c) => ({
        ...c,
        collegeId: college._id
      }))
    );
  }

  res.status(201).json({
    success: true,
    message: 'Verified college and cutoff records added.',
    data: college
  });
});
