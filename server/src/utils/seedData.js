import { User } from '../models/User.js';
import { StudentProfile } from '../models/StudentProfile.js';
import { FacultyProfile } from '../models/FacultyProfile.js';
import { Department } from '../models/Department.js';
import { Course } from '../models/Course.js';
import { Subject } from '../models/Subject.js';
import { Attendance } from '../models/Attendance.js';
import { AcademicRecord } from '../models/AcademicRecord.js';
import { Assignment } from '../models/Assignment.js';
import { Exam } from '../models/Exam.js';
import { Notification } from '../models/Notification.js';
import { College } from '../models/College.js';
import { CutoffRecord } from '../models/CutoffRecord.js';
import { logger } from './logger.js';

async function upsertDoc(Model, uniqueFilter, doc, lookupOrFilters = null) {
  if (lookupOrFilters) {
    const existing = await Model.findOne({ $or: lookupOrFilters });
    if (existing) return existing;
  }
  await Model.updateOne(uniqueFilter, { $setOnInsert: doc }, { upsert: true });
  return Model.findOne(uniqueFilter);
}

export async function ensureSeedData({ force = false } = {}) {
  const existingUsers = await User.countDocuments();
  const existingColleges = await College.countDocuments();

  if (!force && existingUsers > 0 && existingColleges > 0) {
    return { seeded: false };
  }

  if (force || existingUsers === 0) {
    const cseDept = await upsertDoc(
      Department,
      { code: 'CSE' },
      {
        name: 'Computer Science & Engineering',
        code: 'CSE',
        description: 'Core computing, algorithms, systems, and software engineering.'
      },
      [{ code: 'CSE' }, { name: 'Computer Science & Engineering' }]
    );

    const eceDept = await upsertDoc(
      Department,
      { code: 'ECE' },
      {
        name: 'Electronics & Communication Engineering',
        code: 'ECE',
        description: 'VLSI, embedded systems, signal processing, and networking.'
      },
      [{ code: 'ECE' }, { name: 'Electronics & Communication Engineering' }]
    );

    const aiDept = await upsertDoc(
      Department,
      { code: 'DSAI' },
      {
        name: 'Data Science & Artificial Intelligence',
        code: 'DSAI',
        description: 'Statistical learning, deep learning, and big data engineering.'
      },
      [{ code: 'DSAI' }, { name: 'Data Science & Artificial Intelligence' }]
    );

    const btechCse = await upsertDoc(
      Course,
      { code: 'BTECH-CSE' },
      {
        name: 'B.Tech in Computer Science & Engineering',
        code: 'BTECH-CSE',
        degreeType: 'B.Tech',
        departmentId: cseDept._id,
        durationSemesters: 8,
        totalCredits: 160
      }
    );

    await upsertDoc(
      Course,
      { code: 'BTECH-ECE' },
      {
        name: 'B.Tech in Electronics & Communication',
        code: 'BTECH-ECE',
        degreeType: 'B.Tech',
        departmentId: eceDept._id,
        durationSemesters: 8,
        totalCredits: 160
      }
    );

    await upsertDoc(
      Course,
      { code: 'BTECH-DSAI' },
      {
        name: 'B.Tech in AI & Data Science',
        code: 'BTECH-DSAI',
        degreeType: 'B.Tech',
        departmentId: aiDept._id,
        durationSemesters: 8,
        totalCredits: 160
      }
    );

    const adminHash = await User.hashPassword('Admin@123');
    const facultyHash = await User.hashPassword('Faculty@123');
    const studentHash = await User.hashPassword('Student@123');

    const adminUser = await upsertDoc(
      User,
      { email: 'admin@careerintel.edu' },
      {
        name: 'Rajesh Verma',
        email: 'admin@careerintel.edu',
        passwordHash: adminHash,
        role: 'admin',
        permissions: ['manage_users', 'manage_academics', 'manage_colleges', 'view_analytics']
      }
    );

    const facultyUser = await upsertDoc(
      User,
      { email: 'faculty@careerintel.edu' },
      {
        name: 'Dr. Meera Iyer',
        email: 'faculty@careerintel.edu',
        passwordHash: facultyHash,
        role: 'faculty',
        permissions: ['mark_attendance', 'record_marks', 'manage_assignments']
      }
    );

    const studentUser1 = await upsertDoc(
      User,
      { email: 'student@careerintel.edu' },
      {
        name: 'Aarav Sharma',
        email: 'student@careerintel.edu',
        passwordHash: studentHash,
        role: 'student'
      }
    );

    const studentUser2 = await upsertDoc(
      User,
      { email: 'priya.student@careerintel.edu' },
      {
        name: 'Priya Nair',
        email: 'priya.student@careerintel.edu',
        passwordHash: studentHash,
        role: 'student'
      }
    );

    const facultyProfile = await upsertDoc(
      FacultyProfile,
      { userId: facultyUser._id },
      {
        userId: facultyUser._id,
        employeeId: 'FAC-CSE-101',
        departmentId: cseDept._id,
        designation: 'Associate Professor',
        specialization: ['Algorithms', 'Distributed Systems', 'Database Internals'],
        officeHours: 'Tue & Thu 3:00 PM - 5:00 PM'
      },
      [{ userId: facultyUser._id }, { employeeId: 'FAC-CSE-101' }]
    );

    const subjectSeedList = [
      {
        name: 'Data Structures & Algorithms',
        code: 'CS501',
        departmentId: cseDept._id,
        courseId: btechCse._id,
        semester: 5,
        credits: 4,
        facultyId: facultyProfile._id,
        syllabusTopics: ['Trees', 'Graphs', 'Dynamic Programming', 'Greedy Algorithms']
      },
      {
        name: 'Database Management Systems',
        code: 'CS502',
        departmentId: cseDept._id,
        courseId: btechCse._id,
        semester: 5,
        credits: 4,
        facultyId: facultyProfile._id,
        syllabusTopics: ['ER Modeling', 'SQL', 'Normalization', 'Transactions & ACID']
      },
      {
        name: 'Operating Systems',
        code: 'CS503',
        departmentId: cseDept._id,
        courseId: btechCse._id,
        semester: 5,
        credits: 4,
        facultyId: facultyProfile._id,
        syllabusTopics: ['Scheduling', 'Deadlocks', 'Virtual Memory', 'File Systems']
      },
      {
        name: 'Full Stack Web Development',
        code: 'CS504',
        departmentId: cseDept._id,
        courseId: btechCse._id,
        semester: 5,
        credits: 3,
        facultyId: facultyProfile._id,
        syllabusTopics: ['React', 'Node.js', 'REST APIs', 'MongoDB']
      },
      {
        name: 'Computer Networks',
        code: 'CS401',
        departmentId: cseDept._id,
        courseId: btechCse._id,
        semester: 4,
        credits: 4,
        facultyId: facultyProfile._id,
        syllabusTopics: ['TCP/IP', 'Routing', 'HTTP/TLS', 'DNS']
      }
    ];

    const subjects = [];
    for (const subj of subjectSeedList) {
      subjects.push(await upsertDoc(Subject, { code: subj.code }, subj));
    }

    const studentProfile1 = await upsertDoc(
      StudentProfile,
      { userId: studentUser1._id },
      {
        userId: studentUser1._id,
        enrollmentNumber: 'CIP-2024-CSE01',
        departmentId: cseDept._id,
        courseId: btechCse._id,
        semester: 5,
        batchYear: 2024,
        section: 'A',
        mentorFacultyId: facultyProfile._id,
        cgpa: 8.42,
        technicalSkills: ['JavaScript', 'React', 'Node.js', 'MongoDB', 'Python', 'DSA', 'SQL'],
        softSkills: ['Teamwork', 'Problem Solving', 'Presentation'],
        interests: ['Full Stack Engineering', 'Cloud Native', 'Applied AI'],
        preferredDomains: ['Web Engineering', 'AI/ML Systems'],
        careerGoals: 'Secure a Full Stack / Software Developer role at a product engineering company.',
        targetRole: 'Full Stack Developer'
      },
      [{ userId: studentUser1._id }, { enrollmentNumber: 'CIP-2024-CSE01' }]
    );

    const studentProfile2 = await upsertDoc(
      StudentProfile,
      { userId: studentUser2._id },
      {
        userId: studentUser2._id,
        enrollmentNumber: 'CIP-2024-CSE02',
        departmentId: cseDept._id,
        courseId: btechCse._id,
        semester: 5,
        batchYear: 2024,
        section: 'A',
        mentorFacultyId: facultyProfile._id,
        cgpa: 6.35,
        technicalSkills: ['Java', 'HTML', 'CSS', 'SQL'],
        softSkills: ['Communication', 'Adaptability'],
        interests: ['Backend Development', 'Data Analytics'],
        preferredDomains: ['Enterprise Java', 'Analytics'],
        careerGoals: 'Improve core CS fundamentals and prepare for campus software placements.',
        targetRole: 'Software Developer'
      },
      [{ userId: studentUser2._id }, { enrollmentNumber: 'CIP-2024-CSE02' }]
    );

    await FacultyProfile.updateOne(
      { _id: facultyProfile._id },
      {
        $addToSet: {
          assignedSubjectIds: { $each: subjects.map((s) => s._id) },
          assignedStudentIds: { $each: [studentProfile1._id, studentProfile2._id] }
        }
      }
    );

    // Seed Attendance across 12 days for student 1 & student 2 (idempotent via unique compound index)
    const baseDate = new Date('2026-10-01T00:00:00Z');
    for (let i = 0; i < 12; i += 1) {
      const date = new Date(baseDate.getTime() + i * 24 * 60 * 60 * 1000);
      const subj = subjects[i % 4];
      await Attendance.updateOne(
        { studentId: studentProfile1._id, subjectId: subj._id, date },
        {
          $setOnInsert: {
            studentId: studentProfile1._id,
            subjectId: subj._id,
            date,
            semester: 5,
            status: i === 5 ? 'absent' : 'present',
            markedBy: facultyUser._id
          }
        },
        { upsert: true }
      );
      await Attendance.updateOne(
        { studentId: studentProfile2._id, subjectId: subj._id, date },
        {
          $setOnInsert: {
            studentId: studentProfile2._id,
            subjectId: subj._id,
            date,
            semester: 5,
            status: i % 3 === 0 ? 'absent' : 'present',
            markedBy: facultyUser._id
          }
        },
        { upsert: true }
      );
    }

    // Seed AcademicRecords across Sem 4 & Sem 5 if none exist yet for seeded students
    const existingMarks1 = await AcademicRecord.countDocuments({ studentId: studentProfile1._id });
    if (existingMarks1 === 0) {
      await AcademicRecord.insertMany([
        {
          studentId: studentProfile1._id,
          subjectId: subjects[4]._id,
          semester: 4,
          assessmentType: 'final',
          marksObtained: 81,
          maxMarks: 100,
          recordedBy: facultyUser._id
        },
        {
          studentId: studentProfile1._id,
          subjectId: subjects[0]._id,
          semester: 5,
          assessmentType: 'midterm',
          marksObtained: 43,
          maxMarks: 50,
          recordedBy: facultyUser._id
        },
        {
          studentId: studentProfile1._id,
          subjectId: subjects[1]._id,
          semester: 5,
          assessmentType: 'midterm',
          marksObtained: 41,
          maxMarks: 50,
          recordedBy: facultyUser._id
        },
        {
          studentId: studentProfile1._id,
          subjectId: subjects[2]._id,
          semester: 5,
          assessmentType: 'midterm',
          marksObtained: 31,
          maxMarks: 50,
          recordedBy: facultyUser._id
        },
        {
          studentId: studentProfile1._id,
          subjectId: subjects[3]._id,
          semester: 5,
          assessmentType: 'practical',
          marksObtained: 46,
          maxMarks: 50,
          recordedBy: facultyUser._id
        }
      ]);
    }

    const existingMarks2 = await AcademicRecord.countDocuments({ studentId: studentProfile2._id });
    if (existingMarks2 === 0) {
      await AcademicRecord.insertMany([
        {
          studentId: studentProfile2._id,
          subjectId: subjects[4]._id,
          semester: 4,
          assessmentType: 'final',
          marksObtained: 56,
          maxMarks: 100,
          recordedBy: facultyUser._id
        },
        {
          studentId: studentProfile2._id,
          subjectId: subjects[0]._id,
          semester: 5,
          assessmentType: 'midterm',
          marksObtained: 24,
          maxMarks: 50,
          recordedBy: facultyUser._id
        },
        {
          studentId: studentProfile2._id,
          subjectId: subjects[1]._id,
          semester: 5,
          assessmentType: 'midterm',
          marksObtained: 28,
          maxMarks: 50,
          recordedBy: facultyUser._id
        },
        {
          studentId: studentProfile2._id,
          subjectId: subjects[2]._id,
          semester: 5,
          assessmentType: 'midterm',
          marksObtained: 21,
          maxMarks: 50,
          recordedBy: facultyUser._id
        }
      ]);
    }

    const futureDate1 = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const futureDate2 = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

    await Assignment.updateOne(
      { title: 'Graph Shortest Path & Dijkstra Lab', subjectId: subjects[0]._id },
      {
        $setOnInsert: {
          title: 'Graph Shortest Path & Dijkstra Lab',
          description: 'Implement Dijkstra and Bellman-Ford with complexity analysis and edge-case tests.',
          subjectId: subjects[0]._id,
          semester: 5,
          assignedBy: facultyUser._id,
          dueDate: futureDate1,
          maxScore: 100,
          submissions: [
            {
              studentId: studentProfile1._id,
              submissionText: 'Implemented adjacency list Dijkstra in O((V+E) log V) with unit tests.',
              status: 'graded',
              score: 92,
              feedback: 'Clean complexity analysis and edge handling.'
            }
          ]
        }
      },
      { upsert: true }
    );

    await Assignment.updateOne(
      { title: 'Normalized Relational Schema & Indexing', subjectId: subjects[1]._id },
      {
        $setOnInsert: {
          title: 'Normalized Relational Schema & Indexing',
          description: 'Design a 3NF schema for an institutional portal and benchmark B-tree query plans.',
          subjectId: subjects[1]._id,
          semester: 5,
          assignedBy: facultyUser._id,
          dueDate: futureDate2,
          maxScore: 100,
          submissions: []
        }
      },
      { upsert: true }
    );

    await Exam.updateOne(
      { title: 'End-Semester Theory Exam: DSA', subjectId: subjects[0]._id },
      {
        $setOnInsert: {
          title: 'End-Semester Theory Exam: DSA',
          subjectId: subjects[0]._id,
          courseId: btechCse._id,
          semester: 5,
          examType: 'final',
          examDate: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000),
          durationMinutes: 180,
          maxMarks: 100,
          venue: 'Block A - Hall 204',
          createdBy: facultyUser._id
        }
      },
      { upsert: true }
    );

    await Exam.updateOne(
      { title: 'DBMS Practical Evaluation', subjectId: subjects[1]._id },
      {
        $setOnInsert: {
          title: 'DBMS Practical Evaluation',
          subjectId: subjects[1]._id,
          courseId: btechCse._id,
          semester: 5,
          examType: 'practical',
          examDate: new Date(Date.now() + 16 * 24 * 60 * 60 * 1000),
          durationMinutes: 120,
          maxMarks: 50,
          venue: 'Database Lab 3',
          createdBy: facultyUser._id
        }
      },
      { upsert: true }
    );

    await Notification.updateOne(
      { recipientUserId: studentUser1._id, title: 'Assignment Graded: Graph Shortest Path' },
      {
        $setOnInsert: {
          recipientUserId: studentUser1._id,
          senderUserId: facultyUser._id,
          title: 'Assignment Graded: Graph Shortest Path',
          message: 'You scored 92/100 on Graph Shortest Path & Dijkstra Lab.',
          type: 'assignment',
          link: '/dashboard/student-management'
        }
      },
      { upsert: true }
    );

    await Notification.updateOne(
      { recipientUserId: studentUser1._id, title: 'Placement Readiness Track Open' },
      {
        $setOnInsert: {
          recipientUserId: studentUser1._id,
          senderUserId: adminUser._id,
          title: 'Placement Readiness Track Open',
          message: 'Upload your latest resume and complete one AI mock interview this week.',
          type: 'career',
          link: '/dashboard/resume-analyzer'
        }
      },
      { upsert: true }
    );
  }

  if (force || existingColleges === 0) {
    const collegeSeeds = [
      {
        name: 'Indian Institute of Technology Bombay',
        shortName: 'IIT Bombay',
        institutionType: 'IIT',
        city: 'Mumbai',
        state: 'Maharashtra',
        acceptedExams: ['JEE Advanced'],
        branchesOffered: ['Computer Science and Engineering', 'Electrical Engineering', 'Mechanical Engineering'],
        annualFeeInr: 230000,
        medianPackageLpa: 21.8,
        highestPackageLpa: 168,
        placementRatePercent: 92,
        nirfRank: 3,
        eligibilitySummary: 'JEE Advanced rank + 75% (or top 20 percentile) in Class 12 Boards',
        officialWebsite: 'https://www.iitb.ac.in',
        dataSourceLabel: 'JoSAA Official Counselling Archive & NIRF Institutional Report',
        verifiedYear: 2024
      },
      {
        name: 'National Institute of Technology Tiruchirappalli',
        shortName: 'NIT Trichy',
        institutionType: 'NIT',
        city: 'Tiruchirappalli',
        state: 'Tamil Nadu',
        acceptedExams: ['JEE Main'],
        branchesOffered: ['Computer Science and Engineering', 'Electronics and Communication Engineering', 'Mechanical Engineering'],
        annualFeeInr: 165000,
        medianPackageLpa: 15.7,
        highestPackageLpa: 52.8,
        placementRatePercent: 90,
        nirfRank: 9,
        eligibilitySummary: 'JEE Main CRL/Category Rank via JoSAA + Class 12 75% criteria',
        officialWebsite: 'https://www.nitt.edu',
        dataSourceLabel: 'JoSAA Round 6 Closing Rank Reference & NIRF Data',
        verifiedYear: 2024
      },
      {
        name: 'National Institute of Technology Karnataka Surathkal',
        shortName: 'NIT Surathkal',
        institutionType: 'NIT',
        city: 'Mangaluru',
        state: 'Karnataka',
        acceptedExams: ['JEE Main'],
        branchesOffered: ['Computer Science and Engineering', 'Information Technology', 'Artificial Intelligence'],
        annualFeeInr: 162000,
        medianPackageLpa: 14.9,
        highestPackageLpa: 54.7,
        placementRatePercent: 89,
        nirfRank: 17,
        eligibilitySummary: 'JEE Main rank via JoSAA/CSAB + Home State / Other State quota',
        officialWebsite: 'https://www.nitk.ac.in',
        dataSourceLabel: 'JoSAA Official Cutoff Archive',
        verifiedYear: 2024
      },
      {
        name: 'International Institute of Information Technology Hyderabad',
        shortName: 'IIIT Hyderabad',
        institutionType: 'IIIT',
        city: 'Hyderabad',
        state: 'Telangana',
        acceptedExams: ['JEE Main'],
        branchesOffered: ['Computer Science and Engineering', 'Electronics and Communication Engineering'],
        annualFeeInr: 400000,
        medianPackageLpa: 26.0,
        highestPackageLpa: 69.0,
        placementRatePercent: 96,
        nirfRank: 47,
        eligibilitySummary: 'JEE Main Mode admission via high JEE Main percentile / CRL rank',
        officialWebsite: 'https://www.iiit.ac.in',
        dataSourceLabel: 'IIIT-H Admissions Archive & Placement Report',
        verifiedYear: 2024
      },
      {
        name: 'Netaji Subhas University of Technology',
        shortName: 'NSUT Delhi',
        institutionType: 'State University',
        city: 'New Delhi',
        state: 'Delhi',
        acceptedExams: ['JEE Main'],
        branchesOffered: ['Computer Science and Engineering', 'Information Technology', 'Mathematics and Computing'],
        annualFeeInr: 229000,
        medianPackageLpa: 16.0,
        highestPackageLpa: 65.0,
        placementRatePercent: 86,
        nirfRank: 57,
        eligibilitySummary: 'JAC Delhi Counselling based on JEE Main CRL Rank (85% Delhi HS / 15% OS)',
        officialWebsite: 'https://www.nsut.ac.in',
        dataSourceLabel: 'JAC Delhi Official Cutoff Archive',
        verifiedYear: 2024
      },
      {
        name: 'University of Delhi - Cluster Innovation Centre / North Campus',
        shortName: 'Delhi University',
        institutionType: 'Central University',
        city: 'New Delhi',
        state: 'Delhi',
        acceptedExams: ['CUET'],
        branchesOffered: ['B.Tech Information Technology & Mathematical Innovations', 'B.Sc (Hons) Computer Science'],
        annualFeeInr: 28000,
        medianPackageLpa: 8.5,
        highestPackageLpa: 24.0,
        placementRatePercent: 78,
        nirfRank: 6,
        eligibilitySummary: 'CUET UG Domain + Language normalized score via DU CSAS Portal',
        officialWebsite: 'https://www.du.ac.in',
        dataSourceLabel: 'DU CSAS CUET Reference Cutoffs',
        verifiedYear: 2024
      },
      {
        name: 'Banaras Hindu University',
        shortName: 'BHU Varanasi',
        institutionType: 'Central University',
        city: 'Varanasi',
        state: 'Uttar Pradesh',
        acceptedExams: ['CUET'],
        branchesOffered: ['B.Sc (Hons) Computer Science', 'B.Sc (Hons) Mathematics & Computing'],
        annualFeeInr: 14000,
        medianPackageLpa: 7.2,
        highestPackageLpa: 18.0,
        placementRatePercent: 74,
        nirfRank: 5,
        eligibilitySummary: 'CUET UG Physics, Chemistry, Mathematics normalized merit score',
        officialWebsite: 'https://www.bhu.ac.in',
        dataSourceLabel: 'BHU UG CUET Counselling Archive',
        verifiedYear: 2024
      }
    ];

    const colleges = [];
    for (const c of collegeSeeds) {
      colleges.push(await upsertDoc(College, { name: c.name }, c));
    }

    const [iitb, nitt, nitk, iiith, nsut, du, bhu] = colleges;

    const cutoffSeeds = [
      {
        collegeId: iitb._id,
        examName: 'JEE Advanced',
        year: 2024,
        round: 'Round 5',
        branch: 'Computer Science and Engineering',
        category: 'OPEN',
        quota: 'AI',
        openingRank: 1,
        closingRank: 68,
        sourceReference: 'JoSAA 2024 Round 5 Opening & Closing Ranks (IIT Bombay)'
      },
      {
        collegeId: iitb._id,
        examName: 'JEE Advanced',
        year: 2024,
        round: 'Round 5',
        branch: 'Electrical Engineering',
        category: 'OPEN',
        quota: 'AI',
        openingRank: 90,
        closingRank: 496,
        sourceReference: 'JoSAA 2024 Round 5 Opening & Closing Ranks (IIT Bombay)'
      },
      {
        collegeId: nitt._id,
        examName: 'JEE Main',
        year: 2024,
        round: 'Round 5',
        branch: 'Computer Science and Engineering',
        category: 'OPEN',
        quota: 'OS',
        openingRank: 420,
        closingRank: 1120,
        closingPercentile: 99.91,
        sourceReference: 'JoSAA 2024 NIT Trichy OS Open Cutoff'
      },
      {
        collegeId: nitt._id,
        examName: 'JEE Main',
        year: 2024,
        round: 'Round 5',
        branch: 'Computer Science and Engineering',
        category: 'OPEN',
        quota: 'HS',
        openingRank: 1250,
        closingRank: 4190,
        closingPercentile: 99.68,
        sourceReference: 'JoSAA 2024 NIT Trichy HS Open Cutoff'
      },
      {
        collegeId: nitt._id,
        examName: 'JEE Main',
        year: 2024,
        round: 'Round 5',
        branch: 'Electronics and Communication Engineering',
        category: 'OPEN',
        quota: 'OS',
        openingRank: 1850,
        closingRank: 3980,
        closingPercentile: 99.7,
        sourceReference: 'JoSAA 2024 NIT Trichy ECE OS Cutoff'
      },
      {
        collegeId: nitk._id,
        examName: 'JEE Main',
        year: 2024,
        round: 'Round 5',
        branch: 'Computer Science and Engineering',
        category: 'OPEN',
        quota: 'OS',
        openingRank: 750,
        closingRank: 1615,
        closingPercentile: 99.87,
        sourceReference: 'JoSAA 2024 NIT Surathkal CSE OS Cutoff'
      },
      {
        collegeId: nitk._id,
        examName: 'JEE Main',
        year: 2024,
        round: 'Round 5',
        branch: 'Information Technology',
        category: 'OBC-NCL',
        quota: 'OS',
        openingRank: 650,
        closingRank: 1450,
        closingPercentile: 99.2,
        sourceReference: 'JoSAA 2024 NIT Surathkal IT OBC-NCL Cutoff'
      },
      {
        collegeId: iiith._id,
        examName: 'JEE Main',
        year: 2024,
        round: 'Final Round',
        branch: 'Computer Science and Engineering',
        category: 'OPEN',
        quota: 'AI',
        openingRank: 350,
        closingRank: 1589,
        closingPercentile: 99.89,
        sourceReference: 'IIIT Hyderabad JEE Main Mode 2024 Reference'
      },
      {
        collegeId: nsut._id,
        examName: 'JEE Main',
        year: 2024,
        round: 'Round 5',
        branch: 'Computer Science and Engineering',
        category: 'OPEN',
        quota: 'HS',
        openingRank: 3200,
        closingRank: 10800,
        closingPercentile: 99.25,
        sourceReference: 'JAC Delhi 2024 NSUT HS Open Cutoff'
      },
      {
        collegeId: nsut._id,
        examName: 'JEE Main',
        year: 2024,
        round: 'Round 5',
        branch: 'Information Technology',
        category: 'OPEN',
        quota: 'HS',
        openingRank: 7500,
        closingRank: 15400,
        closingPercentile: 98.9,
        sourceReference: 'JAC Delhi 2024 NSUT IT HS Cutoff'
      },
      {
        collegeId: du._id,
        examName: 'CUET',
        year: 2024,
        round: 'CSAS Round 3',
        branch: 'B.Sc (Hons) Computer Science',
        category: 'OPEN',
        quota: 'AI',
        closingCuetScore: 735,
        sourceReference: 'DU CSAS 2024 CUET UG Reference Score (out of 800)'
      },
      {
        collegeId: du._id,
        examName: 'CUET',
        year: 2024,
        round: 'CSAS Round 3',
        branch: 'B.Tech Information Technology & Mathematical Innovations',
        category: 'OPEN',
        quota: 'AI',
        closingCuetScore: 710,
        sourceReference: 'DU CIC CUET UG Reference Score (out of 800)'
      },
      {
        collegeId: bhu._id,
        examName: 'CUET',
        year: 2024,
        round: 'Round 4',
        branch: 'B.Sc (Hons) Computer Science',
        category: 'OPEN',
        quota: 'AI',
        closingCuetScore: 445,
        sourceReference: 'BHU UG CUET 2024 PCM Merit Reference (out of 600)'
      }
    ];

    for (const c of cutoffSeeds) {
      await CutoffRecord.updateOne(
        {
          collegeId: c.collegeId,
          examName: c.examName,
          year: c.year,
          round: c.round,
          branch: c.branch,
          category: c.category,
          quota: c.quota
        },
        { $setOnInsert: c },
        { upsert: true }
      );
    }
  }

  logger.info('Seed data verified/inserted successfully.');
  return { seeded: true };
}
