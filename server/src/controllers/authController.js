import { User } from '../models/User.js';
import { StudentProfile } from '../models/StudentProfile.js';
import { FacultyProfile } from '../models/FacultyProfile.js';
import { Department } from '../models/Department.js';
import { Course } from '../models/Course.js';
import { signToken } from '../middleware/auth.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import { getAiConfigurationStatus, resolveModel } from '../services/ai/geminiClient.js';

function sanitizeUser(userDoc) {
  const obj = userDoc.toObject ? userDoc.toObject() : { ...userDoc };
  delete obj.passwordHash;
  return obj;
}

async function loadRoleProfile(user) {
  if (user.role === 'student') {
    return StudentProfile.findOne({ userId: user._id })
      .populate('departmentId', 'name code')
      .populate('courseId', 'name code degreeType')
      .lean();
  }
  if (user.role === 'faculty') {
    return FacultyProfile.findOne({ userId: user._id })
      .populate('departmentId', 'name code')
      .populate('assignedSubjectIds', 'name code semester')
      .lean();
  }
  return null;
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role = 'student', enrollmentNumber, employeeId, semester } = req.body;

  if (role === 'admin') {
    throw new ApiError(
      403,
      'Administrator accounts cannot be self-registered. Please contact an existing administrator.',
      'ADMIN_REGISTRATION_RESTRICTED'
    );
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.', 'EMAIL_EXISTS');
  }

  const passwordHash = await User.hashPassword(password);
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    passwordHash,
    role
  });

  if (role === 'student') {
    const defaultDept = await Department.findOne({ isActive: true });
    const defaultCourse = defaultDept ? await Course.findOne({ departmentId: defaultDept._id }) : null;
    const generatedEnroll =
      enrollmentNumber || `CIP-${new Date().getFullYear()}-${String(Date.now()).slice(-5)}`;
    await StudentProfile.create({
      userId: user._id,
      enrollmentNumber: generatedEnroll,
      departmentId: defaultDept?._id,
      courseId: defaultCourse?._id,
      semester: semester || 1
    });
  } else if (role === 'faculty') {
    const defaultDept = await Department.findOne({ isActive: true });
    const generatedEmp = employeeId || `FAC-${String(Date.now()).slice(-6)}`;
    await FacultyProfile.create({
      userId: user._id,
      employeeId: generatedEmp,
      departmentId: defaultDept?._id
    });
  }

  const token = signToken(user);
  const profile = await loadRoleProfile(user);

  res.status(201).json({
    success: true,
    message: 'Registration successful.',
    data: {
      token,
      user: sanitizeUser(user),
      profile,
      aiConfig: getAiConfigurationStatus()
    }
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');

  if (!user) {
    throw new ApiError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated. Contact an administrator.', 'ACCOUNT_INACTIVE');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = signToken(user);
  const profile = await loadRoleProfile(user);

  res.json({
    success: true,
    message: 'Login successful.',
    data: {
      token,
      user: sanitizeUser(user),
      profile,
      aiConfig: getAiConfigurationStatus()
    }
  });
});

export const logout = asyncHandler(async (_req, res) => {
  res.json({
    success: true,
    message: 'Logged out successfully.'
  });
});

export const getMe = asyncHandler(async (req, res) => {
  const profile = await loadRoleProfile(req.user);
  res.json({
    success: true,
    data: {
      user: sanitizeUser(req.user),
      profile,
      aiConfig: getAiConfigurationStatus()
    }
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const {
    name,
    phone,
    themePreference,
    preferredAiModel,
    // Student profile fields
    semester,
    section,
    cgpa,
    technicalSkills,
    softSkills,
    interests,
    preferredDomains,
    careerGoals,
    targetRole,
    githubUrl,
    linkedinUrl,
    portfolioUrl,
    // Faculty profile fields
    designation,
    specialization,
    officeHours
  } = req.body;

  const userUpdates = {};
  if (name !== undefined) userUpdates.name = name;
  if (phone !== undefined) userUpdates.phone = phone;
  if (themePreference !== undefined) userUpdates.themePreference = themePreference;
  if (preferredAiModel !== undefined) userUpdates.preferredAiModel = resolveModel(preferredAiModel);

  const updatedUser = await User.findByIdAndUpdate(req.user._id, userUpdates, {
    new: true,
    runValidators: true
  });

  if (req.user.role === 'student') {
    const studentUpdates = {};
    if (semester !== undefined) studentUpdates.semester = semester;
    if (section !== undefined) studentUpdates.section = section;
    if (cgpa !== undefined) studentUpdates.cgpa = cgpa;
    if (technicalSkills !== undefined) studentUpdates.technicalSkills = technicalSkills;
    if (softSkills !== undefined) studentUpdates.softSkills = softSkills;
    if (interests !== undefined) studentUpdates.interests = interests;
    if (preferredDomains !== undefined) studentUpdates.preferredDomains = preferredDomains;
    if (careerGoals !== undefined) studentUpdates.careerGoals = careerGoals;
    if (targetRole !== undefined) studentUpdates.targetRole = targetRole;
    if (githubUrl !== undefined) studentUpdates.githubUrl = githubUrl;
    if (linkedinUrl !== undefined) studentUpdates.linkedinUrl = linkedinUrl;
    if (portfolioUrl !== undefined) studentUpdates.portfolioUrl = portfolioUrl;

    if (Object.keys(studentUpdates).length > 0) {
      await StudentProfile.findOneAndUpdate({ userId: req.user._id }, studentUpdates, {
        new: true,
        runValidators: true
      });
    }
  } else if (req.user.role === 'faculty') {
    const facultyUpdates = {};
    if (designation !== undefined) facultyUpdates.designation = designation;
    if (specialization !== undefined) facultyUpdates.specialization = specialization;
    if (officeHours !== undefined) facultyUpdates.officeHours = officeHours;

    if (Object.keys(facultyUpdates).length > 0) {
      await FacultyProfile.findOneAndUpdate({ userId: req.user._id }, facultyUpdates, {
        new: true,
        runValidators: true
      });
    }
  }

  const profile = await loadRoleProfile(updatedUser);
  res.json({
    success: true,
    message: 'Profile updated successfully.',
    data: {
      user: sanitizeUser(updatedUser),
      profile
    }
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new ApiError(400, 'Current password is incorrect.', 'INVALID_PASSWORD');
  }

  user.passwordHash = await User.hashPassword(newPassword);
  await user.save();

  res.json({
    success: true,
    message: 'Password updated successfully.'
  });
});
