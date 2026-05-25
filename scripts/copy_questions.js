const fs = require('fs');
const path = require('path');

const srcFiles = [
  'C:\\Users\\Vishal ks\\OneDrive\\Documents\\Quiz_hardware2.txt',
  'C:\\Users\\Vishal ks\\OneDrive\\Documents\\Quiz_net1.txt',
  'C:\\Users\\Vishal ks\\OneDrive\\Documents\\Quiz_net2.txt',
  'C:\\Users\\Vishal ks\\OneDrive\\Documents\\Quiz_net3.txt',
  'C:\\Users\\Vishal ks\\OneDrive\\Documents\\Quiz_net4.txt',
  'C:\\Users\\Vishal ks\\OneDrive\\Documents\\Quiz_rlyapp2.txt',
  'C:\\Users\\Vishal ks\\OneDrive\\Documents\\Quiz_rly_app1.txt',
  'C:\\Users\\Vishal ks\\OneDrive\\Documents\\Quiz_hardware1 (1).txt'
];

const destDir = path.join(__dirname, '..', 'questions_source');

if (!fs.existsSync(destDir)) {
  fs.mkdirSync(destDir, { recursive: true });
}

srcFiles.forEach(file => {
  const base = path.basename(file);
  const dest = path.join(destDir, base);
  if (fs.existsSync(file)) {
    fs.copyFileSync(file, dest);
    console.log(`Copied ${base} successfully.`);
  } else {
    console.warn(`Source file not found: ${file}`);
  }
});
