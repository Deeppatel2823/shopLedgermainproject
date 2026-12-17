'use strict';

const fs = require('node:fs');
const path = require('node:path');
const demo = require('../data/demo.json');

function initDatabase(directory) {
  try {
    // Exclusive creation also protects the database if two installers run together.
    fs.writeFileSync(path.join(directory, 'db.json'), JSON.stringify(demo, null, 2) + '\n', {
      flag: 'wx', mode: 0o600
    });
    return true;
  } catch (error) {
    if (error.code === 'EEXIST') return false;
    throw error;
  }
}

if (require.main === module) {
  const created = initDatabase(path.join(__dirname, '..', 'data'));
  console.log(created ? 'Initialized data/db.json with demo records.' : 'Existing data/db.json left unchanged.');
}

module.exports = initDatabase;
