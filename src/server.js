import express from 'express';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import cors from 'cors';
import compression from 'compression';
import adminRoutes from './routes/admin.js';
import vendorRoutes from './routes/vendor.js';
import headerRoutes from './routes/header.js';
import navigationRoutes from './routes/navigation.js';
import footerRoutes from './routes/footer.js';
import citiesRoutes from './routes/cities.js';
import pagesRoutes from './routes/pages.js';
import publicRoutes from './routes/publicLeads.js';
import articleRoutes from './routes/articles.js';
import sitemapRouter from "./routes/sitemap.js";


dotenv.config();
const app = express();

// Middleware
app.use(cors());
app.use(
  compression({
    threshold: 1024,
    level: 6,
  }),
);
app.use(express.json());

app.use((req, res, next) => {
  if (req.method === 'GET' || req.method === 'HEAD') {
    if (/\.(js|css|png|jpg|jpeg|gif|webp|avif|svg|ico|woff2?)$/i.test(req.path)) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    } else if (req.headers.authorization || req.path.startsWith('/api/admin/')) {
      // Admin data must always reflect mutations such as deletes immediately.
      res.setHeader('Cache-Control', 'no-store');
    } else if (req.path.startsWith('/api/')) {
      // Keep API behavior same while allowing short revalidation for repeat visits.
      res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
    }
  }
  next();
});

// Admin routes
app.use('/api/admin', adminRoutes);
app.use('/api/vendor', vendorRoutes);
app.use('/api/header', headerRoutes);
app.use('/api/navigation', navigationRoutes);
app.use('/api/footer', footerRoutes);
app.use('/api/cities', citiesRoutes);
app.use('/api/pages', pagesRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/articles', articleRoutes);
app.use("/api", sitemapRouter);




// const sendHelloMessage = async () => {
//   console.log("🚀 Sending WhatsApp test...");

//   try {
//     await axios.post(
//       `https://graph.facebook.com/v22.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
//       {
//         messaging_product: "whatsapp",
//         to: "919306288532",
//         type: "template",
//         template: {
//           name: "hello_world",
//           language: { code: "en_US" }
//         }
//       },
//       {
//         headers: {
//           Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`
//         }
//       }
//     );

//     console.log("✅ WhatsApp sent successfully");
//   } catch (error) {
//     console.log("❌ WhatsApp failed:", error.response?.data || error.message);
//   }
// };

// sendHelloMessage();


// Test route
app.get('/', (req, res) => {
  res.send('Server is running...');
});

// MongoDB connection
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log(' MongoDB connected'))
  .catch((err) => console.log(' DB connection error:', err));

// Server start
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(` Server running on port ${PORT}`));





// // ===== DNS FIX FOR WINDOWS (MUST BE FIRST) =====
// import dns from 'dns';
// import { setDefaultResultOrder, setServers, resolveSrv as originalResolveSrv } from 'dns';

// // Force IPv4 for all DNS lookups
// setDefaultResultOrder('ipv4first');

// // Set explicit DNS servers (Google DNS)
// setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);

// // Override SRV lookup specifically for MongoDB
// const originalLookup = dns.lookup;
// dns.lookup = (hostname, options, callback) => {
//   // Handle different parameter combinations
//   if (typeof options === 'function') {
//     callback = options;
//     options = { family: 4, hints: dns.ADDRCONFIG };
//   } else if (typeof options === 'number') {
//     options = { family: options, hints: dns.ADDRCONFIG };
//   } else {
//     options = options || {};
//     options.family = 4; // Force IPv4
//     options.hints = dns.ADDRCONFIG;
//   }
//   return originalLookup(hostname, options, callback);
// };

// // Override resolveSrv for MongoDB SRV records
// dns.resolveSrv = (hostname, callback) => {
//   console.log('🔍 SRV lookup for:', hostname);
  
