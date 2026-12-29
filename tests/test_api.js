// TaskFlow API Test Suite
// Run with: npm test

'use strict';

const http = require('http');
const url = require('url');

const base = 'localhost:4102';

let passed = 0;
let failed = 0;

function assertEqual(actual, expected, msg) {
  if (actual !== expected) {
    throw new Error(msg + ': expected ' + expected + ', got ' + actual);
  }
  passed++;
  console.log('  PASS ' + msg + ': ' + actual);
}

function makeRequest(method, path, body) {
  return new Promise((resolve, reject) => {
    const options = {
      method: method,
      hostname: 'localhost',
      port: 4102,
      path: path,
      headers: {
        'Content-Type': 'application/json',
      },
    };
    
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          text: data,
          json: () => JSON.parse(data),
        });
      });
    });
    
    req.on('error', reject);
    
    if (body) {
      req.write(JSON.stringify(body));
    }
    
    req.end();
  });
}

async function runTests() {
  console.log('='.repeat(60));
  console.log('TaskFlow API Test Suite');
  console.log('='.repeat(60));
  
  // GET tasks
  console.log('');
  console.log('1. GET /api/tasks');
  try {
    const r = await makeRequest('GET', '/api/tasks');
    assertEqual(r.statusCode, 200, 'GET /api/tasks status 200');
    assertEqual(typeof r.json().tasks, 'object', 'Response has tasks array');
  } catch (e) {
    console.log('  FAIL ' + e.message);
  }
  
  // POST task
  console.log('');
  console.log('2. POST /api/tasks (valid)');
  try {
    const r = await makeRequest('POST', '/api/tasks', {title: 'AP Test Task', due: '2025-12-31'});
    assertEqual(r.statusCode, 201, 'POST status 201');
    assertEqual(r.json().task.title, 'AP Test Task', 'Task title matches');
  } catch (e) {
    console.log('  FAIL ' + e.message);
  }
  
  // POST missing title
  console.log('');
  console.log('3. POST /api/tasks (missing title)');
  try {
    const r = await makeRequest('POST', '/api/tasks', {due: '2025-12-31'});
    assertEqual(r.statusCode, 400, 'Missing title rejected 400');
  } catch (e) {
    console.log('  FAIL ' + e.message);
  }
  
  // PATCH move
  console.log('');
  console.log('4. PATCH /api/tasks/task/:id (move)');
  try {
    const create = await makeRequest('POST', '/api/tasks', {title: 'Move Test'});
    const taskId = create.json().task.id;
    const pr = await makeRequest('PATCH', '/api/tasks/task/' + taskId, {status: 'doing'});
    assertEqual(pr.statusCode, 200, 'PATCH status 200');
    assertEqual(pr.json().task.status, 'doing', 'Task status updated to doing');
  } catch (e) {
    console.log('  FAIL ' + e.message);
  }
  
  // DELETE
  console.log('');
  console.log('5. DELETE /api/tasks/task/:id');
  try {
    const create = await makeRequest('POST', '/api/tasks', {title: 'Delete Test'});
    const taskId = create.json().task.id;
    const dr = await makeRequest('DELETE', '/api/tasks/task/' + taskId);
    assertEqual(dr.statusCode, 204, 'DELETE status 204');
  } catch (e) {
    console.log('  FAIL ' + e.message);
  }
  
  // Search
  console.log('');
  console.log('6. GET /api/tasks?q=search');
  try {
    const r = await makeRequest('GET', '/api/tasks?q=AP');
    assertEqual(r.statusCode, 200, 'Search status 200');
  } catch (e) {
    console.log('  FAIL ' + e.message);
  }
  
  // Invalid status
  console.log('');
  console.log('7. PATCH /api/tasks/task/:id (invalid status)');
  try {
    const r = await makeRequest('PATCH', '/api/tasks/task/1', {status: 'invalid'});
    assertEqual(r.statusCode, 400, 'Invalid status rejected 400');
  } catch (e) {
    console.log('  FAIL ' + e.message);
  }
  
  // Delete non-existent
  console.log('');
  console.log('8. DELETE /api/tasks/task/9999');
  try {
    const r = await makeRequest('DELETE', '/api/tasks/task/9999');
    assertEqual(r.statusCode, 404, '404 for non-existent task');
  } catch (e) {
    console.log('  FAIL ' + e.message);
  }
  
  // Concurrent POST
  console.log('');
  console.log('9. Concurrent POST requests (3)');
  try {
    const promises = [];
    for (let i = 0; i < 3; i++) {
      promises.push(makeRequest('POST', '/api/tasks', {title: 'Concurrent ' + i}));
    }
    const results = await Promise.all(promises);
    const all201 = results.every(r => r.statusCode === 201);
    assertEqual(all201, true, 'All 3 concurrent POSTs succeed');
  } catch (e) {
    console.log('  FAIL ' + e.message);
  }
  
  console.log('');
  console.log('='.repeat(60));
  console.log('Results: ' + passed + ' passed, ' + failed + ' failed');
  console.log('='.repeat(60));
  
  if (failed === 0) {
    console.log('\nALL TESTS PASSED');
  } else {
    console.log('\n' + failed + ' test(s) failed');
  }
}

runTests().catch(console.error);
