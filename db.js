require('dotenv').config();
const path = require('path');
const fs = require('fs');

const dbType = (process.env.DB_TYPE || 'sqlite').trim().toLowerCase();
const isMySQL = dbType === 'mysql';

let sqliteDb = null;
let mysqlPool = null;

// Database initialization
async function initDb() {
  if (isMySQL) {
    const mysql = require('mysql2/promise');
    const host = (process.env.MYSQL_HOST || '127.0.0.1').trim();
    const port = parseInt(process.env.MYSQL_PORT) || 3306;
    const user = (process.env.MYSQL_USER || 'root').trim();
    const password = (process.env.MYSQL_PASSWORD || '').trim();
    const database = (process.env.MYSQL_DATABASE || 'exams').trim();

    console.log(`Connecting to MySQL server at ${host}:${port}...`);
    
    // TiDB Cloud Serverless requires SSL/TLS connection. 
    // We dynamically enable SSL if the host is a TiDB Cloud database.
    const sslConfig = host.includes('tidbcloud.com') ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined;
    
    // 1. First connect without selecting database to ensure database exists
    try {
      const conn = await mysql.createConnection({ host, port, user, password, ssl: sslConfig });
      await conn.query(`CREATE DATABASE IF NOT EXISTS \`${database}\``);
      await conn.end();
      console.log(`Verified/Created MySQL Database: "${database}"`);
    } catch (err) {
      console.error('Failed to verify/create MySQL database:', err.message);
      throw err;
    }

    // 2. Create the connection pool with database selected
    mysqlPool = mysql.createPool({
      host,
      port,
      user,
      password,
      database,
      ssl: sslConfig,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });

    // 3. Create tables in MySQL
    try {
      // Admins table
      await mysqlPool.query(`
        CREATE TABLE IF NOT EXISTS admins (
          id INT AUTO_INCREMENT PRIMARY KEY,
          username VARCHAR(100) UNIQUE NOT NULL,
          password VARCHAR(100) NOT NULL,
          name VARCHAR(100) NOT NULL
        )
      `);

      // Seed default admin if empty
      const [adminsCount] = await mysqlPool.query('SELECT COUNT(*) as count FROM admins');
      if (adminsCount[0].count === 0) {
        await mysqlPool.query('INSERT INTO admins (username, password, name) VALUES (?, ?, ?)', ['admin', 'admin123', 'Administrator']);
        console.log('Seeded default admin (admin/admin123) in MySQL');
      }

      // Students table
      await mysqlPool.query(`
        CREATE TABLE IF NOT EXISTS students (
          id INT AUTO_INCREMENT PRIMARY KEY,
          username VARCHAR(100) UNIQUE NOT NULL,
          name VARCHAR(100) NOT NULL,
          password VARCHAR(100) NOT NULL,
          department VARCHAR(100),
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Questions table
      await mysqlPool.query(`
        CREATE TABLE IF NOT EXISTS questions (
          id INT AUTO_INCREMENT PRIMARY KEY,
          original_id INT,
          question TEXT NOT NULL,
          option_a TEXT NOT NULL,
          option_b TEXT NOT NULL,
          option_c TEXT NOT NULL,
          option_d TEXT NOT NULL,
          answer TEXT NOT NULL,
          source VARCHAR(255),
          status VARCHAR(50),
          tips TEXT,
          topic VARCHAR(255),
          slno INT,
          difficulty_level INT,
          hide_flag INT
        )
      `);

      // Exams table
      await mysqlPool.query(`
        CREATE TABLE IF NOT EXISTS exams (
          id INT AUTO_INCREMENT PRIMARY KEY,
          title VARCHAR(255) NOT NULL,
          description TEXT,
          duration_minutes INT NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Exam Questions table
      await mysqlPool.query(`
        CREATE TABLE IF NOT EXISTS exam_questions (
          exam_id INT,
          question_id INT,
          PRIMARY KEY (exam_id, question_id),
          FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE,
          FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
        )
      `);

      // Student Exams (Attempts) table
      await mysqlPool.query(`
        CREATE TABLE IF NOT EXISTS student_exams (
          id INT AUTO_INCREMENT PRIMARY KEY,
          student_id INT NOT NULL,
          exam_id INT NOT NULL,
          score INT DEFAULT 0,
          total_questions INT DEFAULT 0,
          started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          completed_at TIMESTAMP NULL,
          status VARCHAR(50) DEFAULT 'started',
          FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
          FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE
        )
      `);

      // Student Answers table
      await mysqlPool.query(`
        CREATE TABLE IF NOT EXISTS student_answers (
          student_exam_id INT NOT NULL,
          question_id INT NOT NULL,
          selected_option VARCHAR(10),
          is_correct INT,
          PRIMARY KEY (student_exam_id, question_id),
          FOREIGN KEY (student_exam_id) REFERENCES student_exams(id) ON DELETE CASCADE,
          FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
        )
      `);

      // Safe DDL migration: add difficulty column to exams if not exists
      try {
        await mysqlPool.query("ALTER TABLE exams ADD COLUMN difficulty VARCHAR(50) DEFAULT 'Medium'");
        console.log('Verified difficulty column in MySQL exams table.');
      } catch (err) {
        // Ignore in case column already exists
      }

      // Safe DDL migration: add pass_percentage column to exams if not exists
      try {
        await mysqlPool.query("ALTER TABLE exams ADD COLUMN pass_percentage INT DEFAULT 50");
        console.log('Verified pass_percentage column in MySQL exams table.');
      } catch (err) {
        // Ignore in case column already exists
      }

      console.log('MySQL Database initialized successfully.');
    } catch (err) {
      console.error('Error creating MySQL tables:', err.message);
      throw err;
    }

  } else {
    // SQLite Fallback
    const { DatabaseSync } = require('node:sqlite');
    const dbPath = path.join(__dirname, 'quiz.db');
    sqliteDb = new DatabaseSync(dbPath);

    sqliteDb.exec(`
      CREATE TABLE IF NOT EXISTS admins (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        name TEXT NOT NULL
      )
    `);

    const adminCount = sqliteDb.prepare('SELECT COUNT(*) as count FROM admins').get().count;
    if (adminCount === 0) {
      sqliteDb.prepare('INSERT INTO admins (username, password, name) VALUES (?, ?, ?)').run('admin', 'admin123', 'Administrator');
      console.log('Seeded default admin (admin/admin123) in SQLite');
    }

    sqliteDb.exec(`
      CREATE TABLE IF NOT EXISTS students (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        password TEXT NOT NULL,
        department TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    sqliteDb.exec(`
      CREATE TABLE IF NOT EXISTS questions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        original_id INTEGER,
        question TEXT NOT NULL,
        option_a TEXT NOT NULL,
        option_b TEXT NOT NULL,
        option_c TEXT NOT NULL,
        option_d TEXT NOT NULL,
        answer TEXT NOT NULL,
        source TEXT,
        status TEXT,
        tips TEXT,
        topic TEXT,
        slno INTEGER,
        difficulty_level INTEGER,
        hide_flag INTEGER
      )
    `);

    sqliteDb.exec(`
      CREATE TABLE IF NOT EXISTS exams (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        description TEXT,
        duration_minutes INTEGER NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    sqliteDb.exec(`
      CREATE TABLE IF NOT EXISTS exam_questions (
        exam_id INTEGER,
        question_id INTEGER,
        PRIMARY KEY (exam_id, question_id),
        FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE,
        FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
      )
    `);

    sqliteDb.exec(`
      CREATE TABLE IF NOT EXISTS student_exams (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_id INTEGER NOT NULL,
        exam_id INTEGER NOT NULL,
        score INTEGER DEFAULT 0,
        total_questions INTEGER DEFAULT 0,
        started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        completed_at DATETIME,
        status TEXT DEFAULT 'started',
        FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
        FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE
      )
    `);

    sqliteDb.exec(`
      CREATE TABLE IF NOT EXISTS student_answers (
        student_exam_id INTEGER NOT NULL,
        question_id INTEGER NOT NULL,
        selected_option TEXT,
        is_correct INTEGER,
        PRIMARY KEY (student_exam_id, question_id),
        FOREIGN KEY (student_exam_id) REFERENCES student_exams(id) ON DELETE CASCADE,
        FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
      )
    `);

    // Safe DDL migration: add difficulty column to exams if not exists
    try {
      sqliteDb.exec("ALTER TABLE exams ADD COLUMN difficulty TEXT DEFAULT 'Medium'");
      console.log('Verified difficulty column in SQLite exams table.');
    } catch (err) {
      // Ignore in case column already exists
    }

    // Safe DDL migration: add pass_percentage column to exams if not exists
    try {
      sqliteDb.exec("ALTER TABLE exams ADD COLUMN pass_percentage INTEGER DEFAULT 50");
      console.log('Verified pass_percentage column in SQLite exams table.');
    } catch (err) {
      // Ignore in case column already exists
    }

    console.log('SQLite Database initialized successfully.');
  }
}

// Student CRUD
const students = {
  getAll: async () => {
    if (isMySQL) {
      const [rows] = await mysqlPool.query('SELECT id, username, name, password, department, created_at FROM students ORDER BY name ASC');
      return rows;
    } else {
      return sqliteDb.prepare('SELECT id, username, name, password, department, created_at FROM students ORDER BY name ASC').all();
    }
  },
  getById: async (id) => {
    if (isMySQL) {
      const [rows] = await mysqlPool.query('SELECT id, username, name, password, department, created_at FROM students WHERE id = ?', [id]);
      return rows[0] || null;
    } else {
      return sqliteDb.prepare('SELECT id, username, name, password, department, created_at FROM students WHERE id = ?').get(id) || null;
    }
  },
  getByUsername: async (username) => {
    if (isMySQL) {
      const [rows] = await mysqlPool.query('SELECT id, username, name, password, department FROM students WHERE username = ? OR name = ?', [username, username]);
      return rows[0] || null;
    } else {
      return sqliteDb.prepare('SELECT id, username, name, password, department FROM students WHERE username = ? OR name = ?').get(username, username) || null;
    }
  },
  create: async (username, name, password, department) => {
    if (isMySQL) {
      const [result] = await mysqlPool.query(
        'INSERT INTO students (username, name, password, department) VALUES (?, ?, ?, ?)',
        [username, name, password, department]
      );
      return result.insertId;
    } else {
      const stmt = sqliteDb.prepare('INSERT INTO students (username, name, password, department) VALUES (?, ?, ?, ?)');
      const result = stmt.run(username, name, password, department);
      return result.lastInsertRowid;
    }
  },
  update: async (id, username, name, password, department) => {
    if (isMySQL) {
      await mysqlPool.query(
        'UPDATE students SET username = ?, name = ?, password = ?, department = ? WHERE id = ?',
        [username, name, password, department, id]
      );
    } else {
      const stmt = sqliteDb.prepare('UPDATE students SET username = ?, name = ?, password = ?, department = ? WHERE id = ?');
      stmt.run(username, name, password, department, id);
    }
    return true;
  },
  delete: async (id) => {
    if (isMySQL) {
      await mysqlPool.query('DELETE FROM students WHERE id = ?', [id]);
    } else {
      const stmt = sqliteDb.prepare('DELETE FROM students WHERE id = ?');
      stmt.run(id);
    }
    return true;
  }
};

// Admin authentication queries
const admins = {
  getByUsername: async (username) => {
    if (isMySQL) {
      const [rows] = await mysqlPool.query('SELECT * FROM admins WHERE username = ?', [username]);
      return rows[0] || null;
    } else {
      return sqliteDb.prepare('SELECT * FROM admins WHERE username = ?').get(username) || null;
    }
  }
};

// Questions CRUD
const questions = {
  getAll: async () => {
    if (isMySQL) {
      const [rows] = await mysqlPool.query('SELECT * FROM questions');
      return rows;
    } else {
      return sqliteDb.prepare('SELECT * FROM questions').all();
    }
  },
  count: async () => {
    if (isMySQL) {
      const [rows] = await mysqlPool.query('SELECT COUNT(*) as count FROM questions');
      return rows[0].count;
    } else {
      return sqliteDb.prepare('SELECT COUNT(*) as count FROM questions').get().count;
    }
  },
  getTopics: async () => {
    if (isMySQL) {
      const [rows] = await mysqlPool.query('SELECT DISTINCT topic FROM questions WHERE topic IS NOT NULL AND topic != ""');
      return rows.map(r => r.topic);
    } else {
      return sqliteDb.prepare('SELECT DISTINCT topic FROM questions WHERE topic IS NOT NULL AND topic != ""').all().map(r => r.topic);
    }
  },
  getByTopic: async (topic) => {
    if (isMySQL) {
      const [rows] = await mysqlPool.query('SELECT * FROM questions WHERE topic = ?', [topic]);
      return rows;
    } else {
      return sqliteDb.prepare('SELECT * FROM questions WHERE topic = ?').all(topic);
    }
  },
  getRandomFromTopic: async (topic, limit) => {
    if (isMySQL) {
      if (topic === 'All' || !topic) {
        const [rows] = await mysqlPool.query('SELECT * FROM questions ORDER BY RAND() LIMIT ?', [limit]);
        return rows;
      }
      const [rows] = await mysqlPool.query('SELECT * FROM questions WHERE topic = ? ORDER BY RAND() LIMIT ?', [topic, limit]);
      return rows;
    } else {
      if (topic === 'All' || !topic) {
        return sqliteDb.prepare('SELECT * FROM questions ORDER BY RANDOM() LIMIT ?').all(limit);
      }
      return sqliteDb.prepare('SELECT * FROM questions WHERE topic = ? ORDER BY RANDOM() LIMIT ?').all(topic, limit);
    }
  },
  insert: async (q) => {
    if (isMySQL) {
      const [result] = await mysqlPool.query(`
        INSERT INTO questions (
          original_id, question, option_a, option_b, option_c, option_d, answer, source, status, tips, topic, slno, difficulty_level, hide_flag
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        q.original_id, q.question, q.option_a, q.option_b, q.option_c, q.option_d, q.answer, q.source, q.status, q.tips, q.topic, q.slno, q.difficulty_level, q.hide_flag
      ]);
      return result.insertId;
    } else {
      const stmt = sqliteDb.prepare(`
        INSERT INTO questions (
          original_id, question, option_a, option_b, option_c, option_d, answer, source, status, tips, topic, slno, difficulty_level, hide_flag
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const result = stmt.run(
        q.original_id, q.question, q.option_a, q.option_b, q.option_c, q.option_d, q.answer, q.source, q.status, q.tips, q.topic, q.slno, q.difficulty_level, q.hide_flag
      );
      return result.lastInsertRowid;
    }
  },
  insertBulk: async (questionsList) => {
    if (questionsList.length === 0) return [];
    if (isMySQL) {
      const values = questionsList.map(q => [
        q.original_id, q.question, q.option_a, q.option_b, q.option_c, q.option_d, q.answer, q.source, q.status, q.tips, q.topic, q.slno, q.difficulty_level, q.hide_flag
      ]);
      const [result] = await mysqlPool.query(`
        INSERT INTO questions (
          original_id, question, option_a, option_b, option_c, option_d, answer, source, status, tips, topic, slno, difficulty_level, hide_flag
        ) VALUES ?
      `, [values]);
      const startId = result.insertId;
      return questionsList.map((_, index) => startId + index);
    } else {
      sqliteDb.exec('BEGIN TRANSACTION');
      try {
        const stmt = sqliteDb.prepare(`
          INSERT INTO questions (
            original_id, question, option_a, option_b, option_c, option_d, answer, source, status, tips, topic, slno, difficulty_level, hide_flag
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        const ids = [];
        for (const q of questionsList) {
          const result = stmt.run(
            q.original_id, q.question, q.option_a, q.option_b, q.option_c, q.option_d, q.answer, q.source, q.status, q.tips, q.topic, q.slno, q.difficulty_level, q.hide_flag
          );
          ids.push(result.lastInsertRowid);
        }
        sqliteDb.exec('COMMIT');
        return ids;
      } catch (err) {
        sqliteDb.exec('ROLLBACK');
        throw err;
      }
    }
  },
  clearAll: async () => {
    if (isMySQL) {
      await mysqlPool.query('DELETE FROM questions');
    } else {
      sqliteDb.exec('DELETE FROM questions');
    }
  }
};

// Exams
const exams = {
  getAll: async () => {
    if (isMySQL) {
      const [allExams] = await mysqlPool.query('SELECT * FROM exams ORDER BY created_at DESC');
      const examsWithCount = [];
      for (const exam of allExams) {
        const [qCount] = await mysqlPool.query('SELECT COUNT(*) as count FROM exam_questions WHERE exam_id = ?', [exam.id]);
        examsWithCount.push({ ...exam, question_count: qCount[0].count });
      }
      return examsWithCount;
    } else {
      const allExams = sqliteDb.prepare('SELECT * FROM exams ORDER BY created_at DESC').all();
      return allExams.map(exam => {
        const qCount = sqliteDb.prepare('SELECT COUNT(*) as count FROM exam_questions WHERE exam_id = ?').get(exam.id).count;
        return { ...exam, question_count: qCount };
      });
    }
  },
  getById: async (id) => {
    if (isMySQL) {
      const [rows] = await mysqlPool.query('SELECT * FROM exams WHERE id = ?', [id]);
      const exam = rows[0] || null;
      if (!exam) return null;
      
      const [qList] = await mysqlPool.query(`
        SELECT q.* FROM questions q
        JOIN exam_questions eq ON q.id = eq.question_id
        WHERE eq.exam_id = ?
      `, [id]);

      return { ...exam, questions: qList };
    } else {
      const exam = sqliteDb.prepare('SELECT * FROM exams WHERE id = ?').get(id);
      if (!exam) return null;
      
      const qList = sqliteDb.prepare(`
        SELECT q.* FROM questions q
        JOIN exam_questions eq ON q.id = eq.question_id
        WHERE eq.exam_id = ?
      `).all(id);

      return { ...exam, questions: qList };
    }
  },
  create: async (title, description, duration_minutes, difficulty, pass_percentage, questionIds) => {
    if (isMySQL) {
      const conn = await mysqlPool.getConnection();
      await conn.beginTransaction();
      try {
        const [examResult] = await conn.query(
          'INSERT INTO exams (title, description, duration_minutes, difficulty, pass_percentage) VALUES (?, ?, ?, ?, ?)',
          [title, description, duration_minutes, difficulty, pass_percentage]
        );
        const examId = examResult.insertId;

        if (questionIds.length > 0) {
          const values = questionIds.map(qId => [examId, qId]);
          await conn.query('INSERT INTO exam_questions (exam_id, question_id) VALUES ?', [values]);
        }
        await conn.commit();
        return examId;
      } catch (err) {
        await conn.rollback();
        throw err;
      } finally {
        conn.release();
      }
    } else {
      sqliteDb.exec('BEGIN TRANSACTION');
      try {
        const stmt = sqliteDb.prepare('INSERT INTO exams (title, description, duration_minutes, difficulty, pass_percentage) VALUES (?, ?, ?, ?, ?)');
        const examResult = stmt.run(title, description, duration_minutes, difficulty, pass_percentage);
        const examId = examResult.lastInsertRowid;

        const mapStmt = sqliteDb.prepare('INSERT INTO exam_questions (exam_id, question_id) VALUES (?, ?)');
        for (const qId of questionIds) {
          mapStmt.run(examId, qId);
        }
        sqliteDb.exec('COMMIT');
        return examId;
      } catch (err) {
        sqliteDb.exec('ROLLBACK');
        throw err;
      }
    }
  },
  delete: async (id) => {
    if (isMySQL) {
      await mysqlPool.query('DELETE FROM exams WHERE id = ?', [id]);
    } else {
      const stmt = sqliteDb.prepare('DELETE FROM exams WHERE id = ?');
      stmt.run(id);
    }
    return true;
  }
};

// Student Exam Attempts
const attempts = {
  start: async (studentId, examId) => {
    if (isMySQL) {
      const [examsList] = await mysqlPool.query('SELECT id FROM exams WHERE id = ?', [examId]);
      if (examsList.length === 0) throw new Error('Exam not found');

      const [qCountResult] = await mysqlPool.query('SELECT COUNT(*) as count FROM exam_questions WHERE exam_id = ?', [examId]);
      const qCount = qCountResult[0].count;

      const [activeRows] = await mysqlPool.query('SELECT id FROM student_exams WHERE student_id = ? AND exam_id = ? AND status = "started"', [studentId, examId]);
      if (activeRows.length > 0) {
        return activeRows[0].id;
      }

      const [result] = await mysqlPool.query(
        'INSERT INTO student_exams (student_id, exam_id, score, total_questions, status) VALUES (?, ?, 0, ?, "started")',
        [studentId, examId, qCount]
      );
      return result.insertId;
    } else {
      const exam = sqliteDb.prepare('SELECT id FROM exams WHERE id = ?').get(examId);
      if (!exam) throw new Error('Exam not found');
      
      const qCount = sqliteDb.prepare('SELECT COUNT(*) as count FROM exam_questions WHERE exam_id = ?').get(examId).count;

      const active = sqliteDb.prepare("SELECT id FROM student_exams WHERE student_id = ? AND exam_id = ? AND status = 'started'").get(studentId, examId);
      if (active) {
        return active.id;
      }

      const stmt = sqliteDb.prepare("INSERT INTO student_exams (student_id, exam_id, score, total_questions, status) VALUES (?, ?, 0, ?, 'started')");
      const result = stmt.run(studentId, examId, qCount);
      return result.lastInsertRowid;
    }
  },

  submit: async (attemptId, studentAnswers) => {
    if (isMySQL) {
      const conn = await mysqlPool.getConnection();
      await conn.beginTransaction();
      try {
        const [attemptsList] = await conn.query(`
          SELECT se.*, e.id as exam_id FROM student_exams se
          JOIN exams e ON se.exam_id = e.id
          WHERE se.id = ?
        `, [attemptId]);
        const attempt = attemptsList[0] || null;
        
        if (!attempt) throw new Error('Attempt not found');
        if (attempt.status === 'completed') throw new Error('Exam already submitted');

        const [qList] = await conn.query(`
          SELECT q.id, q.option_a, q.option_b, q.option_c, q.option_d, q.answer FROM questions q
          JOIN exam_questions eq ON q.id = eq.question_id
          WHERE eq.exam_id = ?
        `, [attempt.exam_id]);

        let score = 0;
        for (const question of qList) {
          const studentAns = studentAnswers.find(sa => sa.question_id === question.id);
          const selected = studentAns ? studentAns.selected_option : null;

          let isCorrect = 0;
          if (selected) {
            let selectedText = '';
            if (selected === 'A') selectedText = question.option_a;
            else if (selected === 'B') selectedText = question.option_b;
            else if (selected === 'C') selectedText = question.option_c;
            else if (selected === 'D') selectedText = question.option_d;

            if (selectedText.trim().toLowerCase() === question.answer.trim().toLowerCase()) {
              isCorrect = 1;
              score++;
            }
          }

          // Insert or replace student answer
          // Delete old if exists (similar to insert or replace)
          await conn.query('DELETE FROM student_answers WHERE student_exam_id = ? AND question_id = ?', [attemptId, question.id]);
          await conn.query(
            'INSERT INTO student_answers (student_exam_id, question_id, selected_option, is_correct) VALUES (?, ?, ?, ?)',
            [attemptId, question.id, selected, isCorrect]
          );
        }

        await conn.query(
          'UPDATE student_exams SET score = ?, completed_at = CURRENT_TIMESTAMP, status = "completed" WHERE id = ?',
          [score, attemptId]
        );

        await conn.commit();
        return { score, total: qList.length };
      } catch (err) {
        await conn.rollback();
        throw err;
      } finally {
        conn.release();
      }
    } else {
      sqliteDb.exec('BEGIN TRANSACTION');
      try {
        const attempt = sqliteDb.prepare(`
          SELECT se.*, e.id as exam_id FROM student_exams se
          JOIN exams e ON se.exam_id = e.id
          WHERE se.id = ?
        `).get(attemptId);
        
        if (!attempt) throw new Error('Attempt not found');
        if (attempt.status === 'completed') throw new Error('Exam already submitted');

        const qList = sqliteDb.prepare(`
          SELECT q.id, q.option_a, q.option_b, q.option_c, q.option_d, q.answer FROM questions q
          JOIN exam_questions eq ON q.id = eq.question_id
          WHERE eq.exam_id = ?
        `).all(attempt.exam_id);

        let score = 0;
        const answerInsert = sqliteDb.prepare('INSERT OR REPLACE INTO student_answers (student_exam_id, question_id, selected_option, is_correct) VALUES (?, ?, ?, ?)');

        for (const question of qList) {
          const studentAns = studentAnswers.find(sa => sa.question_id === question.id);
          const selected = studentAns ? studentAns.selected_option : null;

          let isCorrect = 0;
          if (selected) {
            let selectedText = '';
            if (selected === 'A') selectedText = question.option_a;
            else if (selected === 'B') selectedText = question.option_b;
            else if (selected === 'C') selectedText = question.option_c;
            else if (selected === 'D') selectedText = question.option_d;

            if (selectedText.trim().toLowerCase() === question.answer.trim().toLowerCase()) {
              isCorrect = 1;
              score++;
            }
          }

          answerInsert.run(attemptId, question.id, selected, isCorrect);
        }

        const submitStmt = sqliteDb.prepare("UPDATE student_exams SET score = ?, completed_at = CURRENT_TIMESTAMP, status = 'completed' WHERE id = ?");
        submitStmt.run(score, attemptId);

        sqliteDb.exec('COMMIT');
        return { score, total: qList.length };
      } catch (err) {
        sqliteDb.exec('ROLLBACK');
        throw err;
      }
    }
  },

  getStudentAttempts: async (studentId) => {
    if (isMySQL) {
      const [rows] = await mysqlPool.query(`
        SELECT se.id, se.exam_id, se.score, se.total_questions, se.started_at, se.completed_at, se.status, e.title as exam_title, e.pass_percentage
        FROM student_exams se
        JOIN exams e ON se.exam_id = e.id
        WHERE se.student_id = ? AND se.status = 'completed'
        ORDER BY se.completed_at DESC
      `, [studentId]);
      return rows;
    } else {
      return sqliteDb.prepare(`
        SELECT se.id, se.exam_id, se.score, se.total_questions, se.started_at, se.completed_at, se.status, e.title as exam_title, e.pass_percentage
        FROM student_exams se
        JOIN exams e ON se.exam_id = e.id
        WHERE se.student_id = ? AND se.status = 'completed'
        ORDER BY se.completed_at DESC
      `).all(studentId);
    }
  },

  getAllAttempts: async () => {
    if (isMySQL) {
      const [rows] = await mysqlPool.query(`
        SELECT se.id, se.score, se.total_questions, se.started_at, se.completed_at, se.status, 
               e.title as exam_title, e.pass_percentage, s.name as student_name, s.username as student_username, s.department as student_department
        FROM student_exams se
        JOIN exams e ON se.exam_id = e.id
        JOIN students s ON se.student_id = s.id
        WHERE se.status = 'completed'
        ORDER BY se.completed_at DESC
      `);
      return rows;
    } else {
      return sqliteDb.prepare(`
        SELECT se.id, se.score, se.total_questions, se.started_at, se.completed_at, se.status, 
               e.title as exam_title, e.pass_percentage, s.name as student_name, s.username as student_username, s.department as student_department
        FROM student_exams se
        JOIN exams e ON se.exam_id = e.id
        JOIN students s ON se.student_id = s.id
        WHERE se.status = 'completed'
        ORDER BY se.completed_at DESC
      `).all();
    }
  },

  getExamLeaderboard: async (examId) => {
    if (isMySQL) {
      const [rows] = await mysqlPool.query(`
        SELECT se.id, se.score, se.total_questions, se.completed_at, 
               s.name as student_name, s.department as student_department, e.pass_percentage
        FROM student_exams se
        JOIN students s ON se.student_id = s.id
        JOIN exams e ON se.exam_id = e.id
        WHERE se.exam_id = ? AND se.status = 'completed'
        ORDER BY se.score DESC, se.completed_at ASC
      `, [examId]);
      return rows;
    } else {
      return sqliteDb.prepare(`
        SELECT se.id, se.score, se.total_questions, se.completed_at, 
               s.name as student_name, s.department as student_department, e.pass_percentage
        FROM student_exams se
        JOIN students s ON se.student_id = s.id
        JOIN exams e ON se.exam_id = e.id
        WHERE se.exam_id = ? AND se.status = 'completed'
        ORDER BY se.score DESC, se.completed_at ASC
      `).all(examId);
    }
  },

  getDetailedReview: async (attemptId) => {
    if (isMySQL) {
      const [attemptRows] = await mysqlPool.query(`
        SELECT se.id, se.score, se.total_questions, se.started_at, se.completed_at, 
               e.title as exam_title, e.description as exam_description, e.pass_percentage,
               s.name as student_name, s.username as student_username, s.department as student_department
        FROM student_exams se
        JOIN exams e ON se.exam_id = e.id
        JOIN students s ON se.student_id = s.id
        WHERE se.id = ?
      `, [attemptId]);
      const attempt = attemptRows[0] || null;
      if (!attempt) return null;

      const [questionsAndAnswers] = await mysqlPool.query(`
        SELECT q.id, q.question, q.option_a, q.option_b, q.option_c, q.option_d, q.answer as correct_answer_text, q.tips, q.topic,
               sa.selected_option, sa.is_correct
        FROM exam_questions eq
        JOIN questions q ON eq.question_id = q.id
        LEFT JOIN student_answers sa ON sa.question_id = q.id AND sa.student_exam_id = ?
        WHERE eq.exam_id = (SELECT exam_id FROM student_exams WHERE id = ?)
      `, [attemptId, attemptId]);

      const reviewedQuestions = questionsAndAnswers.map(q => {
        let correctOptionLetter = '';
        if (q.option_a.trim().toLowerCase() === q.correct_answer_text.trim().toLowerCase()) correctOptionLetter = 'A';
        else if (q.option_b.trim().toLowerCase() === q.correct_answer_text.trim().toLowerCase()) correctOptionLetter = 'B';
        else if (q.option_c.trim().toLowerCase() === q.correct_answer_text.trim().toLowerCase()) correctOptionLetter = 'C';
        else if (q.option_d.trim().toLowerCase() === q.correct_answer_text.trim().toLowerCase()) correctOptionLetter = 'D';

        return { ...q, correct_option: correctOptionLetter };
      });

      return { attempt, questions: reviewedQuestions };
    } else {
      const attempt = sqliteDb.prepare(`
        SELECT se.id, se.score, se.total_questions, se.started_at, se.completed_at, 
               e.title as exam_title, e.description as exam_description, e.pass_percentage,
               s.name as student_name, s.username as student_username, s.department as student_department
        FROM student_exams se
        JOIN exams e ON se.exam_id = e.id
        JOIN students s ON se.student_id = s.id
        WHERE se.id = ?
      `).get(attemptId);

      if (!attempt) return null;

      const questionsAndAnswers = sqliteDb.prepare(`
        SELECT q.id, q.question, q.option_a, q.option_b, q.option_c, q.option_d, q.answer as correct_answer_text, q.tips, q.topic,
               sa.selected_option, sa.is_correct
        FROM exam_questions eq
        JOIN questions q ON eq.question_id = q.id
        LEFT JOIN student_answers sa ON sa.question_id = q.id AND sa.student_exam_id = ?
        WHERE eq.exam_id = (SELECT exam_id FROM student_exams WHERE id = ?)
      `).all(attemptId, attemptId);

      const reviewedQuestions = questionsAndAnswers.map(q => {
        let correctOptionLetter = '';
        if (q.option_a.trim().toLowerCase() === q.correct_answer_text.trim().toLowerCase()) correctOptionLetter = 'A';
        else if (q.option_b.trim().toLowerCase() === q.correct_answer_text.trim().toLowerCase()) correctOptionLetter = 'B';
        else if (q.option_c.trim().toLowerCase() === q.correct_answer_text.trim().toLowerCase()) correctOptionLetter = 'C';
        else if (q.option_d.trim().toLowerCase() === q.correct_answer_text.trim().toLowerCase()) correctOptionLetter = 'D';

        return { ...q, correct_option: correctOptionLetter };
      });

      return { attempt, questions: reviewedQuestions };
    }
  }
};

module.exports = {
  initDb,
  students,
  admins,
  questions,
  exams,
  attempts
};