//   // Check if this is your MongoDB SRV lookup
//   if (hostname === '_mongodb._tcp.cluster0.t9qdfkd.mongodb.net') {
//     console.log('✅ Using hardcoded SRV response for MongoDB');
//     // Hardcoded SRV records from your nslookup results
//     const srvRecords = [
//       {
//         name: 'ac-lrbnrt4-shard-00-00.t9qdfkd.mongodb.net',
//         port: 27017,
//         priority: 0,
//         weight: 0
//       },
//       {
//         name: 'ac-lrbnrt4-shard-00-01.t9qdfkd.mongodb.net',
//         port: 27017,
//         priority: 0,
//         weight: 0
//       },
//       {
//         name: 'ac-lrbnrt4-shard-00-02.t9qdfkd.mongodb.net',
//         port: 27017,
//         priority: 0,
//         weight: 0
//       }
//     ];
//     return callback(null, srvRecords);
//   }
  
//   // For all other SRV lookups, use the original function
//   return originalResolveSrv(hostname, callback);
// };

// // Override the promisified version if it exists
// if (dns.promises && dns.promises.resolveSrv) {
//   const originalPromisesResolveSrv = dns.promises.resolveSrv;
//   dns.promises.resolveSrv = async (hostname) => {
//     console.log('🔍 Promises SRV lookup for:', hostname);
    
//     if (hostname === '_mongodb._tcp.cluster0.t9qdfkd.mongodb.net') {
//       console.log('✅ Using hardcoded promises SRV response');
//       return [
//         {
//           name: 'ac-lrbnrt4-shard-00-00.t9qdfkd.mongodb.net',
//           port: 27017,
//           priority: 0,
//           weight: 0
//         },
//         {
//           name: 'ac-lrbnrt4-shard-00-01.t9qdfkd.mongodb.net',
//           port: 27017,
//           priority: 0,
//           weight: 0
//         },
//         {
//           name: 'ac-lrbnrt4-shard-00-02.t9qdfkd.mongodb.net',
//           port: 27017,
//           priority: 0,
//           weight: 0
//         }
//       ];
//     }
    
//     return originalPromisesResolveSrv(hostname);
//   };
// }
// // ===== END DNS FIX =====

// import express from 'express';
// import dotenv from 'dotenv';
// import mongoose from 'mongoose';
// import cors from 'cors';
// import adminRoutes from './routes/admin.js';
// import vendorRoutes from './routes/vendor.js';
// import headerRoutes from './routes/header.js';
// import navigationRoutes from './routes/navigation.js';
// import footerRoutes from './routes/footer.js';
// import citiesRoutes from './routes/cities.js';
// import pagesRoutes from './routes/pages.js';
// import publicRoutes from './routes/publicLeads.js';

// import articleRoutes from './routes/admin.js'

// import axios from "axios";

// dotenv.config();
// const app = express();

// // Middleware
// app.use(cors());
// app.use(express.json());

// console.log("MONGO_URI ISssssssssssssssss:", process.env.MONGO_URI);

// // Admin routes
// app.use('/api/admin', adminRoutes);
// app.use('/api/vendor', vendorRoutes);
// app.use('/api/header', headerRoutes);
// app.use('/api/navigation', navigationRoutes);
// app.use('/api/footer', footerRoutes);
// app.use('/api/cities', citiesRoutes);
// app.use('/api/pages', pagesRoutes);
// app.use('/api/public', publicRoutes);
// app.use('/api/articles', articleRoutes);

// // Test route
// app.get('/', (req, res) => {
//   res.send('Server is running...');
// });

// // MongoDB connection with additional options
// mongoose
//   .connect(process.env.MONGO_URI, {
//     serverSelectionTimeoutMS: 10000, // Timeout after 10 seconds
//     socketTimeoutMS: 45000, // Close sockets after 45 seconds of inactivity
//     family: 4, // Force IPv4
//     maxPoolSize: 10, // Maintain up to 10 socket connections
//     minPoolSize: 2, // Maintain at least 2 socket connections
//     heartbeatFrequencyMS: 3000, // Check server health every 3 seconds
//   })
//   .then(() => console.log('✅ MongoDB connected successfully'))
//   .catch((err) => {
//     console.log('❌ DB connection error:', err.message);
//     console.log('Error code:', err.code);
//     console.log('Full error:', err);
//   });

// // Server start 
// const PORT = process.env.PORT || 5000;
// app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
