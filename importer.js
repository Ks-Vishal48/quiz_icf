const fs = require('fs');
const path = require('path');
const db = require('./db');

const rootDir = __dirname.includes('netlify') || __dirname.includes('.netlify') ? path.join(__dirname, '..', '..') : __dirname;

const filesToImport = [
  path.join(rootDir, 'questions_source', 'Quiz_hardware2.txt'),
  path.join(rootDir, 'questions_source', 'Quiz_net1.txt'),
  path.join(rootDir, 'questions_source', 'Quiz_net2.txt'),
  path.join(rootDir, 'questions_source', 'Quiz_net3.txt'),
  path.join(rootDir, 'questions_source', 'Quiz_net4.txt'),
  path.join(rootDir, 'questions_source', 'Quiz_rlyapp2.txt'),
  path.join(rootDir, 'questions_source', 'Quiz_rly_app1.txt'),
  path.join(rootDir, 'questions_source', 'Quiz_hardware1 (1).txt')
];

function cleanValue(val) {
  if (!val) return '';
  let cleaned = val.trim();
  if (cleaned.startsWith('"') && cleaned.endsWith('"')) {
    cleaned = cleaned.substring(1, cleaned.length - 1);
  }
  return cleaned.trim();
}

async function importQuizFiles(force = false) {
  const existingCount = await db.questions.count();
  if (!force && existingCount > 0) {
    console.log(`Questions table already has ${existingCount} questions. Skipping auto-import.`);
    // If not importing, we'll return an empty mapping since database is already seeded
    return { importedCount: existingCount, fileMappings: [] };
  }

  console.log('Starting question import...');
  if (force || existingCount > 0) {
    await db.questions.clearAll();
    console.log('Cleared existing questions.');
  }

  let importedCount = 0;
  const fileMappings = [];

  for (const filePath of filesToImport) {
    if (!fs.existsSync(filePath)) {
      console.warn(`File not found, skipping: ${filePath}`);
      continue;
    }

    try {
      const content = fs.readFileSync(filePath, 'utf8');
      const lines = content.split(/\r?\n/);
      
      if (lines.length <= 1) {
        console.warn(`File is empty or has only header: ${filePath}`);
        continue;
      }

      const questionsList = [];

      // Parse data lines
      for (let i = 1; i < lines.length; i++) {
        const line = lines[i];
        if (!line.trim()) continue;

        const columns = line.split('\t');
        if (columns.length < 7) {
          continue;
        }

        const originalId = parseInt(cleanValue(columns[0])) || null;
        const questionText = cleanValue(columns[1]);
        const optionA = cleanValue(columns[2]);
        const optionB = cleanValue(columns[3]);
        const optionC = cleanValue(columns[4]);
        const optionD = cleanValue(columns[5]);
        const answerText = cleanValue(columns[6]);
        
        const sourceVal = columns[7] ? cleanValue(columns[7]) : '';
        const statusVal = columns[8] ? cleanValue(columns[8]) : 'active';
        const tipsVal = columns[9] ? cleanValue(columns[9]) : '';
        const topicVal = columns[10] ? cleanValue(columns[10]) : 'General';
        const slnoVal = columns[11] ? parseInt(cleanValue(columns[11])) || i : i;
        const diffVal = columns[12] ? parseInt(cleanValue(columns[12])) || 0 : 0;
        const hideVal = columns[13] ? parseInt(cleanValue(columns[13])) || 0 : 0;

        if (!questionText || !optionA || !optionB || !answerText) {
          continue;
        }

        questionsList.push({
          original_id: originalId,
          question: questionText,
          option_a: optionA,
          option_b: optionB,
          option_c: optionC,
          option_d: optionD,
          answer: answerText,
          source: sourceVal,
          status: statusVal,
          tips: tipsVal,
          topic: topicVal,
          slno: slnoVal,
          difficulty_level: diffVal,
          hide_flag: hideVal
        });
      }

      if (questionsList.length > 0) {
        const fileIds = await db.questions.insertBulk(questionsList);
        importedCount += fileIds.length;
        fileMappings.push({
          fileName: path.basename(filePath),
          questionIds: fileIds
        });
        console.log(`Successfully parsed file: ${path.basename(filePath)} (${fileIds.length} questions)`);
      } else {
        console.log(`No questions found in file: ${path.basename(filePath)}`);
      }
    } catch (err) {
      console.error(`Error reading or parsing ${filePath}:`, err.message);
    }
  }

  console.log(`Import complete. Imported ${importedCount} questions from ${fileMappings.length} files.`);
  return { importedCount, fileMappings };
}

module.exports = {
  importQuizFiles
};
