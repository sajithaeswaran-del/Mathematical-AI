require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { Chat, Message } = require('../models/Chat');
const { Formula, Progress } = require('../models/Misc');

async function seed() {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/mathematical_ai');
  console.log('[Seed] Connected to MongoDB');

  // Clear existing data
  await Promise.all([
    User.deleteMany({}),
    Chat.deleteMany({}),
    Message.deleteMany({}),
    Formula.deleteMany({}),
    Progress.deleteMany({}),
  ]);
  console.log('[Seed] Cleared existing data');

  const hash = await bcrypt.hash('password123', 12);

  // Create users
  const users = await User.insertMany([
    { name: 'Admin User',    email: 'admin@mathematicalai.app', passwordHash: hash, role: 'admin',   level: 'Research',    tier: 'premium', isEmailVerified: true },
    { name: 'Aditya Kumar',  email: 'aditya@example.com',       passwordHash: hash, role: 'student', level: 'High School', tier: 'free',    isEmailVerified: true },
    { name: 'Priya Sharma',  email: 'priya@example.com',        passwordHash: hash, role: 'student', level: 'Undergraduate', tier: 'free',  isEmailVerified: true },
    { name: 'Rahul Verma',   email: 'rahul@example.com',        passwordHash: hash, role: 'student', level: 'Engineering', tier: 'premium', isEmailVerified: true },
  ]);
  console.log(`[Seed] Created ${users.length} users`);

  // Create sample chat sessions
  const student = users[1];
  const chat = await Chat.create({
    user: student._id,
    title: 'Integration by parts — Calculus II',
    topic: 'Calculus',
    level: 'High School',
  });

  const [userMsg, aiMsg] = await Promise.all([
    Message.create({ chat: chat._id, sender: 'user', content: 'Solve ∫x²eˣ dx using integration by parts' }),
    Message.create({
      chat: chat._id,
      sender: 'ai',
      content: 'Using integration by parts (∫u dv = uv − ∫v du):\n\nLet u = x², dv = eˣdx → du = 2x dx, v = eˣ\nApply twice to get: eˣ(x² − 2x + 2) + C',
      meta: { topic: 'Integration', difficulty: 'Medium', level: 'High School', steps: ['Set u=x², dv=eˣdx', 'Apply ∫u dv = uv−∫v du', 'Repeat for remaining integral', 'Combine: eˣ(x²−2x+2)+C'] },
    }),
  ]);

  // Create sample formula
  const formula = await Formula.create({
    message: aiMsg._id,
    user: student._id,
    latex: '\\int x^2 e^x\\,dx = e^x(x^2-2x+2)+C',
    name: 'Integration by Parts Result',
    derivationSteps: ['Set u=x², dv=eˣdx', 'Apply IBP formula: uv−∫v du', 'Apply IBP again for ∫2xeˣ dx', 'Combine all terms'],
    termExplanations: [
      { symbol: 'u', explanation: 'Function chosen to differentiate' },
      { symbol: 'dv', explanation: 'Differential of function to integrate' },
      { symbol: 'C', explanation: 'Arbitrary constant of integration' },
    ],
    topic: 'Calculus',
  });

  // Update aiMsg with formula ref
  aiMsg.formulaRefs = [formula._id];
  await aiMsg.save();

  // Create progress records
  await Progress.insertMany(users.map(u => ({
    user: u._id,
    totalQuestionsSolved: Math.floor(Math.random() * 200 + 10),
    totalTimeSpentMinutes: Math.floor(Math.random() * 600 + 30),
    currentStreakDays: Math.floor(Math.random() * 20),
    lastActiveDate: new Date(),
    topicsMastered: [
      { topic: 'Integration', accuracy: 92, lastPracticed: new Date() },
      { topic: 'Algebra', accuracy: 88, lastPracticed: new Date() },
    ],
  })));

  console.log('[Seed] Created sample chats, messages, formulas, and progress records');
  console.log('\n[Seed] ✅ Done! Test credentials:');
  console.log('  Admin:   admin@mathematicalai.app / password123');
  console.log('  Student: aditya@example.com / password123');

  await mongoose.disconnect();
}

seed().catch(err => { console.error('[Seed] Error:', err); process.exit(1); });
