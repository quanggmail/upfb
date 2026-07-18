const path = require('path');
const ADODB = require('node-adodb');

// Path to the Access database file
const dbPath = path.resolve(__dirname, 'upfb.accdb');
const connectionString = `Provider=Microsoft.ACE.OLEDB.12.0;Data Source=${dbPath};Persist Security Info=False;`;
const connection = ADODB.open(connectionString);

async function listTables() {
  const schema = await connection.schema(20);
  const tableNames = schema
    .filter(row => row.TABLE_TYPE === 'TABLE' || row.TABLE_TYPE === 'VIEW')
    .map(row => row.TABLE_NAME);

  console.log('Tables / Views in upfb.accdb:');
  tableNames.forEach(name => console.log(' -', name));
}

async function queryTable(tableName) {
  if (!tableName) {
    throw new Error('Please provide a table name as the first argument.');
  }

  const sql = `SELECT TOP 100 * FROM [${tableName}]`;
  const rows = await connection.query(sql);
  console.log(`\nFirst ${rows.length} rows from ${tableName}:`);
  console.dir(rows, { depth: null, maxArrayLength: null });
}

async function main() {
  const [, , tableName] = process.argv;

  if (tableName) {
    await queryTable(tableName);
  } else {
    await listTables();
    console.log('\nRun with a table name to query it: node connect_upfb_access.js YourTableName');
  }
}

main().catch(error => {
  console.error('Access connection error:');
  console.error(error);
  process.exit(1);
});
