const dns = require('dns');

dns.resolveSrv('_mongodb._tcp.cluster0.t9qdfkd.mongodb.net', (err, addresses) => {
  if (err) {
    console.log('SRV lookup failed:', err.code);
    console.log('Full error:', err);
  } else {
    console.log('SRV lookup successful:', addresses);
  }
  
  // Also test regular lookup
  dns.lookup('cluster0.t9qdfkd.mongodb.net', (err, address) => {
    console.log('Regular lookup:', err || address);
  });
});