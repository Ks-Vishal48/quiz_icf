const express = require('express');
const path = require('path');
const db = require('./db');
const importer = require('./importer');

const app = express();
const PORT = 3000;

app.use(express.json());

// Seeding helper to make the app alive immediately
// Seeding helper to make the app alive immediately
async function seedDefaultData(fileMappings = []) {
  try {
    const allStudents = await db.students.getAll();
    if (allStudents.length === 0) {
      await db.students.create('student', 'Test Student', '123', 'Information Technology');
      console.log('Seeded default student (student/123)');
    }

    let allExams = await db.exams.getAll();
    const hasOldExams = allExams.some(e => e.title === 'Computer Hardware Essentials');
    if (hasOldExams) {
      console.log('Detected old 3-exam templates. Migrating to 8 file-based quizzes...');
      for (const exam of allExams) {
        await db.exams.delete(exam.id);
      }
      allExams = []; // Reset list to trigger seeding
    }

    if (allExams.length === 0) {
      console.log('Seeding default exams from imported questions...');
      
      if (fileMappings && fileMappings.length > 0) {
        for (const mapping of fileMappings) {
          const { fileName, questionIds } = mapping;
          if (questionIds.length === 0) continue;

          let title = '';
          let desc = '';
          let duration = 20;
          let difficulty = 'Medium';

          if (fileName.includes('hardware1')) {
            title = 'Hardware Quiz - Set 1';
            desc = 'Evaluation covering CPU operations, RAM concepts, secondary storage, and hertz units.';
            duration = 15;
            difficulty = 'Easy';
          } else if (fileName.includes('hardware2')) {
            title = 'Hardware Quiz - Set 2';
            desc = 'Assessment on CPU performance cores, memory access speeds (SRAM/DRAM), UEFI/BIOS, and SSD latency.';
            duration = 15;
            difficulty = 'Easy';
          } else if (fileName.includes('net1')) {
            title = 'Networking Essentials - Part 1';
            desc = 'Covers basic local area networks (LAN), hub and switch operations, OSI layer assignments, and collision domains.';
            duration = 20;
            difficulty = 'Easy';
          } else if (fileName.includes('net2')) {
            title = 'Networking Essentials - Part 2';
            desc = 'Topics include network topologies, IP addressing ranges, subnets, routers, gateways, and transport layer protocols.';
            duration = 25;
            difficulty = 'Medium';
          } else if (fileName.includes('net3')) {
            title = 'Networking Essentials - Part 3';
            desc = 'Advanced networking test covering DHCP operations, DNS resolution, fiber optics, packet headers, and network diagnostics.';
            duration = 25;
            difficulty = 'Difficult';
          } else if (fileName.includes('net4')) {
            title = 'Networking Essentials - Part 4';
            desc = 'Comprehensive networking review on firewalls, network address translation (NAT), wireless channels, and server configurations.';
            duration = 25;
            difficulty = 'Difficult';
          } else if (fileName.includes('rly_app1') || fileName.includes('rlyapp1')) {
            title = 'Railway Applications - Vol 1';
            desc = 'Testing general awareness of Indian Railways digital platforms (e-Office, HRMS, IPAS, UMID, IREPS, GeM).';
            duration = 30;
            difficulty = 'Medium';
          } else if (fileName.includes('rlyapp2') || fileName.includes('rly_app2')) {
            title = 'Railway Applications - Vol 2';
            desc = 'Evaluation on advanced digital platform integrations in Indian Railways (FMM, UDM, SPARROW, ANUBHAV, CPGRAMS).';
            duration = 30;
            difficulty = 'Medium';
          } else {
            title = fileName.replace('.txt', '').replace('Quiz_', '').replace('_', ' ');
            desc = `Evaluation quiz compiled from raw database file: ${fileName}`;
          }

          // Duplicate safety check
          const existingExams = await db.exams.getAll();
          if (existingExams.some(e => e.title === title)) {
            console.log(`Exam "${title}" already exists, skipping creation.`);
            continue;
          }

          await db.exams.create(title, desc, duration, difficulty, 50, questionIds);
          console.log(`Created Exam: "${title}" (${questionIds.length} questions, Difficulty: ${difficulty}, Pass Mark: 50%)`);
        }
      } else {
        const hwQuestions = await db.questions.getRandomFromTopic('Familiarity with Personal Computer Specs', 10);
        if (hwQuestions.length > 0) {
          await db.exams.create(
            'Computer Hardware Essentials',
            'Practice quiz covering CPU, RAM, BIOS, SSD vs HDD, and secondary storage concepts.',
            15,
            'Easy',
            50,
            hwQuestions.map(q => q.id)
          );
        }

        const netQuestions = await db.questions.getRandomFromTopic('Basic Local Area Networks: Servers, Hubs, Switches', 15);
        if (netQuestions.length > 0) {
          await db.exams.create(
            'Local Area Networks & Switching',
            'Assessment on LAN networking devices, Hubs vs Switches, and OSI Layer-1 & Layer-2 concepts.',
            20,
            'Medium',
            50,
            netQuestions.map(q => q.id)
          );
        }

        const rlyQuestions = await db.questions.getRandomFromTopic('General awareness of Indian Railways digital platforms', 15);
        if (rlyQuestions.length > 0) {
          await db.exams.create(
            'Indian Railways Digital Platforms',
            'General awareness quiz on HRMS, e-Office, IPAS, SPARROW, UMID, RESS, and other digital railway portals.',
            20,
            'Medium',
            50,
            rlyQuestions.map(q => q.id)
          );
        }
      }
      
      console.log('Default exams seeded successfully.');
    }
  } catch (err) {
    console.error('Error seeding default data:', err.message);
  }
}

