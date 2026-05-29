const mongoose = require('mongoose');
const dns = require('dns');

console.log('Node version:', process.version);
console.log('DNS servers:', dns.getServers());

const uri = process.env.MONGO_URI || 'mongodb+srv://phoztprobackend:phoztpro1432@cluster0.t9qdfkd.mongodb.net/phoztDB?retryWrites=true&w=majority';

mongoose.connect(uri, {
  serverSelectionTimeoutMS: 5000,
  connectTimeoutMS: 10000
})
.then(() => console.log('Connected'))
.catch(err => {
  console.error('Error name:', err.name);
  console.error('Error code:', err.code);
  console.error('Error message:', err.message);
  console.error('Full error:', err);
});