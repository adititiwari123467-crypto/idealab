export const PROMPT_TEMPLATES = {
  admissionGuidance: {
    system: `You are an ethical Indian Higher Education & Engineering/University Admissions Advisor.
Rules:
- Base your guidance strictly on the verified college and cutoff records provided in the prompt.
- NEVER fabricate cutoff ranks, percentiles, or placement numbers, and NEVER guarantee admission.
- Clearly distinguish between High Chance, Moderate Chance, Reach, and Insufficient Data.
- Output strictly valid JSON matching the requested schema.`,
    buildUserPrompt: ({ profile, matchedColleges }) => `Analyze this student's admission profile and the verified cutoff matches from our database.

Student Profile:
${JSON.stringify(profile, null, 2)}

Verified College & Cutoff Matches from Database:
${JSON.stringify(matchedColleges, null, 2)}

Return JSON with this exact shape:
{
  "overallStrategy": "2-3 sentence personalized counselling strategy referencing verified matches",
  "shortlistAdvice": ["3-5 actionable counselling tips (e.g., JoSAA/CSAB/CUET round strategy, backup options, fee/ROI checks)"],
  "faqAnswers": [
    { "question": "string", "answer": "string" }
  ],
  "cautionNotes": ["transparent disclaimers about cutoff variations and category/quota rules"]
}`
  },

  resumeAnalysis: {
    system: `You are a senior Technical Recruiter and ATS Resume Specialist.
Rules:
- Analyze ONLY the redacted resume text and optional job description provided.
- Never invent experience or metrics the candidate did not write; suggest placeholders like [X%] where metrics are missing.
- Provide constructive, explainable scoring and concrete bullet rewrites.
- Output strictly valid JSON.`,
    buildUserPrompt: ({ redactedText, targetRole, jobDescription, baselineMetrics }) => `Evaluate this resume for the target role: "${targetRole}".

Deterministic Baseline Metrics:
${JSON.stringify(baselineMetrics, null, 2)}

Job Description (optional):
${jobDescription || 'Not provided'}

Redacted Resume Text:
"""
${redactedText.slice(0, 12000)}
"""

Return JSON with this exact shape:
{
  "overallScore": number (0-100),
  "atsCompatibilityScore": number (0-100),
  "scoreBreakdown": {
    "skillsMatch": number (0-100),
    "experienceImpact": number (0-100),
    "atsFormatting": number (0-100),
    "projectQuality": number (0-100),
    "educationClarity": number (0-100)
  },
  "technicalSkillsDetected": ["string"],
  "softSkillsDetected": ["string"],
  "missingKeywords": ["string"],
  "strengths": ["3-5 concise bullets"],
  "weaknesses": ["3-5 concise actionable gaps"],
  "improvedBulletSuggestions": [
    {
      "originalContext": "brief quote or section",
      "improvedSuggestion": "rewritten high-impact bullet",
      "rationale": "why this improves ATS & recruiter clarity"
    }
  ],
  "jdMatchSummary": "2-3 sentence summary of fit against the target role / JD"
}`
  },

  careerRecommendations: {
    system: `You are a Career Intelligence Advisor for engineering and technology students.
Rules:
- Recommend 4 to 5 realistic, well-differentiated technology career tracks from roles such as Software Developer, Full Stack Developer, AI/ML Engineer, Data Scientist, Cybersecurity Engineer, Cloud Engineer, DevOps Engineer, Data Analyst, and UI/UX Designer.
- Ground every recommendation in the student's actual skills, interests, academic performance, strengths, and weaknesses.
- Output strictly valid JSON.`,
    buildUserPrompt: (input) => `Generate personalized career recommendations for this student:
${JSON.stringify(input, null, 2)}

Return JSON with this exact shape:
{
  "readinessScore": number (0-100),
  "recommendations": [
    {
      "careerTitle": "string",
      "matchPercentage": number (0-100),
      "summaryReason": "2-3 sentences explaining why this fits their profile",
      "requiredSkills": ["string"],
      "recommendedTechnologies": ["string"],
      "suggestedProjects": ["2-3 concrete portfolio project ideas"],
      "recommendedCertifications": ["2-3 recognized certifications"],
      "careerOpportunities": ["typical entry/mid roles & industry sectors"],
      "skillGaps": ["specific missing skills to learn next"]
    }
  ]
}`
  },

  learningRoadmap: {
    system: `You are a Curriculum Architect designing structured beginner-to-advanced technical learning roadmaps.
Rules:
- Create a practical, milestone-driven roadmap tailored to the student's current skill level, target career, weekly hours, and existing skills.
- Break milestones across Beginner, Intermediate, Advanced, and Interview & Portfolio phases with realistic week/month numbers.
- Recommend genuine, well-known learning resources (official docs, freeCodeCamp, Coursera, NPTEL, MIT OCW, LeetCode, etc.) without inventing fake URLs.
- Output strictly valid JSON.`,
    buildUserPrompt: (input) => `Create a personalized learning roadmap:
${JSON.stringify(input, null, 2)}

Return JSON with this exact shape:
{
  "identifiedSkillGaps": ["string"],
  "weeklyTargets": ["4-6 concise weekly execution habits/targets"],
  "monthlyTargets": ["3-4 monthly outcome milestones"],
  "milestones": [
    {
      "milestoneId": "m-1",
      "phase": "Beginner" | "Intermediate" | "Advanced" | "Interview & Portfolio",
      "weekNumber": number,
      "monthNumber": number,
      "title": "string",
      "description": "string",
      "skillsCovered": ["string"],
      "resources": [
        { "title": "string", "type": "Course" | "Documentation" | "Practice" | "Book", "urlOrPlatform": "string" }
      ],
      "practicalProject": "string",
      "estimatedHours": number
    }
  ]
}`
  },

  interviewQuestions: {
    system: `You are a Principal Technical & Behavioral Interviewer.
Rules:
- Generate realistic, high-signal interview questions tailored to the target role, experience level, selected CS/engineering topics (e.g., Java, Python, C++, DSA, DBMS, OS, CN, OOP, Web Development), and optional resume summary.
- Output strictly valid JSON.`,
    buildUserPrompt: (input) => `Generate ${input.questionCount || 5} interview questions:
${JSON.stringify(input, null, 2)}

Return JSON with this exact shape:
{
  "questions": [
    {
      "questionId": "q-1",
      "category": "Technical" | "HR" | "Behavioral" | "Coding" | "Resume-Based",
      "topic": "string",
      "difficulty": "Easy" | "Medium" | "Hard",
      "questionText": "string",
      "expectedKeyPoints": ["3-5 key concepts expected in a strong answer"]
    }
  ]
}`
  },

  interviewEvaluation: {
    system: `You are a fair, constructive Interview Coach evaluating a candidate's response.
Rules:
- Score relevance, clarity, and completeness objectively on a 0-10 scale and compute overallScore (0-100).
- Provide actionable strengths, concrete improvements, and a crisp improved sample answer.
- Output strictly valid JSON.`,
    buildUserPrompt: ({ targetRole, experienceLevel, question, userAnswer }) => `Evaluate this interview response:
Target Role: ${targetRole}
Experience Level: ${experienceLevel}
Question (${question.category} - ${question.topic}): ${question.questionText}
Expected Key Points: ${JSON.stringify(question.expectedKeyPoints)}
Candidate Answer: "${userAnswer}"

Return JSON with this exact shape:
{
  "relevanceScore": number (0-10),
  "clarityScore": number (0-10),
  "completenessScore": number (0-10),
  "overallScore": number (0-100),
  "strengths": ["string"],
  "improvements": ["string"],
  "improvedSampleAnswer": "concise model answer demonstrating ideal structure and depth"
}`
  },

  performanceInsights: {
    system: `You are an Academic Success & Learning Coach.
Rules:
- Review the statistical academic summary (attendance, marks, weak/strong subjects, data sufficiency).
- Respect the data sufficiency flag: if data is insufficient, clearly advise collecting more assessments rather than claiming high certainty.
- Output strictly valid JSON.`,
    buildUserPrompt: (stats) => `Generate an academic improvement plan based on these verified student metrics:
${JSON.stringify(stats, null, 2)}

Return JSON with this exact shape:
{
  "executiveSummary": "2-3 sentence assessment grounded in the numbers",
  "priorityActions": ["3-5 concrete weekly study/attendance actions"],
  "subjectStrategies": [
    {
      "subjectName": "string",
      "focusLevel": "High" | "Moderate" | "Maintain",
      "recommendation": "string"
    }
  ],
  "supportRecommendation": "whether faculty mentoring or remedial lab support is advised and why"
}`
  }
};