// --- API ROUTES ---

// Diagnostics Route
app.get('/api/diagnose', async (req, res) => {
  const fs = require('fs');
  const path = require('path');
  const diagnostics = {
    timestamp: new Date().toISOString(),
    __dirname: __dirname,
    cwd: process.cwd()
  };

  try {
    diagnostics.varTask = fs.readdirSync('/var/task');
  } catch (err) {
    diagnostics.varTaskError = err.message;
  }

  try {
    diagnostics.varTaskQuestions = fs.readdirSync('/var/task/questions_source');
  } catch (err) {
    diagnostics.varTaskQuestionsError = err.message;
  }

  try {
    const allExams = await db.exams.getAll();
    diagnostics.examsCount = allExams.length;
    diagnostics.exams = allExams;
  } catch (err) {
    diagnostics.examsError = err.message;
  }

  res.json(diagnostics);
});

// Auth Route
app.post('/api/login', async (req, res) => {
  const { username, password, role } = req.body;

  if (!username || !password || !role) {
    return res.status(400).json({ error: 'Username, password, and role are required' });
  }

  try {
    if (role === 'admin') {
      const admin = await db.admins.getByUsername(username);
      if (admin && admin.password === password) {
        return res.json({
          user: {
            id: admin.id,
            username: admin.username,
            name: admin.name,
            role: 'admin'
          }
        });
      } else {
        return res.status(401).json({ error: 'Invalid admin credentials' });
      }
    } else if (role === 'student') {
      const student = await db.students.getByUsername(username);
      if (student && student.password === password) {
        return res.json({
          user: {
            id: student.id,
            username: student.username,
            name: student.name,
            department: student.department,
            role: 'student'
          }
        });
      } else {
        return res.status(401).json({ error: 'Invalid student credentials' });
      }
    } else {
      return res.status(400).json({ error: 'Invalid role' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Student Management (Admin Only)
app.get('/api/students', async (req, res) => {
  try {
    const list = await db.students.getAll();
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/students', async (req, res) => {
  const { username, name, password, department } = req.body;
  if (!username || !name || !password) {
    return res.status(400).json({ error: 'Username, Name, and Password are required' });
  }
  try {
    const id = await db.students.create(username, name, password, department);
    res.status(201).json({ id, username, name, department });
  } catch (err) {
    if (err.message.includes('UNIQUE constraint failed') || err.message.includes('Duplicate entry')) {
      res.status(400).json({ error: 'Username already exists' });
    } else {
      res.status(500).json({ error: err.message });
    }
  }
});

app.put('/api/students/:id', async (req, res) => {
  const { id } = req.params;
  const { username, name, password, department } = req.body;
  if (!username || !name || !password) {
    return res.status(400).json({ error: 'Username, Name, and Password are required' });
  }
  try {
    await db.students.update(parseInt(id), username, name, password, department);
    res.json({ message: 'Student updated successfully' });
  } catch (err) {
    if (err.message.includes('UNIQUE constraint failed') || err.message.includes('Duplicate entry')) {
      res.status(400).json({ error: 'Username already exists' });
    } else {
      res.status(500).json({ error: err.message });
    }
  }
});

app.delete('/api/students/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await db.students.delete(parseInt(id));
    res.json({ message: 'Student deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Question Database & Topic Listing (Admin Only)
app.get('/api/questions', async (req, res) => {
  try {
    const list = await db.questions.getAll();
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/topics', async (req, res) => {
  try {
    const list = await db.questions.getTopics();
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/questions/import', async (req, res) => {
  try {
    const count = await importer.importQuizFiles(true); // force = true
    res.json({ message: `Successfully reloaded ${count} questions from files.` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/questions', async (req, res) => {
  const { question, option_a, option_b, option_c, option_d, answer, topic, tips } = req.body;
  if (!question || !option_a || !option_b || !answer) {
    return res.status(400).json({ error: 'Question text, option A, option B, and correct answer are required' });
  }
  try {
    const id = await db.questions.insert({
      original_id: null,
      question: question.trim(),
      option_a: option_a.trim(),
      option_b: option_b.trim(),
      option_c: option_c ? option_c.trim() : '',
      option_d: option_d ? option_d.trim() : '',
      answer: answer.trim(),
      source: 'Custom Entry',
      status: 'active',
      tips: tips ? tips.trim() : '',
      topic: topic ? topic.trim() : 'Custom Questions',
      slno: null,
      difficulty_level: 0,
      hide_flag: 0
    });
    res.status(201).json({ id, question, topic });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Exams Management (Admin) and Taking (Students)
app.get('/api/exams', async (req, res) => {
  try {
    const list = await db.exams.getAll();
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/exams/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const exam = await db.exams.getById(parseInt(id));
    if (!exam) return res.status(404).json({ error: 'Exam not found' });
    res.json(exam);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/exams', async (req, res) => {
  const { title, description, duration_minutes, difficulty, pass_percentage, selection_mode, count, topic, question_ids } = req.body;
  if (!title || !duration_minutes) {
    return res.status(400).json({ error: 'Title and duration are required' });
  }

  try {
    let finalQuestionIds = [];
    if (selection_mode === 'auto') {
      const numQuestions = parseInt(count) || 10;
      const randomQuestions = await db.questions.getRandomFromTopic(topic, numQuestions);
      finalQuestionIds = randomQuestions.map(q => q.id);
    } else {
      finalQuestionIds = question_ids || [];
    }

    if (finalQuestionIds.length === 0) {
      return res.status(400).json({ error: 'Exams must contain at least one question' });
    }

    const finalDifficulty = difficulty || 'Medium';
    const finalPassPercentage = parseInt(pass_percentage) || 50;
    const examId = await db.exams.create(title, description, parseInt(duration_minutes), finalDifficulty, finalPassPercentage, finalQuestionIds);
    res.status(201).json({ id: examId, title, duration_minutes, difficulty: finalDifficulty, pass_percentage: finalPassPercentage, question_count: finalQuestionIds.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/exams/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await db.exams.delete(parseInt(id));
    res.json({ message: 'Exam deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Student Exam Taking API
app.post('/api/exams/:id/start', async (req, res) => {
  const examId = parseInt(req.params.id);
  const { student_id } = req.body;

  if (!student_id) {
    return res.status(400).json({ error: 'Student ID is required to start an exam' });
  }

  try {
    const exam = await db.exams.getById(examId);
    if (!exam) return res.status(404).json({ error: 'Exam not found' });

    const attemptId = await db.attempts.start(parseInt(student_id), examId);

    // Hide answers from questions payload to prevent client-side inspection cheating!
    const questionsWithoutAnswers = exam.questions.map(q => {
      return {
        id: q.id,
        question: q.question,
        option_a: q.option_a,
        option_b: q.option_b,
        option_c: q.option_c,
        option_d: q.option_d,
        topic: q.topic,
        tips: q.tips
      };
    });

    res.json({
      attempt_id: attemptId,
      exam: {
        id: exam.id,
        title: exam.title,
        description: exam.description,
        duration_minutes: exam.duration_minutes
      },
      questions: questionsWithoutAnswers
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/attempts/:id/submit', async (req, res) => {
  const attemptId = parseInt(req.params.id);
  const { answers } = req.body; // Array of { question_id, selected_option }

  if (!answers) {
    return res.status(400).json({ error: 'Answers payload is required' });
  }

  try {
    const result = await db.attempts.submit(attemptId, answers);
    res.json({
      message: 'Exam submitted successfully',
      score: result.score,
      total_questions: result.total
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Student Exam History
app.get('/api/attempts/student/:studentId', async (req, res) => {
  const studentId = parseInt(req.params.studentId);
  try {
    const list = await db.attempts.getStudentAttempts(studentId);
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Student & Admin Leaderboard
app.get('/api/exams/:id/leaderboard', async (req, res) => {
  const examId = parseInt(req.params.id);
  try {
    const list = await db.attempts.getExamLeaderboard(examId);
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin Analytics Attempts
app.get('/api/attempts', async (req, res) => {
  try {
    const list = await db.attempts.getAllAttempts();
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Detailed Review (Admin & Student)
app.get('/api/attempts/:id/review', async (req, res) => {
  const attemptId = parseInt(req.params.id);
  try {
    const review = await db.attempts.getDetailedReview(attemptId);
    if (!review) return res.status(404).json({ error: 'Attempt not found' });
    res.json(review);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- SERVING STATIC FRONTEND IN PRODUCTION ---
const clientDistPath = path.join(__dirname, 'client', 'dist');
app.use(express.static(clientDistPath));

app.get('*', (req, res, next) => {
  if (req.url.startsWith('/api')) {
    return next();
  }
  res.sendFile(path.join(clientDistPath, 'index.html'), (err) => {
    if (err) {
      res.status(200).send(`
        <html>
          <head>
            <title>ICF Quiz Portal</title>
            <style>
              body { font-family: sans-serif; text-align: center; padding: 50px; background: #0f0c1b; color: #fff; }
              a { color: #8b5cf6; }
            </style>
          </head>
          <body>
            <h1>ICF Quiz Portal Express Backend is Running!</h1>
            <p>React frontend dev server is running on <a href="http://localhost:5173" target="_blank">http://localhost:5173</a>.</p>
            <p>Please run the dev server or build the frontend with: <code>npm run build-client</code></p>
          </body>
        </html>
      `);
    }
  });
});

// Start Server
async function startServer() {
  await db.initDb();

  // Clean transition to 8-exam setup: if old exams or incomplete sets are found, force-re-import
  const allExams = await db.exams.getAll();
  const hasOldExams = allExams.some(e => e.title === 'Computer Hardware Essentials');
  
  // If the user has duplicate or missing exams, clean them up to ensure exactly the 8 required exams are present
  const forceReload = hasOldExams || (allExams.length < 8) || new Set(allExams.map(e => e.title)).size < allExams.length;

  if (forceReload) {
    console.log('Clearing old/duplicate exams to ensure a clean 8-exam setup...');
    for (const exam of allExams) {
      await db.exams.delete(exam.id);
    }
  }

  const { fileMappings } = await importer.importQuizFiles(forceReload);
  await seedDefaultData(fileMappings);

  if (require.main === module) {
    app.listen(PORT, () => {
      console.log(`Server listening on port ${PORT}`);
    });
  }
}

if (require.main === module) {
  startServer().catch(err => {
    console.log('CRITICAL: Server failed to start:', err.message);
    process.exit(1);
  });
}

module.exports = app;
module.exports.startServer = startServer;
